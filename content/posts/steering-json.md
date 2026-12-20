---
title: "Can one neuron fix the format?"
date: "2026-12-20"
collection: "Studies"
slug: "steering-json"
draft: false
summary: "A language model can close every brace and still send you to the wrong platform. What would it take to steer the format without changing the answer?"
image: "images/steering-json-channel.webp"
alt: "A single amber channel in a stack of dotted layers fans out into several downstream paths."
credit: "One channel, many outputs"
note: "The 32 examples here are constructed by hand and code. They test the scoring method. The model experiment is a proposal."
---

The sign at the station says the 18:07 to North Quay has moved from platform 7 to platform 4. A departure board needs the time as a string and the current platform as an integer. It asks a language model to read the announcement and return one JSON object.

Which of these answers would you rather have?

```text
Sure! {
  "departure": "18:07",
  "platform": 4
}
```

```json
{
  "departure": "18:07",
  "platform": 7
}
```

A passenger can use the first answer. A strict parser will stop at the very first letter. The second answer sails through the parser, fits the board’s schema and sends everyone to the old platform.

That little word *Sure!* is what drew me to this experiment. If a model already knows the answer, could a small change inside it get the extra word out of the way? And how would I notice if the same change made it more likely to say **7**?

## A test for the test

Before touching a model, I ran a small experiment on the scoring rule. I started with the correct record and gave it five independent ways to go wrong.

- Put `Sure!` before the opening brace.
- Leave a comma after the last value.
- Rename the key `platform` to `track`.
- Put the platform number in quotes.
- Copy the old platform instead of the new one.

Each switch can be on or off. That gives 32 strings, including the correct one. I counted how many passed three increasingly demanding checks. **Parse** accepts one complete JSON value with no surrounding prose. **Shape** also requires exactly the requested keys and Python types. **Correct** requires the shape and both facts to match the announcement.

Then I tried two deliberately simple changes. One removed the greeting and the spare comma wherever they occurred. The other ignored the input and always returned the same beautifully formatted answer for platform 7.

![Three rows of 32 cases. Raw strings pass 8 parse checks, 2 shape checks and 1 exact check. Repairs pass 32, 8 and 4. Always returning platform 7 passes 32, 32 and 0.](images/steering-json-check.png)

The repair made **all 32 strings parse**. Only eight had the required shape. Four of those eight still named the old platform. The constant answer got a perfect score on the first two checks and failed every single passenger.

There’s a reason the count of correct records went from one to four. Four versions of the right answer differed only in the greeting and the comma. The repair collapsed them into the same string. Counting those four as independent discoveries would be a mistake.

These counts describe the examples I constructed. They tell us nothing about how often a language model makes each mistake in the wild. They do tell us which score would reward a model for confidently repeating the wrong answer.

## Where to put the intervention

For a first study I’d use the text model inside [Qwen3.5‑0.8B](https://huggingface.co/Qwen/Qwen3.5-0.8B/blob/main/config.json). It has 24 layers. At one token position, its feed-forward network expands a representation with 1,024 numbers into 3,584 intermediate values, then projects those values back down to 1,024.

The model’s weights stay fixed. What changes from one input to the next are its **activations**, the numbers those weights help compute. Here, *one neuron* means one coordinate of that intermediate vector in one particular layer.

![Two branches, a gate with SiLU and an up projection, multiply to produce 3,584 values. An offset is added to one value before the down projection returns 1,024 values.](images/steering-json-intervention.png)

The [implementation of Qwen’s MLP](https://github.com/huggingface/transformers/blob/main/src/transformers/models/qwen3_5/modeling_qwen3_5.py) gives us a precise place to work. One branch computes a gate, another supplies values, and the layer multiplies the two element by element. I’d attach a hook at the input to the down projection. In pseudocode, for a single unpadded prompt, the experiment looks like this.

```python
a = silu(gate_proj(x)) * up_proj(x)
edited = a.clone()
edited[0, -1, j] += delta
update = down_proj(edited)
```

The three indices pick the first example, the last prompt position and channel `j`. I’d make that edit **once**, just before the model predicts the first answer token. I’d leave the hook off during the rest of generation. That timing gives the experiment a particular bias. It has a good chance of affecting how an answer starts, and a much longer route to affecting how it ends.

Even one scalar can have a wide effect. Suppose the corresponding column of the down projection were just three numbers, `[2, −1, 0.5]`. Adding 0.4 to the channel would change the layer’s output by `[0.8, −0.4, 0.2]`. The real column is much longer. There’s no reason to assume that all the downstream changes concern punctuation.

This is why I’d hesitate to call any candidate a “JSON neuron”. [Toy Models of Superposition](https://transformer-circuits.pub/2022/toy_model/index.html) offers a useful picture of how features can share dimensions. A coordinate can give us a good place to intervene while remaining surprisingly hard to name.

## The first run should change nothing

I’d pin the checkpoint and tokenizer revisions, turn off sampling, fix the chat template, and record the token IDs. Then I’d run the station prompt twice and compare the final prompt position’s **logits**, the raw scores the model assigns to possible next tokens.

Next I’d attach the hook and have it return its input unchanged. I’d repeat the test with the actual editing code and a dose of zero. Both runs should reproduce the baseline tokens and match the logits within the numerical tolerance established by repeated baseline runs. A matching sentence alone can hide a change in the scores.

For the first nonzero dose, I’d save the tensor immediately before and after the edit. Exactly one entry should differ. I’d also count how many times the edit ran. A hook left active while the model generates each new token quietly changes the question.

Only then would I inspect the probability of starting an object. A tokenizer might have one token for an opening brace, another for a brace followed by a quotation mark, and others with leading spaces. Looking up just one token could miss most of the effect. I’d sum the probabilities of tokens whose decoded text starts with a brace after optional whitespace, and also score the complete responses.

## Choosing a channel

There are 86,016 layer and channel combinations in this model. If I look through enough of them, a few are bound to seem promising on the examples in front of me.

I’d split the work into three collections before collecting activations. The following counts are proposed design choices.

| Split | Cases | Use |
| --- | ---: | --- |
| Discovery | 120 pairs | Rank channels |
| Tuning | 80 | Choose edit |
| Held out | 200 | Final comparison |

For discovery, I’d write two instructions for each source passage. One requests an object with named fields. The other asks for the same facts in a sentence. Both versions use the same passage and end with the same sequence of tokens that marks the start of the assistant’s reply. I’d vary the wording so that a single phrase like “return JSON” can’t explain every difference.

It’s tempting to run one prompt many times, sort the answers into successes and failures, then compare activations at the end of that prompt. There’s a catch. With a deterministic forward pass, the activation there is identical before the first sampled token, however different the completions eventually look. The contrast needs to exist **before** the point where I measure it.

For each channel in layers 8, 12 and 16, numbered from zero, I’d subtract the prose activation from the JSON activation within each pair, then average the differences. I’d keep the 20 largest absolute differences and record their signs. A negative difference means the proposed push toward the JSON condition goes downward.

That comparison can pick up features of the instruction itself. The next step is to see whether changing a candidate actually affects fresh answers.

## A fair comparison costs more than one good example

On the tuning set I’d try doses of −1, −0.5, 0, +0.5 and +1 times each candidate’s activation standard deviation on discovery prompts. The sign follows the contrast above. I’d log the raw change too. Two channels with similar activation scales can still have very different effects after the down projection.

I’d select one channel and positive dose by the fraction of **fully correct records** on the tuning set. Ties go to the smaller dose and then the lower layer and channel indices. I’d freeze that choice, the prompts, the scorer and the decoding settings before opening the held-out set.

The final set would contain 20 new schema families with ten passages each. Entire domains would move together. If discovery uses railway announcements, changing North Quay to South Quay doesn’t make a convincing test. A library notice that extends a due date, or a warehouse order with a revised quantity, gives the same underlying problem a different surface.

Each held-out passage gets the same set of comparisons.

1. **Unmodified model.** Run the original request with no hook.
2. **Better instructions.** Give an explicit field specification and a worked example using unrelated values. This is the alternative I’d try first if I just needed a departure board.
3. **Selected channel.** Apply the chosen dose and, separately, its exact opposite. If both help equally, the proposed direction needs explaining.
4. **Random channels.** Test 20 others in the same layer and a second group in other layers. Match the size of the change *after* the down projection so that an unusually large output column doesn’t win by default.
5. **Random directions.** Spread the edit across many coordinates in the same layer, again matching the size of the resulting update. This asks whether one particular coordinate matters.

I’d keep the distributions of the random controls. Beating one unlucky random channel makes a much weaker case than standing apart from the group.

## The failures worth reading twice

Suppose an intervention makes the model start with a brace more often. I’d look first at the passages where an answer that used to be right becomes wrong.

Did a platform number change? Did the model swap arrival and departure? Did an empty field become an invented value? A single average can hide a trade between fixing syntax and damaging facts.

I’d report the difference in fully correct answers on the same passages, alongside the number rescued and the number broken. For uncertainty, I’d resample whole schema families with replacement, keeping every condition for each chosen family together. I’d show the middle 95% of those paired differences and the results for each family. Twenty families still leave plenty of uncertainty about a new domain.

If the edit beats the unmodified model but loses to the better prompt, I’d use the prompt on the board. If the edit falls inside the usual range of random directions, I’d drop the claim that this particular channel is special.

I’d also give the model ordinary questions that explicitly ask for prose. If the intervention makes a paragraph about a train timetable start with a brace, that’s evidence the change has spilled beyond the intended task. I’d track that rate alongside ordinary answer accuracy and repeated output.

[Contrastive Activation Addition](https://aclanthology.org/2024.acl-long.828/) uses differences between activation patterns to build steering directions. The single-channel experiment asks a narrower question. And [Steering off Course](https://aclanthology.org/2025.acl-long.974/) found that other steering methods varied substantially across models. A result here would apply to this checkpoint, this timing and these tasks. A larger model would need its own test.

## Reproduce the 32 cases

This is the scoring experiment from the opening, in Python 3.9 or later. It runs without a model. The two string repairs work for this tiny grammar. I wouldn’t use them to clean arbitrary JSON.

```python
import json
from itertools import product

gold = dict(departure="18:07",
            platform=4)

def render(bits):
    pre, tail, key, quote, old = bits
    n = 7 if old else 4
    obj = {"departure": "18:07"}
    k = "track" if key else "platform"
    obj[k] = str(n) if quote else n
    s = json.dumps(obj)
    if tail:
        s = s[:-1] + ",}"
    return "Sure! " + s if pre else s

def score(s):
    try:
        x = json.loads(s)
    except ValueError:
        return 0, 0, 0
    shape = (
        type(x) is dict
        and x.keys() == gold.keys()
        and type(x["departure"]) is str
        and type(x["platform"]) is int
    )
    exact = shape and x == gold
    return 1, shape, exact

def repair(s):
    s = s.removeprefix("Sure! ")
    return s.replace(",}", "}")

bits = product((0, 1), repeat=5)
raw = list(map(render, bits))
clean = list(map(repair, raw))
stale = render((0, 0, 0, 0, 1))
wrong = [stale] * len(raw)

for batch in (raw, clean, wrong):
    rows = map(score, batch)
    totals = map(sum, zip(*rows))
    print(list(totals))
```

The three printed rows give the counts for raw strings, repaired strings and the answer that always says platform 7. Try changing the last bit in the `stale` example from 1 to 0. The constant answer will suddenly get a perfect score on every check. That’s the cost of testing with a single announcement.

For the model experiment, I’d publish the exact prompts and splits, the checkpoint revision, the hook and its identity tests, every candidate score, the selected dose, the random draws and the unedited responses. A reader should be able to change the scoring rule and see which conclusions survive.

The result I’d most like to understand is a model that drops *Sure!* but starts copying the old platform. Somewhere between the opening brace and the number, a change meant for the format reached the answer. That’s where I’d put the next experiment.

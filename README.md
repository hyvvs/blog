# After Hours

A personal technical journal and portfolio for **hyvvs**. Projects, Writing, Studies and Lab share a single editorial template. The interface preserves the B2.2 black index, its Space Grotesk and IBM Plex Mono typography, the transition from a monochrome preview to a full-colour figure, and the interactive standing wave.

## Daily use

**Light and dark modes.** Choose the sun in the header to switch to light mode. Choose the moon to return to dark mode. Dark is the default. The public journal and private Studio each remember your choice in that browser when local storage is available. Studio’s switch also updates an open Preview, including at phone width. Changing modes leaves drafts, the published page and other readers’ preferences alone. Photographs and video keep their original colours. Interactive figures follow the selected mode.

Open your private Studio bookmark at `/studio/` on the protected Cloudflare Worker. Sign in with the approved Cloudflare account. The application allows one verified email through the Cloudflare identity provider for 24 hours. On a phone, **Posts +** opens the sidebar.

1. Choose **Author profile** and enter the public byline, bio and up to six HTTPS links. Use **Upload photo** to frame your picture or **Adjust** to change the circle later. **Remove** restores initials. The site wordmark remains hyvvs. With automatic publishing enabled, **Save profile** commits the profile and photo even before your first article.
2. Choose **+ New**, a collection and a date. Write Markdown. Choose a lead and use **+ Media** to see media between paragraphs as you type. Set the permanent link, image description, margin note and project links before the first save.
3. **Save draft** keeps the entry in private storage. Save before closing the tab. **Preview** and **Phone width** show the article in the reader.
4. Choose **Published** and **Publish**. Studio saves to R2, sends published Markdown and referenced media to GitHub and starts the Pages workflow. Check **GitHub status**. A commit means GitHub accepted the files. **Live on Pages** means the deployed revision matches. Reopen the status to refresh or use **Check Pages builds** to inspect the workflow.
5. **Update live** keeps the saved slug. To withdraw a post choose **Draft → Unpublish**. Use **Archive** to file it privately or **Move to Trash** for a 30-day recovery window. See [Managing posts](#managing-posts). Previously public files remain in Git history, caches and any copies already made.

A future date keeps an entry off GitHub until **Sync now** or another publication on or after that UTC date. The daily build only sees files already on GitHub. **Browse examples** opens the separate eleven-entry B2.2 journal at `/?examples=1`, including after real entries exist. The public homepage intentionally stays minimal until there is real writing.

### Framing your profile photo

1. Open **Author profile** and select **Upload photo** or **Change photo**. Choose a JPEG, PNG, WebP, GIF or AVIF file up to 15 MB.
2. Drag the picture inside the circle and use **Zoom** to frame it from 100% to 500%. For fine adjustments, focus the circle and use the arrow keys. Hold **Shift** to move ten times as far. **Reset** recentres the picture at 100%.
3. Select **Full photo** to check what readers can open. **Show circle** brings you back to your crop. **Cancel** or **Esc** discards the framing changes.
4. Choose **Apply framing** to preview the circle in your profile. The file stays in your browser until you select **Save profile**.

**Before you save**, check the whole photo, including the edges. Studio automatically removes location and camera tags from new uploads. Readers can still see everything in the picture, including details outside the circle.

The byline and **About** use a separate 512 × 512 thumbnail. Readers can select the photo in **About** to see the uncropped picture. Tap it again, choose **Close** or press **Esc** to return.

Use **Adjust** to reframe a saved photo without uploading it again. Studio keeps the framing and the full, cleaned photo in your backups. The older uploader kept only a square. To recover the rest of an older photo, use **Change photo** and select the original again.

### Image privacy

Studio automatically cleans **new profile photos, lead images, inline images and images imported from ZIP or older editor backups**. This applies to JPEG, PNG, GIF, WebP and AVIF, including animated images. You do not need to turn anything on.

- **What is removed** — Embedded GPS coordinates, camera and lens details, capture dates, author tags, captions and comments stored in EXIF, XMP, IPTC and image text fields. Your article captions and descriptions stay as written.
- **What stays** — Studio copies the compressed picture and animation frames without resizing or recompressing them. It keeps technical data for orientation, colour profiles, transparency and playback. The circular profile thumbnail is still a separate 512 × 512 copy. Your source file on your device stays untouched.
- **Where it happens** — Studio cleans the picture in your browser before sending it. The upload service repeats the cleanup before storage. If Studio cannot safely process a file, it stops the upload. For a multi-picture JPEG with an HDR gain map, choose a single-image export.
- **Older uploads** — Existing library files, including those you reuse or reframe, keep their original data. To replace one, upload the source again, select the new copy wherever it is used, then save the profile or update the article. Earlier files can remain in Git history, caches and old backups.

Check visible details like street signs or reflections yourself. Review videos, 3D files and embedded textures separately. Remote image links and files added directly to GitHub do not go through Studio’s upload service.

## Managing posts

Open **Posts** in Writing Studio. On a phone, tap **Posts +**. Typing in **Search posts** filters the list as you type without changing the open article.

### Find a post

- **All active** includes Draft, Live and Scheduled. Open this menu to choose one status or look in **Archived** or **Trash**. Search applies to the selected list. The public journal has its own search for published articles.
- Enter a few words from the title, link, introduction, article, date, collection, series, note or image description. Try `lab pendulum`. Words can appear in different places. Capital letters and accents make no difference. **Esc** clears the text. **Enter** focuses the first match. Press **Enter** again to open it.
- Select **Filters +** to choose a collection or sort by newest date, oldest date, title or last edit. **Reset** clears all filters and restores newest first. **Last edited** uses the last explicit save in Studio. Older entries without a recorded edit time follow in article date order until you save them again. Autosave, archiving and restoring do not change the edit time.
- **Scheduled** means you chose Published with a future date. Use **GitHub status → Sync now** on or after the date in UTC, or publish another article then. The date alone does not start a deployment. Check **Live on Pages** to confirm delivery.

### Archive, withdraw or delete

| What you want | What to do |
| --- | --- |
| Keep working privately on a public post | Set **Status → Draft** and choose **Unpublish**. It stays in the active list. |
| Put a saved post away indefinitely | At the bottom of **Write**, choose **Archive** and confirm the title. Look in **All active → Archived**. |
| Remove a post with time to reconsider | Choose **Move to Trash** at the bottom of **Write** or in the archived post dialog. Confirm the title. |
| Get a post back | Choose **Archived** or **Trash** in the status menu. Select the post and choose **Restore as draft**. Open it under **Draft** if you already had unsaved work open. |

Archive and Trash move the last saved version. Check for unsaved edits first. For unpublished changes to a live article, download its Markdown or use **Draft → Unpublish** to keep those edits private. Never choose **Update live** just to make a backup.

A withdrawn article disappears from the journal, public search, feed and sitemap after the next successful sync and deployment. The same applies to a live article you archive or move to Trash. Check **GitHub status** if it is still visible. Earlier public copies can remain in Git history, caches or downloads.

Both lists reserve the original link and keep uploaded media. Restoration keeps the article date and opens a private draft, even for an article that used to be live or scheduled. Check **Preview** and the date before publishing again. A link in either list is skipped during ZIP imports.

**Trash lasts 30 days.** The list shows the cutoff in your local time. At expiry you can no longer restore from Trash. The hosted service clears expired entries daily or on the next save. Local Studio clears expired entries on the next save. Uploads stay in the media library and can still be used by other posts. Separate recovery copies and older backups have their own lifetimes.

**Private backup** includes archived articles and restores them to Archived. It excludes the text of posts in Trash. For a permanent copy, restore a trashed post first, then download a new private backup.

## Reading and research tools

**Search the journal.** Select **All posts** on the homepage. Type in **Search**, or press **/** on the index or a collection page. Each word must appear somewhere in the entry. Search covers article text, headings, titles, introductions, image descriptions, dates, collections, series and notes. Press **Enter** to focus the first match. Press **Esc** to clear the filter. Search runs in the browser over the entries available to that reader.

**Navigate a study.** Use the **Heading** button or Markdown headings (`#`, `##`, `###`). The reader builds **Contents** under the opening figure and gives each heading an address. Select a heading there and copy the browser address to share that section. Renaming a heading can change its address. A thin line at the top tracks reading progress. Code blocks have a **Copy code** button. If clipboard access is unavailable and the text is selected, press **Ctrl+C** or **⌘C**.

**Print or save a PDF.** Open the published article and select **Print / PDF** below the introduction. Choose a printer or the browser’s **Save as PDF** destination. Turn off browser headers and footers for a cleaner copy. The paper layout uses a light background, readable code and tables, figure captions and the article address. Interactive figures become stills. Give large files time to load. If the browser cannot capture a video or 3D file, follow the article address for the interactive version. The printer settings and PDF destinations available depend on the browser and device.

### Notes and academic citations

1. Put the cursor after the claim or sentence in **Write** and choose **Note / Cite**.
2. Select **Footnote** for a short explanation or **Citation** for a source. Give it a unique key such as `period` or `smith-2025`. Type the note or the full reference, including authors, year, title and page where appropriate. Add an optional HTTPS source link.
3. Choose **Insert**. The marker appears in the text and the definition at the end of the Markdown. To cite the same source again, enter the same type and key and leave the other fields empty.
4. Check **Preview**. Footnotes use superscript numbers. Citations use square brackets. The reader numbers each list by first mention, with return arrows for every mention. Edit a definition in the Markdown to correct it everywhere. Check the citation details yourself.

A complete example looks like this.

```markdown
The red line marks the measured period[^period]. We used the same method twice [@smith].

[^period]: The average of ten swings.
[@smith]: A. Smith (2025). *Example measurements*, p. 12. [Source](https://example.org/study)
```

Keep each definition on its own line, separated from the preceding paragraph by a blank line. A marker with no definition stays visible in the text. Leave code examples in code fences.

### Series and related posts

Expand **Post link, image description & margin note** in Write. Enter a **Series name** and optionally a **Part number** from 1 to 9999. Use the same name for all entries, even across collections. Title suggestions come from your library. Numbered entries come first. Unnumbered entries follow in publication order.

The series list near the end of a published article marks the current entry. **Read next** follows the next part when available. Up to three **Related posts** are chosen by collection and shared title or introduction words. The reader skips the current article, series entries and the next link. Sections with no matches stay hidden. Draft Preview only includes the article being edited.

## Autosave and recovery

Studio saves an independent private recovery copy about two seconds after your last edit and periodically during continuous typing. This works even for incomplete articles and changes to live posts. Look for **Autosaved privately** above the title. **Save draft**, **Publish**, **Update live** and **Unpublish** remain explicit actions.

- **Recover after an interruption.** Reopen Studio, choose **Recover edits** in the Posts sidebar, then select the title and time. On phones, open **Posts +** first. Review the text and status before saving. If the library changed since the copy was made, Studio can open it as a separate draft to protect newer work.
- **Manage copies.** Different tabs keep separate copies. An explicit successful save clears that editing session’s automatic copy. The original copy you recovered stays available until you choose **Remove**. Check that you have saved the recovered post first.
- **Connection problems.** Studio retries failed autosaves. If an error persists, keep the tab open and download the Markdown before reloading. The last keystrokes may be missing if the tab closes before the next successful autosave. Finish file uploads and save the post before backing up.
- **Storage.** Hosted recovery copies are private in R2 under `recovery/`. Local Studio uses `.private/recovery/` on disk. They are separate from regular saved posts, GitHub, the public search index and ZIP exports. Profile changes still require **Save profile**.

## Choosing a lead

**All posts** shows the whole cover in the same space as a photo. When you publish, the site takes a still of each video, model, simulation, graph or custom HTML cover. Leave the first view of a custom visual ready to display without a click. Readers can click or tap anywhere on the row to open the interactive article. Photos and animated image files keep their original treatment.

Click **+ Lead media** next to the introduction. On a saved post, click its current thumbnail or label. Choose one option below. **Remove** returns the article to a text lead and keeps the file in your private media library.

| Option | Choose | Reader experience |
| --- | --- | --- |
| Image | JPEG, PNG, WebP or AVIF | The existing image treatment on the index, full colour and enlargement in the article. |
| Animation | GIF, animated WebP, MP4 or WebM | Animated images play as supplied. Video loops muted and has a Play or Pause button in the article. |
| 3D model | A single self-contained GLB | The model turns slowly. Drag to rotate. Pinch or open ⋯ to zoom. Reset returns to the starting view. If the file contains animation clips, the first clip plays. |
| Interactive | Pick a saved experiment, try a starter scene or upload HTML. | Readers can explore the figure using its own controls. |
| Function graph | An equation such as `a*sin(x)` | An adjustable plot with a slider and point inspector. |
| Media library | Select a saved image, video or model | Reuse a file in a new location. |

1. Select the lead, try its preview and confirm. Built-in simulations and graphs need no file. Studio accepts packaged HTML up to 5 MB and other files up to 15 MB. Smaller files load faster on phones.
2. Open **Post link, image description & margin note** and add a short lead description and any credit. Explain what to look for in the introduction. Use **+ Media** in the writing toolbar to add media inside the article.
3. Choose **Preview**, then **Phone width**. Open a post to use its controls. The index and collection artwork still open the article. In a model or simulation, focus the canvas and use the arrow keys to rotate, + and − to zoom, Space to pause or play and Home to reset. Reduced motion starts videos and simulations paused. GIF and WebP playback is controlled by the browser.
4. Save as a draft or publish as usual. To change a published lead, replace it and choose **Update live**. The article URL stays the same. A file shared by other public posts stays online until the last reference is withdrawn.

### Model and graph controls

Drag a model to turn it. Pinch with two fingers or double-click to change the zoom. Choose **⋯** beside **Reset** to show the separate rotation and zoom buttons. Select **⋯** again or press **Esc** in the controls to close them. You can also use the arrow keys, plus, minus, Space and Home when the model has focus.

The important choices stay visible, including playback, wave mode, gravity, steering and the graph slider. Each figure has its own controls. Graphs have zoom under **⋯**. Videos keep their playback button. Uploaded HTML keeps the controls its author supplied, including the custom steering and pendulum figures.

### Function graphs

**Change a graph in place.** Select **Edit** below it or **Edit lead**. Change **Equation · y =** to redraw the live graph. **Description** sets its caption. Try the slider, then choose **Apply**. Use **Replace** to change the type of media.

In either picker, choose **Function graph**. Type the right side of the equation. For example, enter `sin(a*x)` and choose **Insert graph**. In the article, vary **a** with the slider from −5 to 5. Move the pointer across the curve, drag on a phone, or focus the plot and press the left and right arrow keys to inspect **x** and **y**. Open **⋯** for **+** and **−** or use those keys with the graph focused. **Reset** restores the original view.

Use explicit multiplication, as in `2*x`. Formulas support `x`, `a`, `pi`, `e`, parentheses, `+`, `-`, `*`, `/`, `^` and the functions `sin`, `cos`, `tan`, `sqrt`, `abs`, `log` (natural logarithm), `exp`, `atan`, `floor` and `ceil`. Angles are in radians. Limit each expression to 120 characters. The graph samples the function, so check sharp changes and discontinuities separately.

Try pairing `a*sin(x)` with `sin(a*x)`. Adjust each slider independently to compare amplitude and frequency. The initial parameter is 1. Readers’ changes do not edit the article.

### Pendulum and Lorenz attractor

- **Pendulum** models a one-metre pendulum released at 60 degrees. Select the gravity value to cycle through Earth, the Moon and Mars. Compare the time each swing takes.
- **Lorenz attractor** traces a three-dimensional trajectory. Select **ρ** to cycle between 28, 20 and 36. Rotate to see how the two lobes overlap from different angles.
- Both presets work as a lead or a figure between paragraphs, including in pairs. Drag to rotate, use **Play** or **Pause**, and choose **Reset** for the opening view. Reduced motion starts these figures paused.

### Neuron steering

In **+ Lead media** or **+ Media**, choose **Interactive → Neuron steering**. Drag or use the arrow keys to rotate the seven planes. **Step →** pauses the moving pulse and advances it one plane at a time. Select **Play** to resume. Reduced motion starts the diagram paused.

- **Steer** adds −1, 0 or +1 to one unit on the third plane. Select **0** for the baseline. Amber shows an increase and blue a decrease relative to the baseline.
- **Output Δ** shows the final change at the ring on the last plane. **Reset** returns to the opening view and +1 edit. Each reader can explore independently.
- This is a fixed teaching network running in the browser. No model downloads or external inference calls are needed.

For Markdown, set `interactive: steering` for the lead or put `![Neuron steering](simulation:steering)` on its own line inside the article.

### Preparing your files

- **3D** — Export glTF 2.0 as binary **.glb** with a visible mesh and embedded PNG, JPEG or WebP textures. In Blender, choose **File → Export → glTF 2.0**, choose **glTF Binary (.glb)** and turn off compression. Keep the mesh simple. External files, Draco, Meshopt and KTX2 are unsupported. If the viewer cannot display a model, check that WebGL 2 is available and try an uncompressed export. Use an image or short video when a particular rendering must look identical on every device.
- **Video** — Use a short seamless loop. An MP4 with H.264 video is a good starting point. Remove audio tracks before uploading if they contain anything private. Muting playback leaves the original file intact. If playback fails, re-export the clip and check both preview widths.
- **Reuse** — Choose **Markdown & backups → Uploaded media** to download a file, see its uses or reuse it as a lead. Choose **Insert figure** to place any supported upload inside the article. A private ZIP includes hosted uploads, even unused ones. On import, select the unused-files option if you want those too. Models and videos cannot travel inside a Markdown-only download. Use a ZIP to move the files.
- **Privacy** — Publish only media you can share publicly. Git history retains previous uploads. Check videos and models for authoring metadata, audio and embedded resources before publishing.

## Interactive library

Choose **+ Lead media → Interactive** for a cover or **+ Media → Interactive** for a figure in the article. The small **+** between paragraphs opens the same picker. Select an item to see a live preview. Your HTML files and the five starter scenes appear together. **Function graph** is still a shortcut for equations.

### Try it without writing any code

For a quick test, select **Neuron steering**, change **Layers** and use **Reset settings**. Try this before importing your first file.

**Starting settings** control what readers see when the figure loads. Dragging inside the preview lets you test the reader’s controls. **Reset settings** restores the starting values of the version you opened. Choose **Use as lead** or **Insert figure** to place it, or **Save to library** to keep it for later. Changes to articles go live only when you publish.

All five scenes let you set the speed, starting zoom and whether they start paused. Reduced motion also starts them paused. Change wave mode, knot winding, planet or the Lorenz parameter ρ for each corresponding scene. In **Neuron steering**, choose 4–10 layers, an odd grid size from 7–23 neurons per side, the initial layer 3 offset and the two colours. Each layer has the selected number of rows and columns. The original study opens with seven layers of 19 × 19. This is a toy network for explaining an idea.

### Find and organise your work

- Click the star beside an item to favourite it. Use the **All** menu to filter by favourites, folder or earlier versions. Search by name, description, file or the title of a post using that upload.
- Open **Library details** below the preview. Rename the item, describe it and type a folder name or choose one you have used before. Click **Save to library**. These labels are private. Set a public description separately using **Edit** or **Edit lead**.
- **Duplicate** in the library saves a separate copy. **Edit → Duplicate** inside the article adds another instance of the same file. Each instance has its own controls. Use the **Move** handle to rearrange it.
- To change just one figure, open **Edit → Settings** or **Edit lead → Settings**. Change the starting values and confirm with **Replace figure** or **Apply to lead**. Studio keeps the other copies intact. A changed setup is saved separately and you can name it under **Library details**.

## Custom interactive HTML

### Make your first interactive

1. Start a draft. Pick **Interactive → ChatGPT prompt** in the lead or inline picker. Click **Copy ChatGPT prompt**. Replace the three bracketed phrases with the topic, what to show and what the reader can change.
2. Ask ChatGPT for one downloadable HTML file. The prompt asks for minimal controls and editable starting settings. The finished figure runs independently of ChatGPT.
3. Choose **Interactive → Upload HTML → Choose HTML file**. Compare both live previews, try the controls and adjust the starting settings. Use **Choose another** if it needs work. Closing the preview before saving or inserting leaves that file on your computer.
4. Insert the figure, give it a description and save the draft. Check **Preview** at full and phone widths. When you are ready, choose **Published → Publish**.

### Choosing reader controls

Start with the interaction you describe in the article. The ChatGPT prompt asks for a clean cover and a single row of essential controls. Dragging, tapping or pressing an arrow key can often replace a toolbar. Keep author choices such as colours and animation speed in **Starting settings**. Provide **Pause** for motion and check the reduced-motion view.

An **Explore +** panel is optional. Ask for it explicitly if readers need a second view. Existing files that include Explore keep it. The original Presentation and Explore figure still lets readers return with **Done ×** or **Escape** without losing their changes.

On the index and collection pages, compatible figures show just the artwork. Older uploads keep their original controls and **Restart**. Use **Upload HTML** to keep a separate library version when revising a file.

For custom authors, put `data-after-hours-modes="1"` on the opening `<html>` tag. Studio and the updated reader inject `<meta name="after-hours-view" content="cover">` for an index or collection and `content="article"` for interactive use. Assume article if the tag is absent. Mark control groups with `data-ah-controls` and omit labels drawn into the cover. The file handles its own interactions, focus, keyboard controls and reset in the existing sandbox. Switching modes must preserve state. A cover-to-article navigation loads a fresh instance. The host sends only the light or dark setting down to the isolated figure. The figure needs no access to the page, storage or network.

### Light mode for interactive figures

The sun and moon switch changes covers, inline figures, the media picker, Preview and All posts. Models keep their materials and lighting. Built-in scenes use darker marks on light paper. Changing the theme does not restart a mounted figure.

In **Interactive**, open an HTML file or choose **Upload HTML**. Studio runs two independent previews side by side, stacked on phones. You can try different controls in each. Changing **Starting settings** or choosing **Test again** restarts both previews. The comparison does not change your Studio theme or publish anything.

| Label | What to check |
| --- | --- |
| **Native themes** | The file declares its own dark and light palettes. Check text, lines and buttons in both. The neuron steering diagram has separate **Increase** and **Decrease** colours for each palette. |
| **Automatic theme** | Studio adjusts older dark diagrams for light paper without rewriting the file. Check any colours used as measurements. |
| **Original colours** | Studio detected embedded media and skips automatic recolouring. A dark background may remain. Ask for native themes if needed. |

**Rendered** means the initial check found content. Studio flags script errors, possible blank canvases, mismatched backgrounds and checks that time out. These checks are advisory. A slow animation or a 3D canvas can need a manual check, and Studio cannot judge every label or interaction. Inspect both previews before inserting. Use **Test again** to restart. For a problem file, send the HTML and the warning to ChatGPT with the **ChatGPT prompt** and choose the revised file. In article **Preview**, switch themes while paused and try phone width too.

The checks apply only to custom HTML. Regular images, portraits, GIFs and videos keep the same colours and existing thumbnail styling. The Studio checker returns a short status from each isolated preview. It sends no image samples to the editor. The file itself controls any photos it draws into a canvas, so inspect those in both modes.

For precise control, the **ChatGPT prompt** now requests both palettes. Put `data-after-hours-theme="1"` on the opening `<html>` tag to take charge of the colours. Use `html[data-ah-theme="light"]` for CSS and redraw a canvas on the `after-hours-theme` window event, even when paused. Use a white or transparent light background so the page colour shows through. For files with embedded media use the light paper colour `#f8f8f5` directly and keep the media unfiltered.

```js
function repaint() {
  const light = document.documentElement.dataset.ahTheme === 'light'
  drawCurrentFrame(light)
}
window.addEventListener('after-hours-theme', repaint)
repaint()
```

Replace `drawCurrentFrame` with your own drawing function. Keep the same camera, simulation time and controls. Outside the journal, the missing setting defaults to dark.

### Reuse and revise

Choose **Interactive** and select a saved upload. **Download HTML** retrieves that version’s standalone file. To revise its behaviour, give the file to ChatGPT, describe the change, then use **Replace HTML → Choose HTML file → Save replacement**. The updated file becomes the library choice for future use. The prior version is under **Earlier versions**. Published figures keep their existing files. To switch an existing figure to the new one, use **Edit → Replace → Interactive**, choose the revision and publish the article again.

### How Studio finds settings

Ordinary offline HTML still works. Controls appear in Studio when the file includes an optional settings block and uses those values. If the file has no settings, ask ChatGPT to add them with the copied prompt. Supported controls include sliders, colours, on/off switches and lists of choices.

For a hand-written file, put one block like this before the drawing script. Use 1–12 named fields with a label and an initial value. Give each range a positive step and each dropdown a list of strings.

```html
<script id="after-hours-settings" type="application/json">
{
  "speed": {"type":"range","label":"Speed","min":0.25,"max":3,"step":0.25,"value":1},
  "ink": {"type":"color","label":"Colour","value":"#e2e8eb"},
  "grid": {"type":"toggle","label":"Grid","value":true},
  "shape": {"type":"select","label":"Shape","options":["Line","Dots"],"value":"Line"}
}
</script>
```

Read the data with `const settings = JSON.parse(document.getElementById('after-hours-settings').textContent)`. Use values such as `settings.speed.value` when you draw the figure and when the reader resets it. Studio changes the values in the saved copy. File authors control how the drawing responds.

### File checklist

- Use a trusted, complete UTF-8 HTML document with inline JavaScript, CSS and assets. Aim for under 4 MB. The packaged limit is 5 MB. Use the built-in prompt for a responsive layout with keyboard, touch and reduced-motion support.
- The display is an isolated frame. Use a self-contained file without CDNs, external images, requests, imports, frames, forms, storage or sign-in. A file that depends on a remote library may appear blank. Ask the creator to embed it or use plain JavaScript. No file checker can tell you whether code is trustworthy.
- The figure has a landscape frame. Start at full width and check the smallest screen you expect. Use a single row for detailed controls. Readers’ changes are temporary. Figures can restart after scrolling far away or reopening an article. Include a short written explanation for print and readers who cannot run the figure.
- Check the filename, source and all embedded data before publishing. Anyone can read a published visualization’s code. Leave out personal data, credentials and API keys. The image metadata cleaner does not process files embedded in HTML.
- Studio stores the source inside a data file ending in `.viz.json`. Use a ZIP backup to carry the data with the Markdown. **Interactive → Download HTML** retrieves the HTML for editing. A shared upload stays public until its last live reference is withdrawn and Pages finishes deploying. Earlier versions remain in Git history.

## Seeing figures while you write

**Write** shows a figure where it sits between your paragraphs. You can keep typing above or below it, drag a model, change a simulation or pause a video. These controls affect your current view only. Playing a video or turning a model leaves the post unchanged.

1. Place your cursor between paragraphs and choose **+ Media**. Pick a file or a built-in simulation. Wait for the upload to finish, then continue writing below the figure.
2. Click the description below a figure or choose **Edit**. You can also **Duplicate**, **Replace** or change a graph’s equation here. Enter a description and choose **Apply**. For an image this becomes its alternative text. For a model, video or simulation it also appears as the caption.
3. To remove an occurrence, choose **Edit → Remove figure**. The private upload and any other copies stay available. Undo with **Ctrl+Z** on Windows or **⌘Z** on Mac.
4. Drag **Move** to rearrange figures in **Write**. Drop at another figure’s side to pair them. Drag a corner to resize one. To inspect the underlying text, choose **Markdown** in the toolbar. Choose **Show media** to return to the visual view.

Studio shows standalone figures in existing drafts automatically. Code samples and images mixed into a sentence stay as text in Write. To display one of those images as a figure, put its Markdown on a separate line between blank lines. If Studio opens in plain Markdown after a connection problem, you can still write and save. Save or download your work before refreshing.

**Preview** still shows the finished article and its phone layout. Use **Download Markdown ↓** to save the current text, including unsaved edits. Use **Save draft** followed by **Private backup** to include the media files.

### Rearranging figures

The thin white corners resize the figure. Dragging inside a visualization operates its controls. Use the separate **Move** handle to move the whole figure. If the menu offers no directions, add another paragraph first. The lead has a fixed position.

1. In **Write**, click **Move** below a figure for a menu of directions. To drag instead, press and hold the dotted **Move** handle. Drag up or down. With a mouse you can also drag a picture, animated image or video directly. Dragging inside a 3D model or simulation still rotates it.
2. Watch for the thin white line. It marks the new position between paragraphs or figures. Hold near the top or bottom of the writing area to scroll through a long article. Release at the line to drop. To cancel, press **Esc** or release outside the writing area.
3. Choose **Preview** to check the order, then **Save draft** or **Update live**. Each move keeps the description and original file together. If you reuse a file, only the occurrence you moved changes position. The lead stays where it is.

**On a phone**, drag by **Move**. You can also tap or click **Move** to choose a direction or jump to the beginning or end. The menu shows only the available moves.

**With a keyboard**, Tab to **Move**. Press ↑ or ↓ to move one block, or Home or End to move to the beginning or end. A list, table, quote or code block moves past the figure as a unit. **Ctrl+Z** on Windows or **⌘Z** on Mac undoes one move.

### Placing figures side by side

1. Insert two figures with **+ Media**. Drag **Move** from one to the left or right edge of the other. Release when you see a **vertical line** and **Place left** or **Place right**. A horizontal line puts the figure on its own row. On a computer you can also drag a picture, GIF or video directly. Use **Move** for models and simulations so dragging inside them still rotates the view.
2. A new row starts at **50 / 50**. Drag the divider to give either side 30–70% of the space. Click it for an exact percentage or choose **Equal widths**. A corner changes just that figure’s size within its column. The divider changes both columns.
3. Choose **Move → Swap sides** or drag one figure onto its partner. **Move → Separate figures** puts both back on their own rows. You can also drag just one out to a horizontal line. Removing a figure leaves the other one in place. Each keeps its description and individual size.
4. Check **Preview** at full width and **Phone width** before saving. Choose **Save draft**, **Publish** or **Update live** as usual. Readers see the figures and their playback or model controls. The divider and editing handles stay in Write.

**On a phone or with a keyboard**, put two figures in consecutive paragraphs, then choose **Move → Pair with previous** or **Pair with next**. Use **Move → Column widths** even when the figures are stacked. With the divider focused, use ← or → for one percentage point, hold Shift for five, or press Enter for exact widths. Press **Esc** during a drag to cancel. Undo reverses one change at a time.

**Narrow layouts** stack the left figure above the right when the available text column is under 540 pixels. Each figure uses its own saved width within the available space. The split returns automatically when the column widens. For two detailed models, start with equal widths. For a wide diagram alongside a small animation, try 65 / 35.

**Markdown and backups** keep a pair together on one line. For example, `![Wave](simulation:wave) {split=60} ![Knot](simulation:knot)` gives the wave 60% of the row after the gap. The split marker is specific to After Hours and may appear as text in other Markdown apps. Put a blank line before and after the pair. Use a private ZIP to include your uploaded files.

### Resizing figures

1. In **Write**, point at a figure and drag any white corner inward or outward. On a touch screen the corners are already visible. The percentage shows how much of the text column the figure occupies. Release to keep that size or press **Esc** to cancel.
2. For an exact size, choose **Edit**, enter a whole number from **30** to **100** under **Width**, then choose **Apply**. To return to the original layout, choose **Edit** and **Reset size**. You can also clear the width and choose **Apply**. One undo reverses one drag.
3. Check **Preview** and **Phone width**, then **Save draft**, **Publish** or **Update live**. A figure set to 60% uses 60% of the text column in every view. The column gets narrower on phones, so check that small labels are still readable.

Pictures, GIFs, videos, GLB models and simulations stay centered and keep their proportions. Only the chosen occurrence changes. You can use one file for a small overview and a full-width detail. The original upload, lead and other articles stay as they were. A small image may look soft if enlarged. Captions and controls use the available column. Within a pair, each figure has its own column.

Use **Move** to rearrange a figure. Drag inside a model or simulation to rotate it. Drag a corner to resize it.

In **Markdown**, a custom size looks like `![Standing waves](simulation:wave){width=60%}`. Keep it on its own line with a blank line on each side. The size travels with the figure when you move it, save a draft or restore a backup. Other Markdown readers may display the width text literally.

## Adding media inside an article

Place the cursor between paragraphs and click **+ Media** in the writing toolbar. You can also tap the **+** between two paragraphs. The **Inline media** dialog uses the same choices as the lead. Repeat as often as you need. Adding a figure leaves the lead unchanged.

| Choice | What to do |
| --- | --- |
| Image | Choose a JPEG, PNG, WebP or AVIF. Choose **Edit** and replace “Describe the image” with a useful description. Readers can enlarge the image. |
| Animation | Choose a GIF, animated WebP, MP4 or WebM. Video loops muted and has its own Play or Pause control. |
| 3D model | Choose a self-contained GLB with embedded textures. Drag to turn it, open **⋯** for zoom or choose **Reset**. |
| Interactive | Choose a scene or your own HTML, adjust its starting settings and choose **Insert figure**. |
| Function graph | Enter an equation, check the live graph and choose **Insert graph**. |
| Media library | Reuse an image, video or model. |

To reuse an interactive, open **Interactive**. For an image, video or model, choose **+ Media → Media library**, select the file and choose **Insert figure**. Each copy can be controlled independently.

If the cursor is inside another image link, Studio places the new block after that link. If an earlier insertion split an image description, choose **Preview → Repair and preview** when offered. Check both figures in **Write**, then choose **Save draft**. You can also choose **Preview as written** to leave the text alone.

### Checking Preview

**Preview** shows the current unsaved article. Check **Phone width** as well as full width. Scroll through long articles to load each figure. **Write** takes you back to the same draft. Wait for the upload to finish before previewing. If a file is missing, check its upload or insert it again from **Uploaded media**. If your sign-in has expired, sign in to Studio in another tab, then retry. Save your changes before refreshing.

Studio sends the preview its fonts, styles, scripts and referenced uploads from the signed-in editor. Previewing a draft does not publish it. New uploads stay private until you publish. A file used by more than one live figure remains public until the last reference is removed and the deployment completes. A private backup includes uploaded files, including custom interactive data. A Markdown download contains their references only.

## Connect GitHub once

1. Under **Connect GitHub → Continue to GitHub**, create the private App as **hyvvs**. The manifest uses the protected origin for the homepage, `/studio/` for return and callback, and `/studio/?github=install` for setup. Webhooks are disabled. The only requested repository permission is Contents read and write, in addition to GitHub's automatic metadata access.
2. Follow **Install the app**. Choose **Only select repositories → hyvvs/blog**. Leave [Pages](https://github.com/hyvvs/blog/settings/pages) set to GitHub Actions.
3. Return to Studio. Review the list of public entries and select **Enable automatic publishing**. An untouched journal authenticates and compares the repository without committing. A saved profile will sync even without articles. The account and repository selection are checked. Server-side installation tokens are short-lived and scoped to this repository.

If GitHub is unavailable, the private save survives. Use **Retry sync**. If the build fails, fix the problem shown in [Actions](https://github.com/hyvvs/blog/actions/workflows/pages.yml) and update the post or rerun the workflow. A failed build never advances Pages. If an owned file changed elsewhere, reconcile the Git and Studio versions before retrying. Studio refuses conflicting writes, keeps unrelated files and never force-pushes. Git-only articles are independent of the Studio library.

**Pause** stops automatic pushes. **Disconnect** deletes the stored encrypted App key. Revoke the installation and key in GitHub as well when retiring access. Published content remains online.

## Backup, restore and recovery

- **Private backup** also includes Interactive names, descriptions, folders, favourites and version labels. Leave **Restore Interactive names, folders and favourites** selected on import. Select **Restore unused files** when offered to bring back library files that no article uses. Imported files receive fresh paths. Existing labels stay unchanged. These labels never enter the Published ZIP.

- Save pending edits. **Markdown & backups → Uploaded media** lets you review, download and reuse uploads. **Private backup** contains saved posts, drafts, archived articles, the profile, the profile photo, linked uploads and unused hosted uploads. Keep the ZIP encrypted outside this public repository. Remote HTTPS images are links. **Published ZIP** contains only the profile, due published posts and the local files they display.
- **Import Markdown, ZIP or editor JSON** accepts a single Markdown file, a Studio ZIP or an earlier editor backup. ZIP imports skip existing slugs. Review the count and choose whether to include the profile and unused uploads. Profile changes can sync immediately. Archived entries return to Archived. Other entries arrive as drafts. Check the images and links before republishing. Import into a paused or clean Studio during disaster recovery. Compare existing GitHub content before resuming.
- The packaged HTML limit is 5 MB. Other uploads are limited to 15 MB each. ZIP imports allow 250 MB compressed, 300 MB expanded and 16 MB per file. Keep a second private copy of larger libraries. A ZIP excludes credentials, hosting configuration, Git sync state and the separate sample set. Preserve those assets separately. Keep the old source and storage until a validated restore and explicit retirement approval.
- For a full recovery preserve a private snapshot of the R2 bucket, including the Git sync ownership ledger, and the same Worker configuration. If access to the wrapping secret is lost, revoke the old App in GitHub, disconnect and register a new one. Do not copy identity or App records between accounts. Never share keys in chat, frontend code or Git.
- Sign out via **How it works → Sign out of Studio**. [Access logout](https://developers.cloudflare.com/cloudflare-one/access-controls/access-settings/session-management/) revokes the Access session across applications. On shared machines also sign out of Cloudflare and GitHub. Enable [Cloudflare two-factor authentication](https://developers.cloudflare.com/fundamentals/user-profiles/2fa/) with a hardware key or passkey where supported. Register a second method and store both providers' recovery codes offline. Use provider account recovery if locked out. Do not open the Worker to the public to regain access.

## Infrastructure and deployment

The [public website](https://hyvvs.github.io/blog/) is a static GitHub Pages project. Only `_site/` is deployed by `.github/workflows/pages.yml` after tests and a successful build on main. The public site exposes `posts/<slug>/`, collection routes, the archive, [RSS](https://hyvvs.github.io/blog/feed.xml), the [sitemap](https://hyvvs.github.io/blog/sitemap.xml) and a build SHA in `deployment.json`. A first empty deployment requires the one-time repository variable `PUBLISH_EMPTY_SITE=true`. Remove it after the run. Studio writes `content/.studio-published` on first article or profile publication so the last article can be withdrawn.

The private editor, API, preview and examples share one Cloudflare Worker. The protected address is kept in the owner's bookmarks and Cloudflare dashboard. No publishing or editing step requires a local machine or an AI service.

- Keep R2 bucket `after-hours-studio-private` private, with no public domain or r2.dev access. The `BUCKET` binding stores `journal/files.json`, `journal/images/`, `samples/` and `studio-github/`. Only the Worker can serve these objects to an authenticated owner. The App signing key is wrapped with AES-GCM using the owner identity as additional authenticated data.
- Protect the entire hostname with a Cloudflare Access self-hosted application. Use one Allow policy for the exact owner email and require the Cloudflare login method. Keep preview URLs disabled. Worker secrets are `STUDIO_ORIGIN` (HTTPS origin with no trailing slash), `OWNER_EMAIL`, `ACCESS_TEAM` (team hostname), `ACCESS_AUD` (application audience) and `STUDIO_WRAP_KEY` (32 random bytes, base64). Configure them through the Worker settings. Preserve the existing wrapping key on upgrades. The Worker checks the signed [Access assertion](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/), hostname, audience, issuer, expiration and owner before serving anything.
- For a new installation, restore the eight original JPEGs from your private copy to `samples/<slug>.jpg` in R2. The public source already includes the example text in `examples/posts.json`. The static output excludes both the catalog and the reference images.
- Use Node.js 22 or later. Run the following in a clean checkout when changing editor code. The last command requires the official Wrangler CLI authenticated to the owner's account. Deploying a public article never requires this step.

```sh
npm test
npm run build
npm run worker
node scripts/validate-artifact.mjs
wrangler deploy --keep-vars
```

Check a signed-out request to the Studio, an API and an image, then check the signed-in editor and demo. Public pushes do not automatically redeploy the private Worker. Developer tests simulate Access, GitHub and storage. Verify live integrations separately.

## Future custom domain

After registering a domain you own, verify it in GitHub. Configure [Pages custom domain and DNS](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site), enable HTTPS, set the Actions variable and the Worker variable `BLOG_URL` to the new public HTTPS URL with its trailing slash, and rebuild. Verify the homepage, article paths, RSS, sitemap and deployment status.

For the private subdomain, set up Access on its entire hostname first. Configure a [Worker custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) and update `wrangler.json` with that route, `workers_dev: false` and `preview_urls: false`. Update `STUDIO_ORIGIN` and the audience if it changed. Change the GitHub App homepage, callback and setup URLs to the new host. Retain the same owner, bucket and wrapping key. Verify signed-out rejection, sign-in, sync and logout before retiring the old hostname.

## Limits

A small personal site can fit the [Workers free allowance](https://developers.cloudflare.com/workers/platform/limits/) of 100,000 requests per day and 10 ms CPU per request. Large uploads or syncs may hit CPU or subrequest limits. [R2 Standard](https://developers.cloudflare.com/r2/pricing/) includes 10 GB-month, one million Class A and ten million Class B operations per month across the account. Overage is billable. [Access Free](https://www.cloudflare.com/plans/zero-trust-services/) covers a single owner. [Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) include 1 GB per site and a soft 100 GB monthly bandwidth allowance. A custom domain has separate registration and renewal costs.

## Local development and manual publishing

Use Node.js 22 or newer. Local development works without installing packages.

GitHub Pages prepares lightweight archive thumbnails automatically. To reproduce that step locally with Chrome installed, run `npm ci --prefix scripts/posters --ignore-scripts` and set `ARCHIVE_PREVIEWS=1` for `npm run build`. Only published covers are captured. If a thumbnail is missing, the reader renders the cover as its row approaches the screen. Studio and local development use this same fallback.

```sh
git clone https://github.com/hyvvs/blog.git
cd blog
npm run dev
```

Open [the journal](http://127.0.0.1:5173/) or [Studio](http://127.0.0.1:5173/studio/). Studio is a local authoring tool. Keep the development server on your own computer. Serve only the built directory on the public web.

1. Choose **Author profile** and set a name or alias, optional photo, bio and up to six HTTPS links.
2. Choose **New**, pick a collection and write Markdown. Adding an image, summary, margin note or project links is optional. Use **Preview** to check desktop and phone layouts.
3. Choose **Save draft**. A draft stays under `.private/drafts/`. Choose **Published** and save to write a Markdown file under `content/posts/`. Uploaded files used by that post are copied into `content/images/`. You can edit the same files in your code editor. Reload Studio after external changes. It rejects stale saves.
4. In the local Studio choose **Publish to GitHub**, review the file list and select **Push to main**. This uses the Git credentials already configured on your computer. You can also use the terminal commands below. Review the content changes before pushing. This repository is public. Do not commit any private material, including scheduled or unpublished files. Changing back to Draft removes a post from the next build but cannot erase Git history. Remove unused public media explicitly.

```sh
git add content
git diff --cached --stat
git commit -m "Publish notebook entry"
git push origin main
```

Local changes stay on your machine until committed. When adding posts manually, use one lowercase, hyphenated filename per post, for example `content/posts/first-measurement.md`.

```markdown
---
title: My first measurement
date: 2026-01-03
collection: Studies
---

I repeated the measurement at three distances.

## Method

The instrument stayed in one place while I moved the target.
```

The supported front matter is one field per line. Use JSON double quotes for multiline values or punctuation. Optional keys are `summary`, `note`, `image`, `alt`, `credit`, `source`, `repo` and `demo`. Use one lead field per article. Use `image` for still images and animated images, `lead: "images/part.glb"` for a GLB, MP4 or WebM upload, or `interactive: wave`, `interactive: knot` `interactive: steering`, `interactive: pendulum` or `interactive: lorenz` for a simulation. Graphs use `interactive: graph:sin%28a*x%29` or `![Sine curve](simulation:graph:sin%28a*x%29)` in the body. `series` and `part` group entries across collections. A slug defaults to the filename and stays fixed when the title changes. Use `images/example.jpg` for a media path under content, including inline Markdown images. Inline uploads can use regular Markdown, optional titles or reference definitions. The publisher includes only displayed images, so a Markdown example in a code block does not publish an upload. An absent local image blocks the build and leaves the previous deployment in place. Remote images require HTTPS. Markdown supports code fences, lists, links, tables and quotes. For math use double dollar signs for display equations. Pages with equations load KaTeX from jsDelivr. The site escapes raw HTML.

Private management data lives in `.private/post-index.json` locally and in the protected `journal/files.json` object when hosted. Only active Markdown is considered by the publisher. The archive and Trash are outside that set. A daily Worker trigger at 03:17 UTC prunes expired records with a conditional write. Expired entries are hidden and cannot be restored even before that job runs.

### Inline Markdown

Use regular Markdown for images and GIFs. Studio writes standalone media blocks for videos, GLBs, packaged HTML and built-in simulations. The custom visual uses `lead: "images/name.viz.json"` or `![Trace](media:images/name.viz.json)`. Upload through Studio so the file is validated and wrapped as data. Raw HTML is never served as an uploaded page. Use one block per paragraph or join two figures with the split marker described above. Only referenced uploads are included in publication. Code samples are ignored.

```markdown
![Bench photograph](images/bench.jpg)

![Rotor in motion](media:images/rotor.webm)

![Exploded view](media:images/assembly.glb)

![Standing waves](simulation:wave)

![Torus knot](simulation:knot)
```

## Updating the writing tools

The checked-in `vendor/codemirror.js` contains the editor core and license notices. The build serves it only through the authorized Studio route, together with the existing Marked lexer and the reader’s media controls. No installation is needed for normal development or deployment. To regenerate after changing imports in `scripts/build-writer.mjs`, run these commands from a temporary build directory with a package.json, substituting the checkout path.

```sh
npm install --no-save --ignore-scripts @codemirror/view@6.44.3 @codemirror/state@6.7.6 @codemirror/commands@6.11.2 esbuild@0.28.2
node /path/to/blog/scripts/build-writer.mjs
```

## Updating the 3D viewer

The reader loads the bundled viewer only when displaying a GLB. The checked-in build needs no npm installation. To regenerate it after changing `scripts/model-viewer.mjs`, install `three@0.187.0` and `esbuild@0.28.2` as temporary build tools. Keep the Three.js license next to the output.

```sh
npm install --no-save --package-lock=false three@0.187.0 esbuild@0.28.2
npx --no-install esbuild scripts/model-viewer.mjs --bundle --format=iife --global-name=AfterHours3D --target=es2022 --minify --legal-comments=inline --outfile=vendor/model.js
node -e "require('node:fs').copyFileSync('node_modules/three/LICENSE','vendor/three-LICENSE.txt')"
```

## Structure

- `theme/` contains the index, reading layout, interaction code, fonts and font licences.
- `studio/` contains the browser editor.
- `worker/engine.js` formats Markdown, pages and RSS. `worker/index.js` handles file persistence, previews and owner authorisation.
- `worker/access.js` validates Cloudflare identity. `worker/github.js` connects the GitHub App, synchronizes content and checks live deployment status.
- `wrangler.json` declares the independent Worker and private R2 binding.
- `scripts/` contains the local file adapter, test suite and build tools.
- `vendor/` includes Marked, fflate and the self-hosted Three.js viewer with licences.

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const source=await readFile(workerPath,'utf8');
const config=JSON.parse(await readFile(resolve(projectRoot,'wrangler.json'),'utf8'));
assert.equal(config.main,'dist/server/index.js');
assert.equal(config.preview_urls,false);
assert.ok(config.r2_buckets.some(b=>b.binding==='BUCKET'&&b.bucket_name==='after-hours-studio-private'));

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

console.log("Artifact is valid ESM and exports default.fetch");

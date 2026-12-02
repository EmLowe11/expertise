#!/usr/bin/env node
// Bundle each Netlify Function with esbuild (Netlify's node_bundler) and load the result,
// to catch import/JSON/bundling problems before deploying.
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";

const dir = "netlify/functions";
const out = fs.mkdtempSync(path.join(os.tmpdir(), "rr-fn-"));
let failed = 0;
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".mjs"))) {
  const outfile = path.join(out, f);
  try {
    await build({ entryPoints: [path.join(dir, f)], bundle: true, platform: "node", format: "esm", target: "node20", outfile, logLevel: "error",
      banner: { js: "import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);" } });
    const mod = await import(pathToFileURL(outfile).href);
    const okShape = typeof mod.default === "function" && typeof mod.config?.path === "string";
    console.log(`${okShape ? "PASS" : "FAIL"}  ${f} → ${(fs.statSync(outfile).size / 1024).toFixed(0)} KB, path ${mod.config?.path}`);
    if (!okShape) failed++;
  } catch (e) {
    console.log(`FAIL  ${f}: ${e.message}`);
    failed++;
  }
}
fs.rmSync(out, { recursive: true, force: true });
process.exit(failed ? 1 : 0);

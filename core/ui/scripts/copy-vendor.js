#!/usr/bin/env node
/**
 * Copies third-party browser bundles into dist/ so the WebView can load them
 * offline. Runs automatically as `npm run postbuild`.
 */

const fs = require('fs');
const path = require('path');

const ROOT = __dirname.replace(/[\\/]scripts$/, '');
const NODE_MODULES = path.join(ROOT, 'node_modules');
const DIST = path.join(ROOT, 'dist');

const FILES = [
  ['jszip/dist/jszip.min.js', 'jszip.min.js'],
  // The Practice Tool's tab view loads alphaTab on first use (ts/practiceTool/tab/alphaTabLoader.ts),
  // so it lives under vendor/, which the editor's launch prefetch skips. Bravura and SONiVOX stay local; score audio never requires a CDN.
  ['@coderline/alphatab/dist/alphaTab.min.js', 'vendor/alphatab/alphaTab.min.js'],
  ['@coderline/alphatab/LICENSE', 'vendor/alphatab/LICENSE'],
  ['@coderline/alphatab/dist/soundfont/sonivox.sf2', 'vendor/alphatab/soundfont/sonivox.sf2'],
  ['@coderline/alphatab/dist/soundfont/LICENSE', 'vendor/alphatab/soundfont/LICENSE'],
  ['@coderline/alphatab/dist/soundfont/README.md', 'vendor/alphatab/soundfont/README.md'],
  ['typescript/LICENSE.txt', 'vendor/alphatab/soundfont/Apache-2.0.txt'],
  ['@coderline/alphatab/dist/font/Bravura.woff2', 'vendor/alphatab/font/Bravura.woff2'],
  ['@coderline/alphatab/dist/font/Bravura.woff', 'vendor/alphatab/font/Bravura.woff'],
  ['@coderline/alphatab/dist/font/Bravura-OFL.txt', 'vendor/alphatab/font/Bravura-OFL.txt'],
];

// JUCE's own frontend helper binds the editor-only PDF function without another bridge protocol.
const juceInterop = path.resolve(ROOT, '../..', 'juce/JUCE/modules/juce_gui_extra/native/typescript/webview-interop/dist/index.js');
fs.mkdirSync(path.join(DIST, 'vendor/juce'), { recursive: true });
fs.copyFileSync(juceInterop, path.join(DIST, 'vendor/juce/index.js'));

let copied = 0;
const missing = [];

for (const [source, target] of FILES) {
  const from = path.join(NODE_MODULES, source);
  const to = path.join(DIST, target);
  if (!fs.existsSync(from)) {
    missing.push(source);
    continue;
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  copied += 1;
}

console.log(`[copy-vendor] copied ${copied}/${FILES.length} vendor files into dist/`);

if (missing.length > 0) {
  console.error(`[copy-vendor] missing dependencies (run npm install): ${missing.join(', ')}`);
  process.exitCode = 1;
}

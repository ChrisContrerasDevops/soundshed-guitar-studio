// Original, freely reusable Guitar Studio exercise. No third-party music.
const fs = require('node:fs');
const path = require('node:path');
const at = require('../../core/ui/node_modules/@coderline/alphatab/dist/alphaTab.js');
const tex = `\\title "Guitar Studio Fretboard Exercise" \\tempo 100
\\track "Seven-string Guitar" \\instrument 25 \\capo 2 \\tuning E4 B3 G3 D3 A2 E2 B1 .
:4 (0.7 2.6 2.5) 3.3 5.2 7.1 | :4 1.7 3.6 (2.4 2.3) r | :1 (0.7 0.6 0.5) | :1 r
\\track "Bass" \\instrument 34 \\tuning G2 D2 A1 E1 .
:2 0.4 2.3 | :2 (3.4 2.2) 5.1 | :1 0.4 | :1 r`;
const score = at.importer.ScoreLoader.loadAlphaTex(tex);
const dest = path.resolve(__dirname, '../../core/ui/tests/fixtures/guitar-studio/fretboard-exercise.gp');
fs.writeFileSync(dest, new at.exporter.Gp7Exporter().export(score));
console.log(dest);

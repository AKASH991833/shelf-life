#!/usr/bin/env node
/* Builds index.html (the file GitHub Pages serves) from template.html,
   style.css and the seven source modules. No dependencies, no network.
   Usage: node build.js */
const fs = require('fs');
const path = require('path');
const root = __dirname;
const read = f => fs.readFileSync(path.join(root, f), 'utf8');

const MODULES = ['core.js', 'art.js', 'levels.js', 'sdk.js', 'game.js', 'ui.js', 'main.js'];
const css = read('style.css');
const js = MODULES.map(f => '/* ===== ' + f + ' ===== */\n' + read(f)).join('\n');

let out = read('template.html')
  .replace('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>')
  .replace(/\s*<script src="(core|art|levels|sdk|game|ui|main)\.js"><\/script>/g, '');

if (out.indexOf('</body>') < 0) throw new Error('template.html has no </body>');
out = out.replace('</body>', '<script>\n' + js + '\n</script>\n</body>');

fs.writeFileSync(path.join(root, 'index.html'), out);
console.log('index.html written:', (Buffer.byteLength(out) / 1024).toFixed(1) + ' KB');

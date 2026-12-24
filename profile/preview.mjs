// Makes preview.html: the README in dark and light at GitHub's width. Open it in a browser before pushing.
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), md = readFileSync(new URL('README.md', root), 'utf8').replace(/<source[^>]*>/g, ''), side = (m, bg) => `<section style="background:${bg}"><div>${m === 'dark' ? md.replaceAll('-light.svg', '-dark.svg') : md}</div></section>`;
writeFileSync(new URL('preview.html', root), `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Profile preview</title><style>body{margin:0}section{padding:32px 24px}div{max-width:846px;margin:auto}p{margin:0 0 16px}img{max-width:100%;vertical-align:bottom}</style>${side('dark', '#0d1117')}${side('light', '#fff')}`);
console.log('Made preview.html');

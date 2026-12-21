import { mkdir, copyFile, cp, readFile, writeFile } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
await mkdir(new URL('dist/', root), { recursive: true });
await copyFile(new URL('index.html', root), new URL('dist/index.html', root));
await cp(new URL('src/', root), new URL('dist/src/', root), { recursive: true });

// Keep a self-contained copy that also works directly from a downloaded file.
const read = path => readFile(new URL(path, root), 'utf8');
const modules = await Promise.all(['questions', 'game', 'countdown', 'app'].map(name => read(`src/${name}.js`)));
const script = modules.join('\n').replace(/^import .*?;\r?$/gm, '').replace(/^export /gm, '');
const tokens = await read('src/tokens.css');
const styles = (await read('src/styles.css')).replace("@import url('./tokens.css');", () => tokens);
const standalone = (await read('index.html'))
  .replace('<link rel="stylesheet" href="./src/styles.css">', () => `<style>\n${styles}\n</style>`)
  .replace('<script type="module" src="./src/app.js"></script>', () => `<script type="module">\n${script}\n</script>`);
await writeFile(new URL('dist/jo-faerre-jo-bedre.html', root), standalone);
console.log('Bygget i dist/ med en selvstændig jo-faerre-jo-bedre.html til download.');

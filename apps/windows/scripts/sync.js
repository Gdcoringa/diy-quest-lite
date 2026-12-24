// Copia a página (fonte única na raiz do repositório) para dentro do app.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', '..', '..'), out = path.join(__dirname, '..', 'app');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest']) fs.copyFileSync(path.join(root, f), path.join(out, f));
fs.cpSync(path.join(root, 'icons'), path.join(out, 'icons'), { recursive: true });
fs.mkdirSync(path.join(__dirname, '..', 'build'), { recursive: true });
fs.copyFileSync(path.join(root, 'icons', 'icon.ico'), path.join(__dirname, '..', 'build', 'icon.ico'));
console.log('app/ atualizado a partir de', root);

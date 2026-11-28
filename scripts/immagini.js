// Converte le illustrazioni generate (img/_grezze/*.png) in incisioni per l'app:
// bianco e nero, lato 768 px, WebP, in img/oggetti/. Poi rigenera img/oggetti/indice.json.
// Uso: node scripts/immagini.js   (serve ffmpeg nel PATH)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const grezze = path.join(__dirname, '..', 'img', '_grezze');
const dest = path.join(__dirname, '..', 'img', 'oggetti');
if (fs.existsSync(grezze)) {
  for (const f of fs.readdirSync(grezze).filter(x => x.endsWith('.png') && !x.startsWith('scena-'))) {
    const out = path.join(dest, f.replace(/\.png$/, '.webp'));
    if (fs.existsSync(out) && fs.statSync(out).mtimeMs > fs.statSync(path.join(grezze, f)).mtimeMs) continue;
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(grezze, f), '-vf', 'scale=768:768:force_original_aspect_ratio=decrease,format=gray', '-c:v', 'libwebp', '-quality', '82', out]);
    console.log('convertita', f);
  }
}
const lista = fs.readdirSync(dest).filter(f => f.endsWith('.webp')).map(f => f.slice(0, -5)).sort();
fs.writeFileSync(path.join(dest, 'indice.json'), JSON.stringify({ v: Date.now().toString(36), l: lista }));
console.log(lista.length + ' illustrazioni nell\'indice');

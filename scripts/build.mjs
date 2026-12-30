import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const publicDir = path.join(root, 'public');
const requiredFiles = [
  path.join(publicDir, 'assets', 'logo.webp'),
  path.join(publicDir, 'assets', 'styles.css'),
  path.join(publicDir, 'assets', 'app.js'),
  path.join(publicDir, 'cv.html'),
  path.join(root, 'migrations', '0001_init.sql'),
  path.join(root, 'seed.sql'),
];

for (const file of requiredFiles) {
  if (!fs.existsSync(file)) {
    console.error(`[build] Missing required file: ${path.relative(root, file)}`);
    process.exit(1);
  }
}

const mediaDir = path.join(publicDir, 'media');
const mediaCount = fs.existsSync(mediaDir)
  ? fs.readdirSync(mediaDir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).length
  : 0;

console.log(`[build] Asam Ceram Cloudflare Pages build check OK.`);
console.log(`[build] Static assets verified. Media images in public/media: ${mediaCount}`);
console.log(`[build] Storage mode: D1 ONLY (zero R2). Output dir: public/`);

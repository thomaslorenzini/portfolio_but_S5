// Génère public/cv.pdf à partir de la page /cv (le site doit tourner : npm run dev ou npm run preview).
// Usage : npm run cv [-- http://localhost:4321/cv]
// Navigateur : variable CHROME_PATH, sinon Chrome, Brave ou Edge installés à l'emplacement standard (macOS).
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const url = process.argv[2] ?? 'http://localhost:4321/cv';
const candidates = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
].filter(Boolean);
const browser = candidates.find((p) => existsSync(p));
if (!browser) {
  console.error('Aucun navigateur Chromium trouvé : définissez CHROME_PATH.');
  process.exit(1);
}
const out = resolve('public/cv.pdf');
execFileSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  '--virtual-time-budget=4000',
  `--print-to-pdf=${out}`,
  url,
], { stdio: 'inherit' });
console.log(`CV généré : ${out}`);

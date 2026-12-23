// Builds www/ for the iPhone app from the website's index.html.
// The website (GitHub Pages) is untouched; only the app copy changes:
//  - the MP3 maker (lamejs) is bundled so saving files works with no signal
//  - the web font link is dropped (the iPhone's own rounded font is used)
//  - native.js adds the share sheet for saved audio files
// Usage: node scripts/prepare-web.mjs   (run after `npm install`)
import { mkdir, copyFile, rm, readFile, writeFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const root = process.cwd(), dest = join(root, 'www'), nm = join(root, 'node_modules');
await rm(dest, { recursive: true, force: true });
await mkdir(join(dest, 'vendor'), { recursive: true });
for (const f of ['index.html', 'privacy.html', 'support.html']) await copyFile(join(root, f), join(dest, f));
await copyFile(join(root, 'app/native.js'), join(dest, 'native.js'));
await mkdir(join(dest, 'music'), { recursive: true });
// Audio ships as .bin: Capacitor answers .mp3 requests as media without an HTTP status, which fetch() treats as a failure.
await copyFile(join(root, 'music/the-ember-was-never-gone.mp3'), join(dest, 'music/the-ember-was-never-gone.bin'));
await mkdir(join(dest, 'sounds'), { recursive: true });
for (const f of await readdir(join(root, 'sounds'))) if (f.endsWith('.mp3')) await copyFile(join(root, 'sounds', f), join(dest, 'sounds', f.replace(/\.mp3$/, '.bin')));
await copyFile(join(nm, '@capacitor/core/dist/capacitor.js'), join(dest, 'capacitor.js'));
await copyFile(join(nm, 'lamejs/lame.min.js'), join(dest, 'vendor/lame.min.js'));

let html = await readFile(join(dest, 'index.html'), 'utf8');
const swap = (from, to) => {
  if (!html.includes(from)) throw new Error('prepare-web: expected text not found: ' + from.slice(0, 80));
  html = html.split(from).join(to);
};
swap('https://cdn.jsdelivr.net/npm/lamejs@1.2.1/lame.min.js', 'vendor/lame.min.js');
html = html.replace(/<link rel="preconnect"[^>]*>\s*/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, '');
swap('On iPhone, a web page usually stops sound when the screen locks or you switch apps. Keep TwinTone open for long sessions. The App Store version will keep playing with the screen locked.',
     'TwinTone keeps playing when you lock the screen or switch apps, and it plays even with the ring switch on silent. Sessions keep the screen on while they run.');
swap("<p class=\"err\">Saving may be blocked in this preview. It works when TwinTone is opened from its own website.</p>", '');
const appCss = (await readFile(join(root, 'app/app.css'), 'utf8')).replace(/\/\*.*?\*\//gs, '').replace(/\s*\n\s*/g, '');
// iPhone app: no double-tap or pinch zoom, like a native app.
html = html.replace('width=device-width,initial-scale=1,viewport-fit=cover', 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover');
if (!html.includes('user-scalable=no')) throw new Error('viewport not patched');
html = html.replace('<head>', `<head><script>document.documentElement.classList.add('native')</script><script src="capacitor.js"></script><script src="native.js"></script><style id="app-css">${appCss}</style>`);
{ const n = (html.match(/(['"])(sounds|music)\/[\w-]+\.mp3\1/g) || []).length;
  if (n < 8) throw new Error('prepare-web: expected the bundled audio paths, found ' + n);
  html = html.replace(/(['"])((?:sounds|music)\/[\w-]+)\.mp3\1/g, '$1$2.bin$1'); }
if (/fonts\.googleapis|cdn\.jsdelivr/.test(html)) throw new Error('prepare-web: an online-only link is still in index.html');
await writeFile(join(dest, 'index.html'), html);
console.log('www/ ready for the iPhone app (MP3 maker bundled, share sheet added)');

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
await mkdir(join(dest, 'scenes'), { recursive: true });           // video backgrounds: .mp4 ships as .bin for the same reason
for (const f of await readdir(join(root, 'scenes'))) if (/\.(mp4|jpg)$/.test(f)) await copyFile(join(root, 'scenes', f), join(dest, 'scenes', f.replace(/\.mp4$/, '.bin')));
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
// Live updates. STAMP identifies this web build, SHELL the app shell it was built for. The boot script runs first:
// if a newer, verified live copy is saved on the phone (see liveCheck in index.html), it replaces this page with it.
// A live copy that failed to start last time is marked bad and skipped, so the app falls back to this built-in one.
const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'));
const STAMP = Number(process.env.LIVE_STAMP) || Math.floor(Date.now() / 1000), SHELL = pkg.version;
const boot = `<script>(function(){var S=${JSON.stringify(SHELL)},B=${STAMP};window.__TT_SHELL=window.__TT_SHELL||S;window.__TT_STAMP=B;
try{var L=localStorage,j=JSON.parse(L.getItem('twintone.live')||'null');if(!j||!j.html||!(j.stamp>B))return;
var v=function(a){return String(a||'0').split('.').map(Number)},c=function(a,b){a=v(a);b=v(b);for(var i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return (a[i]||0)-(b[i]||0)}return 0};
if(c(j.minShell,window.__TT_SHELL)>0)return;var bad=L.getItem('twintone.liveBad')||'';if(bad.indexOf(','+j.stamp+',')>=0)return;
if(L.getItem('twintone.liveBoot')===String(j.stamp)&&L.getItem('twintone.liveOk')!==String(j.stamp)){L.setItem('twintone.liveBad',bad+','+j.stamp+',');return}
L.setItem('twintone.liveBoot',String(j.stamp));window.__liveStamp=j.stamp;window.__liveTakeover=1;
document.addEventListener('DOMContentLoaded',function(){setTimeout(function(){window.__liveTakeover=0;
// watchdog: if the live copy hasn't started in 6 s, mark it bad and reload the built-in copy right away
setTimeout(function(){try{if(L.getItem('twintone.liveOk')!==String(j.stamp)){L.setItem('twintone.liveBad',(L.getItem('twintone.liveBad')||'')+','+j.stamp+',');location.reload()}}catch(e){}},6000);
document.open();document.write(j.html);document.close()},0)})}catch(e){}})();</script>`;
html = html.replace('<head>', `<head>${boot}<!-- twintone-live-build ${STAMP} --><script>document.documentElement.classList.add('native')</script><script src="capacitor.js"></script><script src="native.js"></script><style id="app-css">${appCss}</style>`);
{ const n = (html.match(/(['"])(sounds|music)\/[\w-]+\.mp3\1/g) || []).length;
  if (n < 8) throw new Error('prepare-web: expected the bundled audio paths, found ' + n);
  html = html.replace(/(['"])((?:sounds|music)\/[\w-]+)\.mp3\1/g, '$1$2.bin$1');
  const v = (html.match(/(['"])scenes\/[\w-]+\.mp4\1/g) || []).length;
  if (v < 6) throw new Error('prepare-web: expected the video background paths, found ' + v);
  html = html.replace(/(['"])(scenes\/[\w-]+)\.mp4\1/g, '$1$2.bin$1'); }
{ const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]; const main = scripts.sort((x, y) => y[1].length - x[1].length)[0];
  html = html.replace(main[0], '<script>if (window.__liveTakeover) throw "TwinTone live copy takes over";' + main[1] + '</script>'); }
if (/fonts\.googleapis|cdn\.jsdelivr/.test(html)) throw new Error('prepare-web: an online-only link is still in index.html');
await writeFile(join(dest, 'index.html'), html);
console.log('www/ ready for the iPhone app (MP3 maker bundled, share sheet added)');

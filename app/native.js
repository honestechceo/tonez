// TwinTone: iPhone-only features. Loaded only in the app build (scripts/prepare-web.mjs);
// on the website Capacitor isn't present and this file does nothing.
//  - saved audio files open the iPhone share sheet (Save to Files, AirDrop, Messages…)
//    Files are written in pieces so an hour-long MP3 never has to pass through as one huge string.
(() => {
  const C = window.Capacitor;
  if (!C || typeof C.isNativePlatform !== 'function' || !C.isNativePlatform()) return;
  const fs = C.registerPlugin('Filesystem'), share = C.registerPlugin('Share');
  const PIECE = 3 * 512 * 1024; // a multiple of 3 bytes, so each piece is clean base64
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
  const safe = n => String(n || 'TwinTone').replace(/[^A-Za-z0-9._ -]+/g, '-').slice(0, 90) || 'TwinTone';
  window.TwinNative = {
    async saveFile(blob, name) {
      const path = safe(name);
      let uri = '';
      for (let at = 0; at < blob.size || at === 0; at += PIECE) {
        const data = await b64(blob.slice(at, at + PIECE));
        if (at === 0) uri = (await fs.writeFile({ path, data, directory: 'CACHE' })).uri;
        else await fs.appendFile({ path, data, directory: 'CACHE' });
        if (blob.size === 0) break;
      }
      await share.share({ title: path, files: [uri], dialogTitle: 'Save or share' });
    }
  };
})();

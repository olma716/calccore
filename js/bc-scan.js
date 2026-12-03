/* bc-scan.js — сканування штрихкодів камерою для «Країна за штрихкодом».
   Підвантажується з bc-calc.js лише після натискання «Сканувати».
   Де є вбудований BarcodeDetector (Chrome на Android, macOS), працює він; інакше — власний декодер EAN-13 / EAN-8 / UPC-A:
   рядки кадру → бінаризація → ширини смуг → порівняння з еталонними шаблонами (як у ZXing) → контрольна цифра.
   Відео нікуди не надсилається: кадри обробляються в браузері. */
(function (root) {
  "use strict";
  // ширини смуг цифр (пробіл-смуга-пробіл-смуга для лівої половини); G — дзеркальні, R — ті самі ширини з інверсією кольорів
  const LW = [[3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2], [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]];
  const GW = LW.map((p) => p.slice().reverse());
  const PAR = ["LLLLLL", "LLGLGG", "LLGGLG", "LLGGGL", "LGLLGG", "LGGLLG", "LGGGLL", "LGLGLG", "LGLGGL", "LGGLGL"];
  const MAX_AVG = 0.42, MAX_IND = 0.7;

  const checkOk = (s) => { let sum = 0; for (let i = s.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += Number(s[i]) * w; return (10 - (sum % 10)) % 10 === Number(s[s.length - 1]); };
  function vari(runs, off, pat) {
    let total = 0; for (let i = 0; i < 4; i++) total += runs[off + i];
    if (total < 7) return Infinity;
    const unit = total / 7, maxInd = MAX_IND * unit; let tv = 0;
    for (let i = 0; i < 4; i++) { const v = Math.abs(runs[off + i] - pat[i] * unit); if (v > maxInd) return Infinity; tv += v; }
    return tv / total;
  }
  function digit(runs, off, withG) {
    let best = Infinity, d = -1, g = false;
    for (let k = 0; k < 10; k++) { const v = vari(runs, off, LW[k]); if (v < best) { best = v; d = k; g = false; } }
    if (withG) for (let k = 0; k < 10; k++) { const v = vari(runs, off, GW[k]); if (v < best) { best = v; d = k; g = true; } }
    return best < MAX_AVG ? { d, g } : null;
  }
  const guardOk = (runs, off, n, u) => { for (let i = 0; i < n; i++) { const x = runs[off + i]; if (x < u * 0.35 || x > u * 2.2) return false; } return true; };
  const quiet = (runs, i, u) => i >= 0 && i < runs.length && runs[i] >= u * 2.5;

  function ean13(runs, s) {
    if (s + 59 > runs.length) return null;
    let total = 0; for (let i = 0; i < 59; i++) total += runs[s + i];
    const u = total / 95;
    if (!quiet(runs, s - 1, u) || !quiet(runs, s + 59, u)) return null;
    if (!guardOk(runs, s, 3, u) || !guardOk(runs, s + 27, 5, u) || !guardOk(runs, s + 56, 3, u)) return null;
    let code = "", par = "";
    for (let k = 0; k < 6; k++) { const r = digit(runs, s + 3 + 4 * k, true); if (!r) return null; code += r.d; par += r.g ? "G" : "L"; }
    for (let k = 0; k < 6; k++) { const r = digit(runs, s + 32 + 4 * k, false); if (!r) return null; code += r.d; }
    const f = PAR.indexOf(par); if (f < 0) return null;
    code = f + code;
    return checkOk(code) ? code : null;
  }
  function ean8(runs, s) {
    if (s + 43 > runs.length) return null;
    let total = 0; for (let i = 0; i < 43; i++) total += runs[s + i];
    const u = total / 67;
    if (!quiet(runs, s - 1, u) || !quiet(runs, s + 43, u)) return null;
    if (!guardOk(runs, s, 3, u) || !guardOk(runs, s + 19, 5, u) || !guardOk(runs, s + 40, 3, u)) return null;
    let code = "";
    for (let k = 0; k < 4; k++) { const r = digit(runs, s + 3 + 4 * k, false); if (!r) return null; code += r.d; }
    for (let k = 0; k < 4; k++) { const r = digit(runs, s + 24 + 4 * k, false); if (!r) return null; code += r.d; }
    return checkOk(code) ? code : null;
  }
  function fromRuns(runs, firstBlack) {
    for (let s = firstBlack ? 0 : 1; s < runs.length; s += 2) { const c = ean13(runs, s) || ean8(runs, s); if (c) return c; }
    return null;
  }
  function toRuns(bin) {
    const runs = []; let cur = bin[0], n = 0;
    for (let i = 0; i < bin.length; i++) { if (bin[i] === cur) n++; else { runs.push(n); cur = bin[i]; n = 1; } }
    runs.push(n);
    return { runs, firstBlack: bin[0] === 1 };
  }
  // два способи бінаризації: поріг посередині між світлим і темним для всього рядка та поріг за місцевим середнім
  function binarize(lum, local) {
    const n = lum.length, hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) hist[lum[i]]++;
    let acc = 0, lo = 0, hi = 255; const p = n * 0.04;
    for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= p) { lo = v; break; } }
    acc = 0; for (let v = 255; v >= 0; v--) { acc += hist[v]; if (acc >= p) { hi = v; break; } }
    if (hi - lo < 24) return null;
    const out = new Uint8Array(n);
    if (!local) { const t = (lo + hi) / 2; for (let i = 0; i < n; i++) out[i] = lum[i] < t ? 1 : 0; return out; }
    const w = Math.max(8, Math.round(n / 28)), pre = new Float64Array(n + 1), d = (hi - lo) * 0.04;
    for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + lum[i];
    for (let i = 0; i < n; i++) { const a = Math.max(0, i - w), b = Math.min(n, i + w + 1), m = (pre[b] - pre[a]) / (b - a); out[i] = lum[i] < m - d ? 1 : 0; }
    return out;
  }
  const smooth = (a) => { const n = a.length, o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = (a[Math.max(0, i - 1)] + 2 * a[i] + a[Math.min(n - 1, i + 1)] + 2) >> 2; return o; };
  // підвищення різкості (нерізка маска): тонкі смуги в розмитому кадрі знову стають темнішими за поріг
  const sharpen = (a, r) => { const n = a.length, o = new Uint8Array(n), pre = new Float64Array(n + 1); for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + a[i]; for (let i = 0; i < n; i++) { const x = Math.max(0, i - r), y = Math.min(n, i + r + 1), m = (pre[y] - pre[x]) / (y - x), v = a[i] * 2 - m; o[i] = v < 0 ? 0 : v > 255 ? 255 : v; } return o; };
  function decodeLine(lum) {
    const sm = smooth(lum), sh = sharpen(sm, 2), sh2 = sharpen(sm, 4);
    for (const [src, local] of [[lum, false], [lum, true], [sm, false], [sm, true], [sh, true], [sh2, true], [sh, false]]) {
      const bin = binarize(src, local); if (!bin) return null;
      const { runs, firstBlack } = toRuns(bin);
      const c = fromRuns(runs, firstBlack); if (c) return c;
      const rev = runs.slice().reverse(), lastBlack = runs.length % 2 === 1 ? firstBlack : !firstBlack;
      const c2 = fromRuns(rev, lastBlack); if (c2) return c2;
    }
    return null;
  }
  // UPC-E (8 цифр) → UPC-A (12 цифр)
  function upcE2A(e) {
    if (!/^[01]\d{7}$/.test(e)) return null;
    const ns = e[0], d = e.slice(1, 7), c = e[7], l = d[5]; let m;
    if (l <= "2") m = d[0] + d[1] + l + "0000" + d[2] + d[3] + d[4];
    else if (l === "3") m = d[0] + d[1] + d[2] + "00000" + d[3] + d[4];
    else if (l === "4") m = d[0] + d[1] + d[2] + d[3] + "00000" + d[4];
    else m = d[0] + d[1] + d[2] + d[3] + d[4] + "0000" + l;
    const a = ns + m + c; return checkOk(a) ? a : null;
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = { decodeLine, upcE2A, checkOk }; return; }

  // ===== камера =====
  let st = null;
  const T = (L, a, b) => (L ? L(a, b) : a);
  function close() {
    if (!st) return;
    const s = st; st = null;
    s.stop = true; if (s.timer) clearTimeout(s.timer);
    if (s.stream) s.stream.getTracks().forEach((t) => t.stop());
    s.box.innerHTML = ""; if (s.opt.onState) s.opt.onState(false);
  }
  async function open(box, opt) {
    close();
    const L = opt.L;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { opt.onError(T(L, "Камера недоступна в цьому браузері. Введіть цифри під штрихкодом вручну.", "The camera is not available in this browser. Type the digits under the barcode instead.")); return; }
    const s = { box, opt, stop: false, timer: 0, stream: null, last: "", hits: 0 }; st = s;
    box.innerHTML = '<div class="bc__camIn"><video class="bc__video" playsinline muted autoplay></video><div class="bc__frame" aria-hidden="true"><i></i></div></div>';
    if (opt.onState) opt.onState(true);
    const video = box.querySelector("video");
    try {
      s.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } } });
    } catch (e) {
      const n = e && e.name;
      close();
      opt.onError(n === "NotAllowedError" || n === "SecurityError" ? T(L, "Доступ до камери заборонено. Дозвольте його в налаштуваннях браузера для цього сайту й натисніть «Сканувати» ще раз.", "Camera access was blocked. Allow it in the browser settings for this site and press Scan again.")
        : n === "NotFoundError" || n === "OverconstrainedError" ? T(L, "Камеру не знайдено. Введіть цифри під штрихкодом вручну.", "No camera was found. Type the digits under the barcode instead.")
        : n === "NotReadableError" ? T(L, "Камера зайнята іншою програмою. Закрийте її й спробуйте ще раз.", "The camera is busy in another app. Close it and try again.")
        : T(L, "Не вдалося ввімкнути камеру. Введіть цифри під штрихкодом вручну.", "Could not start the camera. Type the digits under the barcode instead."));
      return;
    }
    if (s.stop) { s.stream.getTracks().forEach((t) => t.stop()); return; }
    video.srcObject = s.stream;
    try { await video.play(); } catch (e) { /* autoplay muted зазвичай дозволено */ }
    let det = null;
    if ("BarcodeDetector" in window) {
      try { const f = await window.BarcodeDetector.getSupportedFormats(); const want = ["ean_13", "ean_8", "upc_a", "upc_e"].filter((x) => f.includes(x)); if (want.includes("ean_13")) det = new window.BarcodeDetector({ formats: want }); } catch (e) { det = null; }
    }
    const cv = document.createElement("canvas"), ctx = cv.getContext("2d", { willReadFrequently: true });
    const found = (code) => { if (s.stop) return; close(); opt.onCode(code); };
    const lumOf = (d, n, stride, rows) => { const out = new Uint8Array(n); for (let i = 0; i < n; i++) { let v = 0; for (let r = 0; r < rows; r++) { const o = (r * stride + i) * 4; v += d[o] * 0.299 + d[o + 1] * 0.587 + d[o + 2] * 0.114; } out[i] = v / rows; } return out; };
    const own = () => {
      const vw = video.videoWidth, vh = video.videoHeight; if (!vw || !vh) return null;
      const k = Math.min(1, 1920 / Math.max(vw, vh)), w = Math.round(vw * k), h = Math.round(vh * k);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      ctx.drawImage(video, 0, 0, w, h);
      const seen = {};
      const note = (c) => { if (c) seen[c] = (seen[c] || 0) + 1; };
      for (let j = 0; j < 13; j++) { const y = Math.round(h * (0.2 + 0.6 * j / 12)); const im = ctx.getImageData(0, Math.max(0, y - 1), w, 3); note(decodeLine(lumOf(im.data, w, w, 3))); }
      for (let j = 0; j < 9; j++) { const x = Math.round(w * (0.3 + 0.4 * j / 8)); const im = ctx.getImageData(Math.max(0, x - 1), 0, 3, h); const col = new Uint8Array(h); for (let i = 0; i < h; i++) { let v = 0; for (let r = 0; r < 3; r++) { const o = (i * 3 + r) * 4; v += im.data[o] * 0.299 + im.data[o + 1] * 0.587 + im.data[o + 2] * 0.114; } col[i] = v / 3; } note(decodeLine(col)); }
      let best = null, bn = 0; Object.keys(seen).forEach((c) => { if (seen[c] > bn) { best = c; bn = seen[c]; } });
      return best ? { code: best, n: bn } : null;
    };
    const tick = async () => {
      if (s.stop) return;
      try {
        if (det) {
          const res = await det.detect(video);
          for (const r of res || []) { let v = String(r.rawValue || "").replace(/\D/g, ""); if (r.format === "upc_e") v = upcE2A(v) || ""; if (/^(\d{8}|\d{12}|\d{13})$/.test(v) && checkOk(v)) { found(v); return; } }
        } else {
          const r = own();
          if (r) { if (r.n >= 2 || r.code === s.last) { found(r.code); return; } s.last = r.code; } else s.last = "";
        }
      } catch (e) { /* кадр ще не готовий */ }
      if (!s.stop) s.timer = setTimeout(tick, det ? 150 : 90);
    };
    tick();
  }
  root.BcScan = { open, close, decodeLine };
})(typeof window !== "undefined" ? window : this);

/**
 * _color.mjs — CSS 色彩解析（共用）
 *
 * 為什麼要抽出來（2026-09-09）：
 *   extract.mjs 與 verify.mjs 各有一份獨立的色彩解析實作。
 *   extract 那份支援 rgb/hex/lab/oklab/lch/oklch/color()，
 *   verify 那份只支援 rgb 與 hex —— 於是同一個站在兩支工具裡
 *   會得到不同結果：extract 抓得到 piccalilli 的黃，
 *   verify 卻回報「頁面底色 grade: n/a」。
 *
 *   🔴 這是 G-33 的形狀：同一件事有兩個入口，改了一個忘了另一個。
 *   色彩語法只會越來越多（CSS Color 4/5），必須單一入口。
 *
 * ⚠ 修改本檔的轉換矩陣時，要拿 Chrome 的 canvas 取值做基準比對，
 *   不可憑推導（display-p3 那組已用 6 個實際樣本驗過，誤差 0）。
 */

function parseColor(str) {
  if (!str) return null;
  const s = str.trim();

  let m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,/\s]+([\d.%]+))?\s*\)$/i);
  if (m) {
    let a = 1;
    if (m[4] != null) a = m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return { r: +m[1], g: +m[2], b: +m[3], a };
  }

  m = s.match(/^#([0-9a-f]{3,8})$/i);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    if (h.length === 6 || h.length === 8) {
      return {
        r: parseInt(h.slice(0, 2), 16),
        g: parseInt(h.slice(2, 4), 16),
        b: parseInt(h.slice(4, 6), 16),
        a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
      };
    }
  }

  // CSS Color 4: lab() / oklab() / lch() / oklch()
  m = s.match(/^(ok)?lab\(\s*([\d.-]+)%?\s+([\d.-]+)\s+([\d.-]+)/i);
  if (m) return m[1] ? oklabToRgb(+m[2], +m[3], +m[4]) : labToRgb(+m[2], +m[3], +m[4]);

  m = s.match(/^(ok)?lch\(\s*([\d.-]+)%?\s+([\d.-]+)\s+([\d.-]+)/i);
  if (m) {
    const L = +m[2], C = +m[3], H = +m[4] * Math.PI / 180;
    const a = C * Math.cos(H), b = C * Math.sin(H);
    return m[1] ? oklabToRgb(L, a, b) : labToRgb(L, a, b);
  }

  // CSS Color 4: color(<colorspace> r g b [/ a])
  //
  // 🔴 2026-09-09 補上。缺這段的後果不是報錯，是**靜默回 null**：
  //    piccalilli 全站用 color(display-p3 …)，於是 extract 回報
  //    「主題 unknown／底色 null／文字 null／色票 2 個／純中性色設計」
  //    —— 而該站其實是黃(#FDD000)黑撞色。這個方向是「把有的報成沒有」，
  //    不會產生任何矛盾，verify 只顯示 n/a（無法驗證），**看起來像通過**。
  //
  //    ⚠ 這裡用純 JS 轉換而非 canvas，因為 extract 不開瀏覽器。
  //      已對 6 個實際樣本與 Chrome 的 canvas 取值逐一比對，
  //      誤差 0（含 KNOWN-ISSUES 記載的黃 #FDD000 → [253,208,0]）。
  //      日後改動這段矩陣，要重跑 /tmp/p3-test.mjs 那種比對，不可憑推導。
  m = s.match(/^color\(\s*([\w-]+)\s+([\d.-]+)\s+([\d.-]+)\s+([\d.-]+)(?:\s*\/\s*([\d.%]+))?\s*\)$/i);
  if (m) {
    const space = m[1].toLowerCase();
    const [r, g, b] = [+m[2], +m[3], +m[4]];
    let a = 1;
    if (m[5] != null) a = m[5].endsWith('%') ? parseFloat(m[5]) / 100 : parseFloat(m[5]);

    if (space === 'srgb') {
      return { r: clamp255(r * 255), g: clamp255(g * 255), b: clamp255(b * 255), a };
    }
    if (space === 'srgb-linear') {
      return { r: clamp255(gamma(r) * 255), g: clamp255(gamma(g) * 255), b: clamp255(gamma(b) * 255), a };
    }
    if (space === 'display-p3') {
      const c = p3ToRgb(r, g, b);
      return { ...c, a };
    }
    // 其他色域（rec2020、a98-rgb、prophoto-rgb…）尚未實作。
    // ⚠ 回 null 而不是「當成 sRGB 硬算」—— 後者會給出看似合理的錯誤顏色，
    //   而 null 至少會讓下游的「抓不到色票」警告浮現出來。
    return null;
  }

  const named = {
    white: [255,255,255], black: [0,0,0], red: [255,0,0], transparent: null,
    blue: [0,0,255], green: [0,128,0], gray: [128,128,128], grey: [128,128,128]
  };
  if (s.toLowerCase() in named) {
    const v = named[s.toLowerCase()];
    return v ? { r: v[0], g: v[1], b: v[2], a: 1 } : null;
  }
  return null;
}

const clamp255 = v => Math.max(0, Math.min(255, Math.round(v)));
const gamma = c => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1/2.4) - 0.055;
const ungamma = c => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

/* display-p3 → sRGB
   兩個色域的傳遞函數相同（都是 sRGB gamma），差別在原色座標。
   路徑：P3 去 gamma → P3 線性 → XYZ(D65) → sRGB 線性 → 上 gamma。

   ⚠ 色域外的顏色會被 clamp255 夾住 —— 那是正確行為（sRGB 螢幕本來
     就顯示不出來），但代表「P3 純紅」與「sRGB 純紅」都會變成 #FF0000。
     這對本專案沒有影響：我們比對的是 bundle 能不能重現原站的觀感，
     而 bundle 本身也是輸出 sRGB。 */
function p3ToRgb(r, g, b) {
  const R = ungamma(r), G = ungamma(g), B = ungamma(b);
  const X = 0.4865709 * R + 0.2656677 * G + 0.1982173 * B;
  const Y = 0.2289746 * R + 0.6917385 * G + 0.0792869 * B;
  const Z = 0.0000000 * R + 0.0451134 * G + 1.0439444 * B;
  const lr =  3.2404542 * X - 1.5371385 * Y - 0.4985314 * Z;
  const lg = -0.9692660 * X + 1.8760108 * Y + 0.0415560 * Z;
  const lb =  0.0556434 * X - 0.2040259 * Y + 1.0572252 * Z;
  return { r: clamp255(gamma(lr) * 255), g: clamp255(gamma(lg) * 255), b: clamp255(gamma(lb) * 255), a: 1 };
}

function labToRgb(L, a, bb) {
  const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - bb / 200;
  const f = t => t > 6/29 ? t*t*t : 3*(6/29)**2*(t - 4/29);
  const X = 0.95047 * f(fx), Y = 1.0 * f(fy), Z = 1.08883 * f(fz);
  let r =  3.2406*X - 1.5372*Y - 0.4986*Z;
  let g = -0.9689*X + 1.8758*Y + 0.0415*Z;
  let b =  0.0557*X - 0.2040*Y + 1.0570*Z;
  return { r: clamp255(gamma(r)*255), g: clamp255(gamma(g)*255), b: clamp255(gamma(b)*255), a: 1 };
}

function oklabToRgb(L, a, b) {
  if (L > 1.5) L = L / 100;
  const l_ = L + 0.3963377774*a + 0.2158037573*b;
  const m_ = L - 0.1055613458*a - 0.0638541728*b;
  const s_ = L - 0.0894841775*a - 1.2914855480*b;
  const l = l_**3, m = m_**3, s = s_**3;
  let r =  4.0767416621*l - 3.3077115913*m + 0.2309699292*s;
  let g = -1.2684380046*l + 2.6097574011*m - 0.3413193965*s;
  let bl = -0.0041960863*l - 0.7034186147*m + 1.7076147010*s;
  return { r: clamp255(gamma(r)*255), g: clamp255(gamma(g)*255), b: clamp255(gamma(bl)*255), a: 1 };
}

/* 只回傳 {r,g,b} 三元組（部分呼叫端不需要 alpha） */
export function parseColorRgb(str) {
  const c = parseColor(str);
  return c ? { r: c.r, g: c.g, b: c.b } : null;
}

export { parseColor, clamp255, gamma, ungamma, p3ToRgb, labToRgb, oklabToRgb };

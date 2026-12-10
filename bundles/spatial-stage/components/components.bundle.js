/**
 * Spatial Stage Design System — Components Bundle
 *
 * 深度被當成一套座標系而非一層陰影的設計語言。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.SpatialStage
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = SpatialStage.Tile({
 *     title: '每日一題',
 *     badge: '進行中',
 *     body: '用最少的字元還原目標畫面'
 *   });
 *
 * ============================================================
 * 🔴 設計約定一：JS 不算任何角度、不算任何距離。
 *
 *   這份系統的全部識別度就在「深度是 CSS 的座標系」——
 *   父層宣告 perspective，子層 preserve-3d 繼承它。
 *   JS 只要開始算 rotateY 的度數或監聽滑鼠位置去插值，
 *   這份 bundle 就變成又一個傾斜特效函式庫（那正是原站用的
 *   第三方 Atropos 在做的事，而本 bundle 刻意不收它）。
 *
 *   → 元件只負責掛上正確的 class，姿態交給 CSS。
 *
 * 🔴 設計約定二：視域一定由祖先提供。
 *
 *   perspective 不是寫在會轉的元素上，是寫在它的容器上 ——
 *   寫在自己身上的話，每個元素都是獨立的視域，
 *   排成一列時透視不會收斂到同一個消失點，立體感會散掉。
 *   Stage() 存在的理由就是保證那個容器一定有。
 *
 * 🔴 設計約定三：不產出顏色／字級／陰影的行內樣式。
 *
 *   所有視覺值都在 tokens/。元件只吐結構與 class，
 *   否則主題就沒辦法從 token 一次改掉。
 *
 * 🔴 設計約定四：傾角只能從尺標挑，不能填任意數字。
 *
 *   tilt 參數只接受 xs/sm/md/lg/xl/2xl/45/90，
 *   對應 --ss-tilt-* 那組具名尺標。給一個不在尺標上的值會落回預設，
 *   因為「這個東西斜多少」是設計決策，不是呼叫端的自由欄位。
 */
(function (global) {
  'use strict';

  /* ---------- 工具 ---------- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ⚠ 元件可能收到物件、字串或陣列（check-bundles 三種都會試）。
     統一在這裡收斂成「可以塞進 HTML 的字串」，
     否則會吐出 [object Object]。 */
  function html(v) {
    if (v == null) return '';
    if (Array.isArray(v)) return v.map(html).join('');
    if (typeof v === 'object') return '';
    return String(v);
  }

  function opts(v) {
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
    return {};
  }

  function cls(list) {
    return list.filter(Boolean).join(' ');
  }

  /* 🔴 傾角尺標：只認具名檔位（設計約定四） */
  var TILTS = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '45', '90'];
  function tiltClass(t, prefix) {
    return TILTS.indexOf(String(t)) >= 0 ? prefix + '--tilt-' + t : '';
  }

  /* 🔴 視距尺標：只認具名檔位 */
  var DEPTHS = ['near', 'card', 'scene', 'mid', 'tile', 'far'];
  function depthClass(d) {
    return DEPTHS.indexOf(String(d)) >= 0 ? 'ss-stage3d--' + d : '';
  }

  /* ============================================================
     深度層 —— 本 bundle 的識別
     ============================================================ */

  /* Stage：宣告一個視域。所有會轉的東西都該活在它裡面。 */
  function Stage(o) {
    var c = opts(o);
    var body = html(c.children != null ? c.children : o);
    return '<div class="' + cls(['ss-stage3d', depthClass(c.depth),
      c.origin === 'left' ? 'ss-stage3d--left' : '',
      c.origin === 'above' ? 'ss-stage3d--above' : '']) + '">' + body + '</div>';
  }

  /* Tile：靜止正面，hover 繞 Y 軸轉進畫面深處 */
  function Tile(o) {
    var c = opts(o);
    var title = esc(c.title || (typeof o === 'string' ? o : '') || 'Tile');
    var badge = c.badge ? Pill({ text: c.badge, accent: c.accent }) : '';
    var body = c.body ? '<p class="ss-tile__body">' + esc(c.body) + '</p>' : '';
    return '<button type="button" class="' +
      cls(['ss-tile', tiltClass(c.tilt, 'ss-tile')]) + '">' +
      badge + '<h2 class="ss-tile__title">' + title + '</h2>' + body +
      '</button>';
  }

  /* Portrait：方向相反 —— 靜止是斜的，hover 才轉正 */
  function Portrait(o) {
    var c = opts(o);
    var label = esc(c.label || (typeof o === 'string' ? o : '') || 'Portrait');
    var value = c.value != null ? '<p class="ss-mono">' + esc(c.value) + '</p>' : '';
    return '<div class="ss-portrait ss-card">' +
      '<p class="ss-label">' + label + '</p>' + value + '</div>';
  }

  /* Podium：三個台座站在同一個地面上 */
  function Podium(v) {
    var list = Array.isArray(v) ? v : (opts(v).places || []);
    if (!list.length) list = [{ place: '1st' }, { place: '2nd' }, { place: '3rd' }];
    var order = ['2nd', '1st', '3rd'];
    var blocks = list.map(function (item, i) {
      var c = opts(item);
      var place = esc(c.place || order[i] || String(i + 1));
      var rank = place === '1st' ? '1st' : place === '2nd' ? '2nd' : '3rd';
      var score = c.score != null
        ? '<p class="ss-mono">' + esc(c.score) + '</p>' : '';
      return '<div class="ss-podium__block ss-podium__block--' + rank + '">' +
        '<p class="ss-label">' + place + '</p>' + score + '</div>';
    }).join('');
    return '<div class="ss-podium">' + blocks + '</div>';
  }

  /* Flip：rotateX(90deg) 真的翻面，不是換圖 */
  function Flip(o) {
    var c = opts(o);
    var front = esc(c.front != null ? c.front
      : (typeof o === 'string' || typeof o === 'number' ? o : '0'));
    var back = esc(c.back != null ? c.back : front);
    return '<span class="ss-flip"' + (c.flipping ? ' data-flipping="true"' : '') + '>' +
      '<span class="ss-flip__face ss-flip__face--front">' + front + '</span>' +
      '<span class="ss-flip__face ss-flip__face--back">' + back + '</span>' +
      '</span>';
  }

  /* Counter：一排翻牌 */
  function Counter(v) {
    var digits = Array.isArray(v) ? v
      : String(opts(v).value != null ? opts(v).value
        : (typeof v === 'string' || typeof v === 'number' ? v : '000')).split('');
    return '<div class="ss-counter">' + digits.map(function (d) {
      return Flip({ front: d });
    }).join('') + '</div>';
  }

  /* BoxModel：三層往 Z 軸分開站 */
  function BoxModel(o) {
    var c = opts(o);
    var label = esc(c.label || 'content');
    return '<div class="ss-boxmodel"><div class="ss-boxmodel__box">' +
      '<div class="ss-boxmodel__layer ss-boxmodel__layer--border">' +
      '<div class="ss-boxmodel__layer ss-boxmodel__layer--padding">' +
      '<div class="ss-boxmodel__layer ss-boxmodel__layer--content">' + label + '</div>' +
      '</div></div></div></div>';
  }

  /* ============================================================
     一般元件
     ============================================================ */

  function Button(o) {
    var c = opts(o);
    var text = esc(c.text || (typeof o === 'string' ? o : '') || 'Button');
    var variant = c.variant === 'primary' ? 'ss-btn--primary'
      : c.variant === 'action' ? 'ss-btn--action' : 'ss-btn--neutral';
    return '<button type="button" class="' +
      cls(['ss-btn', variant, c.size === 'lg' ? 'ss-btn--lg' : '']) + '">' +
      text + '</button>';
  }

  function IconButton(o) {
    var c = opts(o);
    var icon = esc(c.icon || (typeof o === 'string' ? o : '') || '✦');
    var label = esc(c.label || 'icon button');
    return '<button type="button" class="ss-btn ss-btn--neutral" aria-label="' +
      label + '">' + icon + '</button>';
  }

  function Card(o) {
    var c = opts(o);
    var body = html(c.children != null ? c.children : o);
    var variant = c.variant === 'glass' ? 'ss-card--glass'
      : c.variant === 'outline' ? 'ss-card--outline'
        : c.variant === 'inset' ? 'ss-card--inset' : '';
    var title = c.title ? '<p class="ss-label">' + esc(c.title) + '</p>' : '';
    return '<div class="' + cls(['ss-card', variant]) + '">' + title + body + '</div>';
  }

  function Panel(o) {
    var c = opts(o);
    var body = html(c.children != null ? c.children : o);
    return '<div class="ss-card ss-card--inset">' + body + '</div>';
  }

  function Figure(o) {
    var c = opts(o);
    var body = html(c.children != null ? c.children : o);
    var cap = c.caption ? '<p class="ss-label">' + esc(c.caption) + '</p>' : '';
    return '<figure class="ss-card ss-card--glass">' + body + cap + '</figure>';
  }

  function Input(o) {
    var c = opts(o);
    var ph = esc(c.placeholder || (typeof o === 'string' ? o : '') || '');
    return '<input class="ss-input" type="' + esc(c.type || 'text') +
      '" placeholder="' + ph + '">';
  }

  function Field(o) {
    var c = opts(o);
    var label = esc(c.label || (typeof o === 'string' ? o : '') || 'Field');
    return '<label class="ss-field"><span class="ss-label">' + label + '</span>' +
      Input(c) + '</label>';
  }

  function Pill(o) {
    var c = opts(o);
    var text = esc(c.text || (typeof o === 'string' ? o : '') || 'tag');
    return '<span class="' + cls(['ss-pill', c.accent ? 'ss-pill--accent' : '']) +
      '">' + text + '</span>';
  }

  function Tag(o) { return Pill(o); }

  function Label(o) {
    var c = opts(o);
    var text = esc(c.text || (typeof o === 'string' ? o : '') || 'label');
    return '<p class="ss-label">' + text + '</p>';
  }

  function Link(o) {
    var c = opts(o);
    var text = esc(c.text || (typeof o === 'string' ? o : '') || 'link');
    return '<a class="ss-link" href="' + esc(c.href || '#') + '">' + text + '</a>';
  }

  /* ============================================================
     版面
     ============================================================ */

  function Row(v) {
    return '<div class="ss-row">' + html(Array.isArray(v) ? v : opts(v).children) + '</div>';
  }

  function Stack(v) {
    return '<div class="ss-stack">' + html(Array.isArray(v) ? v : opts(v).children) + '</div>';
  }

  function Grid(v) {
    return '<div class="ss-grid">' + html(Array.isArray(v) ? v : opts(v).children) + '</div>';
  }

  function Section(o) {
    var c = opts(o);
    var body = html(c.children != null ? c.children : o);
    var head = c.title ? '<h2>' + esc(c.title) + '</h2>' : '';
    return '<section class="ss-section">' + head + body + '</section>';
  }

  function Container(v) {
    return '<div class="ss-container">' + html(Array.isArray(v) ? v : opts(v).children) + '</div>';
  }

  function Page(o) {
    var c = opts(o);
    var body = html(c.children != null ? c.children : o);
    var head = c.title ? '<h1>' + esc(c.title) + '</h1>' : '';
    return '<div class="ss-container ss-section">' + head + body + '</div>';
  }

  /* ---------- 匯出 ---------- */

  var API = {
    Stage: Stage,
    Tile: Tile,
    Portrait: Portrait,
    Podium: Podium,
    Flip: Flip,
    Counter: Counter,
    BoxModel: BoxModel,

    Button: Button,
    IconButton: IconButton,
    Card: Card,
    Panel: Panel,
    Figure: Figure,
    Input: Input,
    Field: Field,
    Pill: Pill,
    Tag: Tag,
    Label: Label,
    Link: Link,

    Row: Row,
    Stack: Stack,
    Grid: Grid,
    Section: Section,
    Container: Container,
    Page: Page,

    /* 尺標對外公開，讓呼叫端知道有哪些合法檔位（設計約定四） */
    tilts: TILTS.slice(),
    depths: DEPTHS.slice(),

    components: [
      'Stage', 'Tile', 'Portrait', 'Podium', 'Flip', 'Counter', 'BoxModel',
      'Button', 'IconButton', 'Card', 'Panel', 'Figure', 'Input', 'Field',
      'Pill', 'Tag', 'Label', 'Link',
      'Row', 'Stack', 'Grid', 'Section', 'Container', 'Page'
    ]
  };

  global.SpatialStage = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);

// ─────────────────────────────────────────────────────────────
// Trummer's Staff Reference — shared page chrome
//
// Loaded by every section page (sparkling, whites, reds, whisky, cocktails,
// beer, afters, dinner, dessert) and by the home page.
//
// Only code that is genuinely identical across all nine belongs here. Anything
// a page does differently (render, buildFilters, toggleCard) stays inline in
// that page. If you find yourself adding an `if (page === 'reds')` branch to
// this file, that function does not belong in this file.
//
// Load order: this tag must come BEFORE each page's inline <script>.
// Cache busting: bump the ?v= number on the script tags after editing.
// ─────────────────────────────────────────────────────────────

// ── HTML ESCAPING ────────────────────────────────────────────
// Every value from the JSON files that is written into a page as HTML goes
// through esc(), so a stray <, & or quote in the data shows as text instead of
// breaking the card it sits in. Use it inside innerHTML templates only. Text
// set with textContent, and values used for lookups or search, stay raw.
function esc(v) {
  return String(v).replace(/[&<>"']/g, ch => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
  ));
}

// ── SCROLL POSITIONING ───────────────────────────────────────
let _scrollSettleAbort = null;

function scrollToEl(el) {
  if (!el) return;
  if (_scrollSettleAbort) _scrollSettleAbort();   // cancel any run still in flight

  const controls = document.querySelector('.controls');
  const GAP = 48;
  const barH = () => (controls ? controls.offsetHeight : 0);
  const INPUT = ['wheel', 'touchstart', 'pointerdown', 'mousedown', 'keydown'];

  let cancelled = false, timer = null, intended = null;

  const stop = () => {
    cancelled = true;
    if (timer) { clearTimeout(timer); timer = null; }
    INPUT.forEach(ev => window.removeEventListener(ev, stop));
    if (_scrollSettleAbort === stop) _scrollSettleAbort = null;
  };
  INPUT.forEach(ev => window.addEventListener(ev, stop, { passive: true }));
  _scrollSettleAbort = stop;

  const place = () => {
    intended = el.getBoundingClientRect().top + window.scrollY - (barH() + GAP);
    window.scrollTo({ top: intended, behavior: 'smooth' });
  };

  // Wait until scrolling has actually stopped before touching anything. Polling
  // for a stable position works whether the scroll came from us, a wheel, a
  // dragged scrollbar or a finger, which matters because a dragged scrollbar
  // fires no pointer events on the page at all.
  const whenIdle = (cb, checks, last) => {
    if (cancelled) return;
    const y = window.scrollY;
    if (y === last) { checks++; } else { checks = 0; }
    if (checks >= 2) return cb();
    timer = setTimeout(() => whenIdle(cb, checks, y), 60);
  };

  // One correction, only if the page is still roughly where we put it. If the
  // guest has scrolled somewhere else, leave them alone.
  const correctOnce = () => {
    if (cancelled) return stop();
    if (intended !== null && Math.abs(window.scrollY - intended) > 200) return stop();
    const off = (el.getBoundingClientRect().top - barH()) - GAP;
    if (Math.abs(off) > 4) window.scrollBy({ top: off, behavior: 'auto' });
    stop();
  };

  const run = () => {
    if (cancelled) return;
    place();
    timer = setTimeout(() => whenIdle(correctOnce, 0, null), 200);
  };

  if (document.fonts && document.fonts.status !== 'loaded' && document.fonts.ready) {
    document.fonts.ready.then(run).catch(run);
  } else { run(); }
}

// Section and card anchors need a scroll margin matching the live height of
// the sticky controls bar, which changes as filters open and close.
function applyScrollMargins() {
  const h = document.querySelector('.controls')?.offsetHeight;
  if (h) {
    const px = (h + 24) + 'px';
    document.querySelectorAll('[id^="sec-"], [id^="card-"]').forEach(el => {
      el.style.scrollMarginTop = px;
    });
  }
}

// ── FILTER PANEL ─────────────────────────────────────────────
// The search box and the category chips are always on screen. Everything else
// in the controls bar (style filters, price, allergens) sits in
// .controls-collapsible, which starts folded so the first card is visible when
// a page opens. The Filters button opens and closes it. Once open, it folds
// itself again when the guest scrolls more than a short distance away, so it
// never rides down the page covering the list.

(function() {
  const CLOSE_AFTER = 120;   // px of scrolling, in either direction
  let openedAt = 0;
  let ticking = false;

  function setOpen(controls, open) {
    controls.classList.toggle('collapsed', !open);
    const btn = controls.querySelector('.filters-toggle');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function update() {
    ticking = false;
    const controls = document.querySelector('.controls');
    if (!controls || controls.classList.contains('collapsed')) return;
    if (Math.abs(window.scrollY - openedAt) > CLOSE_AFTER) setOpen(controls, false);
  }

  function schedule() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(update);
  }

  window.addEventListener('scroll', schedule, { passive: true });

  // Pages call this at the end of render(). A filter change can shorten the
  // list and move the page, so the panel's anchor point is reset here.
  window.recheckControls = function() { openedAt = window.scrollY; };

  window.toggleFilters = function() {
    const controls = document.querySelector('.controls');
    if (!controls) return;
    openedAt = window.scrollY;
    setOpen(controls, controls.classList.contains('collapsed'));
  };
})();

// ── SMALL RENDER HELPERS ─────────────────────────────────────
// Lower-case and strip accents, so "bründlmayer" and "brundlmayer" both match.
function foldText(str) {
  return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').toLowerCase();
}

// ABV is stored as "13%" on some records and 13.5 on others.
function abvText(v) {
  if (v === null || v === undefined || v === '') return '';
  return typeof v === 'number' ? v + '%' : String(v);
}

// Wine IDs are bin numbers, except by-the-glass records (BTG-001), which have
// no bin, and a few lettered ones that are shown as they are.
function binText(id) {
  const s = String(id);
  if (/^\d/.test(s)) return 'Bin ' + s;
  return s.startsWith('BTG') ? '' : s;
}

// The style line on an open card: the record's icon keys shown as words.
// `labels` is the page's ICON_LABELS map. `lead` is an optional first item,
// such as the ABV.
function styleLine(icons, labels, lead) {
  const words = [lead].concat((icons || []).map(i => labels[i])).filter(Boolean);
  return words.length ? `<div class="style-line">${esc(words.join(' · '))}</div>` : '';
}

// ── TONIGHT'S ROTISSERIE ─────────────────────────────────────
// Which dish comes off the rotisserie on which night, keyed on getDay()
// (0 is Sunday). Only the dish ID lives here. The name and description are
// read from food.json, so a menu change cannot leave this out of step.
const ROTISSERIE_DAYS = { 2: 'd18', 3: 'd19', 4: 'd20', 5: 'd21', 6: 'd21' };

function rotisserieTonight(dishes) {
  const id = ROTISSERIE_DAYS[new Date().getDay()];
  return id ? (dishes.find(d => d.id === id) || null) : null;
}

// ── ALLERGENS ────────────────────────────────────────────────
// Every dish in food.json and every course in tasting.json carries these ten
// keys. Allergens use safe / modifiable / check / contains. The two diet keys
// use yes / modifiable / check / no. Both map onto the same four tiers, and a
// status this code does not recognise is treated as "ask", never as safe.
const ALLERGY_KEYS = ['shellfish', 'dairy', 'nuts', 'peanuts', 'gluten', 'eggs', 'soy', 'sesame'];
const DIET_KEYS = ['vegetarian', 'vegan'];
const ALLERGY_NAMES = {
  shellfish: 'Shellfish', dairy: 'Dairy', nuts: 'Tree nuts', peanuts: 'Peanuts', gluten: 'Gluten',
  eggs: 'Eggs', soy: 'Soy', sesame: 'Sesame', vegetarian: 'Vegetarian', vegan: 'Vegan'
};
// Worst first, which is the order they are listed in on an open card.
const ALLERGY_TIERS = ['contains', 'ask', 'adapt', 'safe'];
const ALLERGY_TIER_LABELS = { contains: 'Contains', ask: 'Ask kitchen', adapt: 'Can adapt', safe: 'Safe' };
const DIET_TIER_LABELS = { contains: 'No', ask: 'Ask kitchen', adapt: 'Can adapt', safe: 'Yes' };

function allergyTier(status) {
  if (status === 'safe' || status === 'yes') return 'safe';
  if (status === 'modifiable') return 'adapt';
  if (status === 'contains' || status === 'no') return 'contains';
  return 'ask';
}

function allergyStatus(allergens, key) {
  return (allergens && allergens[key] && allergens[key].status) || 'check';
}

// The short badges on a closed card, for the keys the page asks for.
function allergyDots(allergens, keys) {
  return keys.map(key => {
    const tier = allergyTier(allergyStatus(allergens, key));
    return `<span class="a-dot ${tier}">${esc(ALLERGY_NAMES[key])} · ${ALLERGY_TIER_LABELS[tier]}</span>`;
  }).join('');
}

// The full list on an open card: one row per allergen, worst first, then the
// two diet rows. Rows that are safe and have nothing to add ("No peanuts.")
// are folded into a single line so the ones that matter stand out.
function allergenList(allergens) {
  const plain = note => !note || /^No [^.]*\.$/.test(note.trim());
  const rows = (keys, labels, diet) => {
    const items = keys.map(key => {
      const a = (allergens && allergens[key]) || {};
      return { name: ALLERGY_NAMES[key], tier: allergyTier(a.status || 'check'), note: a.note || '' };
    });
    let html = '';
    ALLERGY_TIERS.forEach(tier => {
      const group = items.filter(i => i.tier === tier);
      const quiet = tier === 'safe' || (diet && tier === 'contains');
      const merged = quiet ? group.filter(i => plain(i.note)) : [];
      group.filter(i => !merged.includes(i)).forEach(i => {
        html += `<div class="alg-row">
          <span class="alg-badge ${tier}${diet ? ' diet' : ''}">${labels[tier]}</span>
          <div><div class="alg-name">${esc(i.name)}</div>${i.note ? `<div class="alg-note">${esc(i.note)}</div>` : ''}</div>
        </div>`;
      });
      if (merged.length) {
        html += `<div class="alg-row">
          <span class="alg-badge ${tier}${diet ? ' diet' : ''}">${labels[tier]}</span>
          <div><div class="alg-name">${esc(merged.map(i => i.name).join(', '))}</div></div>
        </div>`;
      }
    });
    return html;
  };
  return `<div class="alg-list">${rows(ALLERGY_KEYS, ALLERGY_TIER_LABELS, false)}</div>
    <div class="alg-list diet">${rows(DIET_KEYS, DIET_TIER_LABELS, true)}</div>`;
}

// ── PAIRINGS ─────────────────────────────────────────────────
// A pairing in food.json is { id, note }, plus coravin: true when it is a
// Coravin glass pour. The name, the price and the page it links to are read
// from the wine or bar record at render time, so a price is only ever typed
// in one place. Dinner and dessert call loadPairingSources() once; until it
// has answered, pairings show their note with the name still loading.
let PAIRING_WINES = null, PAIRING_BAR = null;

function loadPairingSources(onReady) {
  const index = list => {
    const out = {};
    (list || []).forEach(x => { out[String(x.id)] = x; });
    return out;
  };
  const get = file => fetch(file).then(r => r.json()).catch(() => []);
  Promise.all([get('wines.json'), get('bar.json')]).then(([wines, bar]) => {
    PAIRING_WINES = index(wines);
    PAIRING_BAR = index(bar);
    if (onReady) onReady();
  });
}

// Keys are the `file` values in bar.json.
const PAIRING_BAR_PAGES = {
  spirits:   { url: 'whisky.html#card-',    label: 'Whisky' },
  bar:       { url: 'afters.html#card-',    label: 'Afters' },
  cocktails: { url: 'cocktails.html?open=', label: 'Cocktails' },
  beer:      { url: 'beer.html?open=',      label: 'Beer' }
};

function pairingItem(o) {
  const tag = o.href ? 'a' : 'div';
  return `<${tag} class="pairing-item"${o.href ? ` href="${esc(o.href)}"` : ''} onclick="event.stopPropagation()">
    <div class="pairing-item-main">
      <div class="pairing-item-name">${esc(o.name)}</div>
      ${o.meta ? `<div class="pairing-item-meta">${esc(o.meta)}</div>` : ''}
      ${o.note ? `<div class="pairing-item-note">${esc(o.note)}</div>` : ''}
    </div>
    <div class="pairing-item-side">
      ${o.price ? `<div class="pairing-item-price${o.coravin ? ' coravin' : ''}">$${esc(o.price)}</div>` : ''}
      ${o.link ? `<div class="pairing-item-link">${esc(o.link)} →</div>` : ''}
    </div>
  </${tag}>`;
}

// glass is true for the by-the-glass list, false for the bottle list.
function winePairing(p, glass) {
  if (!PAIRING_WINES) return pairingItem({ name: 'Loading…', note: p.note });
  const w = PAIRING_WINES[String(p.id)];
  if (!w) return pairingItem({ name: 'No longer on the list (' + p.id + ')', note: p.note });
  const name = [w.producer, w.name].filter(Boolean).join(' ');
  const has = text => text && name.toLowerCase().includes(String(text).toLowerCase());
  const price = glass
    ? (p.coravin ? w.coravin_price : (w.btg_price || w.price))
    : (w.btg && w.bottle_price ? w.bottle_price : w.price);
  return pairingItem({
    name,
    meta: [has(w.cat) ? '' : w.cat, has(w.vintage) ? '' : w.vintage].filter(Boolean).join(' · '),
    note: p.note,
    price,
    coravin: glass && p.coravin,
    href: w.file + '.html?open=' + encodeURIComponent(w.id),
    link: 'Wine'
  });
}

function barPairing(p) {
  if (!PAIRING_BAR) return pairingItem({ name: 'Loading…', note: p.note });
  const b = PAIRING_BAR[String(p.id)];
  if (!b) return pairingItem({ name: 'No longer on the list (' + p.id + ')', note: p.note });
  const page = PAIRING_BAR_PAGES[b.file];
  return pairingItem({
    name: [b.producer, b.name].filter(Boolean).join(' '),
    note: p.note,
    price: b.price,
    href: page ? page.url + encodeURIComponent(b.id) : '',
    link: page ? page.label : ''
  });
}

// ── BAR DETAIL LINE ──────────────────────────────────────────
// The small line above a whisky, afters or beer name: where it is from, its
// strength, then anything else worth a word ("Single Barrel", "Tawny Port").
// It is built from origin, abv and style so the strength can never disagree
// with the record. Cocktails keep a hand-written detail, because theirs is a
// glass or a template and comes from nowhere else.
function barDetail(rec) {
  if (rec.detail !== undefined) return rec.detail || '';
  return [rec.origin, rec.abv ? rec.abv + '%' : ''].concat(rec.style || []).filter(Boolean).join(' · ');
}

// ── Section intros ───────────────────────────────────────────
// The short paragraph under each section heading lives in sections.json, keyed
// by page and then by category. A page with one intro uses the key "_page".
// loadWithSections() fetches a page's data file and its intros together and
// hands back the data, so the intros are in place before the first render.
let SECTION_INTROS = {};
function loadWithSections(dataFile, page) {
  return Promise.all([
    fetch(dataFile).then(r => r.json()),
    fetch('sections.json').then(r => r.json()).catch(() => ({}))
  ]).then(([data, sections]) => {
    SECTION_INTROS = (sections && sections[page]) || {};
    return data;
  });
}

// ── Section anchors ──────────────────────────────────────────
// Each section heading on a section page carries one of these ids, so a link
// like reds.html#sec-virginia lands on that section. The section pages and the
// hub chips both read this one table.
const PAGE_ANCHORS = {
  sparkling: { 'Champagne': 'sec-champagne', 'Other Bubbles': 'sec-bubbles', 'Rosé': 'sec-rose', 'Large Format': 'sec-largeformat' },
  whites: { 'Grüner Veltliner': 'sec-gruner', 'Riesling': 'sec-riesling', 'Sauvignon Blanc': 'sec-sauvignon', 'Chardonnay': 'sec-chardonnay', 'Other Whites': 'sec-other', 'Virginia Whites': 'sec-virginia', 'Natural & Orange': 'sec-natural', 'Large Format': 'sec-largeformat' },
  reds: { 'Austrian Reds': 'sec-austrian', 'Pinot Noir': 'sec-pinot', 'Merlot': 'sec-merlot', 'Syrah/Shiraz': 'sec-syrah', 'Zinfandel': 'sec-zin', 'Cabernet': 'sec-cab', 'Meritage & Bordeaux Blends': 'sec-meritage', 'Other Red Blends': 'sec-otherblends', 'Other Reds': 'sec-otherreds', 'Virginia Reds': 'sec-virginia', 'French Reds': 'sec-french', 'Spanish Reds': 'sec-spanish', 'Italian Reds': 'sec-italian', 'Natural & Orange Reds': 'sec-natural', 'Last Chance': 'sec-lastchance', 'Large Format': 'sec-largeformat' },
  whisky: { 'Bourbon': 'sec-bourbon', 'Single Barrel & Barrel Proof': 'sec-sbp', 'Rye': 'sec-rye', 'Single Malt Scotch': 'sec-scotch', 'Irish': 'sec-irish', 'Other': 'sec-other' },
  cocktails: { 'House Cocktails': 'sec-house', 'Alcohol Free': 'sec-na', 'Dessert Cocktails': 'sec-dessert', 'Classic Cocktails': 'sec-classics' },
  afters: { 'amaro': 'sec-amaro', 'vermouth': 'sec-vermouth', 'dessert_wine': 'sec-dessert', 'port': 'sec-port', 'brandy': 'sec-brandy' },
  dinner: { 'Appetizers': 'sec-apps', 'Bread Service': 'sec-bread', 'Spit Roasted': 'sec-spit', 'Daily Offerings': 'sec-daily', 'Sea': 'sec-sea', 'Land': 'sec-land', 'Pasta & Rice': 'sec-pasta', 'To Accompany': 'sec-sides' }
};

// ── Hub chips ────────────────────────────────────────────────
// Fills a hub card with one chip per section: the section name, how many
// records it holds, and a link straight to it. Nothing is typed in: the
// sections come from the records and their order from sections.json.
//   el      the .hub-chips element
//   page    the section page the chips link to ('reds')
//   cats    one category per record on that page
//   order   category names in page order
//   opts    labels: display names. limit: show only this many, the largest
//           first, with a "+N more" chip that opens the rest. pin: a category
//           that always makes the cut.
function hubChips(el, page, cats, order, opts) {
  if (!el) return;
  opts = opts || {};
  const counts = {};
  cats.forEach(c => { counts[c] = (counts[c] || 0) + 1; });
  const all = (order || []).filter(c => counts[c]).concat(Object.keys(counts).filter(c => !(order || []).includes(c)));
  let shown = all;
  if (opts.limit && all.length > opts.limit && !el.dataset.open) {
    const ranked = all.slice().sort((a, b) => counts[b] - counts[a]);
    const keep = new Set(opts.pin && counts[opts.pin] ? [opts.pin] : []);
    ranked.forEach(c => { if (keep.size < opts.limit) keep.add(c); });
    shown = all.filter(c => keep.has(c));
  }
  const anchors = PAGE_ANCHORS[page] || {};
  const label = c => (opts.labels && opts.labels[c]) || c;
  el.innerHTML = shown.map(c =>
    `<a class="hub-chip" href="${page}.html${anchors[c] ? '#' + anchors[c] : ''}">${esc(label(c))}<span>${counts[c]}</span></a>`
  ).join('') + (shown.length < all.length
    ? `<button class="hub-chip hub-more" type="button">+${all.length - shown.length} more</button>` : '');
  const more = el.querySelector('.hub-more');
  if (more) more.onclick = () => { el.dataset.open = '1'; hubChips(el, page, cats, order, opts); };
}

// ── Card kit ─────────────────────────────────────────────────
// The pieces every section page builds its cards from. A page decides which
// records to show and in what order; these decide what a card looks like, so a
// change to a card is made here once.

// Opens or closes one folded part of an open card.
function toggleSec(e, secId) {
  e.stopPropagation();
  const sec = document.getElementById('sec-' + secId);
  const arr = document.getElementById('arr-' + secId);
  if (!sec) return;
  const hidden = sec.style.display === 'none';
  sec.style.display = hidden ? '' : 'none';
  if (arr) arr.textContent = hidden ? '▾' : '▸';
}

// A section heading with its intro. `anchor` is the id a link jumps to. Two
// pages (cocktails, dinner) put that marker just above the heading.
function sectionHead(name, anchor, intro, markerAbove) {
  const mark = !anchor ? '' : markerAbove
    ? `<span id="${anchor}" style="display:block;visibility:hidden;height:0;"></span>`
    : `<span id="${anchor}" style="display:block;position:relative;top:0;visibility:hidden;"></span>`;
  return `${markerAbove ? mark : ''}<div class="section-head">${markerAbove ? '' : mark}<span class="section-name">${esc(name)}</span>${
    intro ? `<div class="section-intro" onclick="this.classList.toggle('open')">${esc(intro)}</div>` : ''}</div>`;
}

// The card frame. `kind` is the class prefix (wine, spirit, afters, beer,
// cocktail, dish). `p` holds the parts: main (the lines on the left), right
// (price and chevron), expand (the open part), and optional cls, dotCls,
// dotStyle.
function cardShell(kind, id, open, p) {
  const i = esc(id);
  return `<div class="${kind}-card${open ? ' open' : ''}${p.cls || ''}" id="card-${i}" onclick="toggleCard('${i}')">` +
    `<div class="${kind}-card-top"><div class="${kind}-dot${p.dotCls || ''}"${p.dotStyle ? ` style="${p.dotStyle}"` : ''}></div>` +
    `<div class="${kind}-main">${p.main}</div>${p.right}</div>${open ? p.expand : ''}</div>`;
}
function priceRight(kind, priceHtml, extra) {
  return `<div class="${kind}-right"><div class="${kind}-price">${priceHtml}</div>${extra || ''}<div class="chevron">▾</div></div>`;
}

function tablesideLine(text) {
  return `<div class="tableside-line">${esc(text)}</div>`;
}
// A row of small pills: tasting notes, pairings, ingredients.
function pills(items, wrapCls, pillCls) {
  return `<div class="${wrapCls}">${(items || []).map(x => `<span class="${pillCls}">${esc(x)}</span>`).join('')}</div>`;
}
function detailBlock(label, inner) {
  return `<div class="detail-block full"><div class="detail-label">${label}</div>${inner}</div>`;
}
function detailText(text) {
  return `<div style="font-size:15px;color:var(--muted);line-height:1.6;">${esc(text)}</div>`;
}
// A folded part of an open card. `title` and `body` are HTML. Closed unless
// o.open; o.plainBody leaves the body without the indented text style.
function fold(id, key, title, body, o) {
  o = o || {};
  const i = esc(id);
  return `<div class="expand-section"><div class="expand-section-title" onclick="toggleSec(event,'${i}-${key}')">${title} ` +
    `<span id="arr-${i}-${key}">${o.open ? '▾' : '▸'}</span></div>` +
    `<div${o.plainBody ? '' : ' class="expand-section-body"'} id="sec-${i}-${key}"${o.open ? '' : ' style="display:none"'}>${body}</div></div>`;
}
function triviaItems(list) {
  return (list || []).map(t => `<div class="trivia-item"><span class="trivia-bullet">◆</span><span>${esc(t)}</span></div>`).join('');
}

// ── Wine card (sparkling, whites, reds) ──────────────────────
const RED_DOTS = { 'Austrian Reds': '#7a1a2a', 'Pinot Noir': '#9b3040', 'Merlot': '#7b2020', 'Syrah/Shiraz': '#5a1818',
  'Zinfandel': '#8a2828', 'Cabernet': '#6b1010', 'Meritage & Bordeaux Blends': '#8b2020', 'Other Red Blends': '#a03030',
  'Other Reds': '#b04030', 'Virginia Reds': '#7a2438', 'French Reds': '#6b1c30', 'Spanish Reds': '#8a2010',
  'Italian Reds': '#9b2818', 'Last Chance': '#6a6a6a' };
function wineDot(w) {
  if (w.file === 'reds') return RED_DOTS[w.cat] || '#8b2020';
  return w.type === 'red' ? '#8b2020'
    : w.cat === 'Champagne' || w.cat === 'Other Bubbles' ? '#5a8fa8'
    : w.cat === 'Rosé' ? '#b85a7a'
    : w.cat === 'Natural & Orange' ? '#5a8a5a' : '#c9a96e';
}
function certLabel(c) {
  return c === 'Co/b' ? 'Organic/Bio' : c === 'CS' ? 'Sustainable' : c === 'PR' ? 'Practicing' : '';
}
// Glass and bottle for a by-the-glass wine, bottle and Coravin glass for a
// Coravin wine, otherwise the bottle price alone.
function winePrices(w) {
  if (w.btg && w.bottle_price) return `<div><div class="wine-price">$${esc(w.btg_price || w.price)}</div><div class="price-unit">glass</div>` +
    `<div class="price-second">$${esc(w.bottle_price)}</div><div class="price-unit">bottle</div></div>`;
  if (w.coravin) return `<div><div class="wine-price">$${esc(w.price)}</div><div class="price-unit">bottle</div>` +
    `<div class="price-second coravin">$${esc(w.coravin_price)}</div><div class="price-unit">glass</div></div>`;
  return `<div class="wine-price">$${esc(w.price)}</div>`;
}
function wineCard(w, open, iconLabels) {
  return cardShell('wine', w.id, open, {
    dotStyle: `background:${wineDot(w)}`,
    main: `<div class="wine-producer">${esc(w.producer)}</div><div class="wine-name-line">${esc(w.name)}</div>` +
      `<div class="wine-meta">${esc([w.region, w.vintage].filter(Boolean).join(' · '))}</div>` +
      `<div class="wine-icons">${w.cert ? `<span class="cert-badge">${certLabel(w.cert)}</span>` : ''}` +
      `${w.btg ? '<span class="btg-badge">By the glass</span>' : ''}${w.coravin ? '<span class="coravin-badge">Coravin</span>' : ''}</div>`,
    right: `<div class="wine-right">${winePrices(w)}<div class="wine-bin">${esc(binText(w.id))}</div><div class="chevron">▾</div></div>`,
    expand: !open ? '' : `<div class="wine-expand">${tablesideLine(w.tableside)}${styleLine(w.icons, iconLabels, abvText(w.abv))}` +
      `<div class="detail-grid">${detailBlock('Tasting Notes', pills(w.notes, 'note-pills', 'note-pill'))}` +
      `${detailBlock('Food Pairings', pills(w.pairings, 'pairing-tags', 'pairing-tag'))}</div>` +
      fold(w.id, 'story', 'The Story', `<p>${esc(w.story)}</p>`) +
      fold(w.id, 'trivia', 'Trivia &amp; Context', triviaItems(w.trivia)) + `</div>`
  });
}
// The whole list for a wine page: sections in sections.json order, each with
// its heading and cards.
function wineListHtml(wines, openId, iconLabels, anchors) {
  const order = Object.keys(SECTION_INTROS);
  const rank = c => { const i = order.indexOf(c); return i < 0 ? order.length : i; };
  const grouped = {};
  wines.forEach(w => { (grouped[w.cat] = grouped[w.cat] || []).push(w); });
  return Object.keys(grouped).sort((a, b) => rank(a) - rank(b)).map(cat =>
    sectionHead(cat, anchors[cat], SECTION_INTROS[cat]) +
    grouped[cat].map(w => wineCard(w, openId === w.id, iconLabels)).join('')
  ).join('');
}

// ── Bar card (whisky, afters, beer) ──────────────────────────
// o.badges: HTML for the badge row. o.notes / o.pairings: the two block
// labels. o.blocks: extra detail blocks between them.
function barCard(kind, r, open, iconLabels, o) {
  o = o || {};
  return cardShell(kind, r.id, open, {
    main: `<div class="${kind}-detail">${esc(barDetail(r))}</div>` +
      `<div class="${kind}-producer">${esc([r.producer, r.name].filter(Boolean).join(' '))}</div>` +
      `<div class="${kind}-icons">${o.badges || ''}</div>`,
    right: priceRight(kind, '$' + esc(r.price)),
    expand: !open ? '' : `<div class="${kind}-expand">${tablesideLine(r.tableside)}${styleLine(r.icons, iconLabels)}` +
      `<div class="detail-grid">${detailBlock(o.notes || 'Tasting Notes', pills(r.notes, 'note-pills', 'note-pill'))}${o.blocks || ''}` +
      `${detailBlock(o.pairings || 'Food Pairings', pills(r.pairings, 'pairing-tags', 'pairing-tag'))}</div>` +
      fold(r.id, 'story', 'The Story', esc(r.story)) +
      fold(r.id, 'trivia', 'Trivia &amp; Context', triviaItems(r.trivia)) + `</div>`
  });
}

// ── Dish card (dinner, dessert) ──────────────────────────────
// o.catLine: the small line above the name. o.tonight: tonight's rotisserie
// dish. o.dots: allergen keys shown on the closed card. o.price / o.priceNote.
// o.ingredients: label for the ingredient pills. o.wine: show wine pairings.
function dishCard(d, open, o) {
  const veg = allergyStatus(d.allergens, 'vegetarian'), vegan = allergyStatus(d.allergens, 'vegan');
  const onRequest = (s, word) => s === 'yes' || s === 'modifiable'
    ? `<span class="${word === 'Vegan' ? 'vegan' : 'veg'}-badge">${s === 'yes' ? word : word + ' on request'}</span>` : '';
  return cardShell('dish', d.id, open, {
    cls: o.tonight ? ' tonight' : '',
    main: (o.catLine !== undefined ? `<div class="dish-cat-line">${esc(o.catLine)}</div>` : '') +
      `<div class="dish-name">${esc(d.name)}</div><div class="dish-desc">${esc(d.description)}</div>` +
      `<div class="badge-row">${o.tonight ? '<span class="tonight-badge">Tonight</span>' : ''}${onRequest(veg, 'Vegetarian')}${onRequest(vegan, 'Vegan')}</div>` +
      `<div class="allergen-dots">${allergyDots(d.allergens, o.dots)}</div>`,
    right: priceRight('dish', o.price, o.priceNote ? `<div class="dish-price-note">${esc(o.priceNote)}</div>` : ''),
    expand: !open ? '' : dishExpand(d, o)
  });
}
function dishExpand(d, o) {
  const terms = (d.key_terms || []).map(t =>
    `<div class="term-item"><div class="term-name">${esc(t.term)}</div><div class="term-def">${esc(t.definition)}</div></div>`).join('');
  const sourcing = (d.sourcing || []).map(s =>
    `<div class="sourcing-item"><div class="sourcing-name">${esc(s.name)}</div><div class="sourcing-desc">${esc(s.description)}</div></div>`).join('');
  const group = (label, list, fn) => list.length
    ? `<div class="detail-label">${label}</div><div class="pairing-cards">${list.map(fn).join('')}</div>` : '';
  const btg = d.wine_pairings_btg || [], bottle = d.wine_pairings_bottle || [], whisky = d.wine_pairings_whisky || [];
  const afters = d.afters_pairings || [];
  return `<div class="dish-expand">${tablesideLine(d.tableside || '')}` +
    `<div class="detail-label">${o.ingredients}</div>${pills(d.ingredients, 'ingredient-tags', 'ingredient-tag')}` +
    fold(d.id, 'allergy', 'Dietary &amp; Allergens', allergenList(d.allergens), { open: true, plainBody: true }) +
    (terms ? fold(d.id, 'terms', 'Key Terms', terms) : '') +
    (sourcing ? fold(d.id, 'sourcing', 'Sourcing &amp; Provenance', sourcing, { plainBody: true }) : '') +
    (d.chef_notes ? fold(d.id, 'chef', 'Chef &amp; Service Notes',
      `<div class="chef-note"><div class="chef-note-label">From the kitchen</div>${esc(d.chef_notes)}</div>`, { plainBody: true }) : '') +
    (o.wine && (btg.length || bottle.length || whisky.length) ? fold(d.id, 'wine', 'Wine &amp; Drink Pairings',
      group('By the Glass', btg, p => winePairing(p, true)) + group('Bottle', bottle, p => winePairing(p, false)) +
      group('Whisky', whisky, barPairing), { open: true, plainBody: true }) : '') +
    (afters.length ? fold(d.id, 'afters', 'Bar &amp; Afters Pairings',
      `<div class="pairing-cards">${afters.map(barPairing).join('')}</div>`, { open: true, plainBody: true }) : '') +
    `</div>`;
}


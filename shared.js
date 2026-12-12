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

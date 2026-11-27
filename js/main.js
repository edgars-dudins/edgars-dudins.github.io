/**
 * Edgars Dudins: portfolio behaviour (vanilla ES module, no dependencies).
 *  - Theme: follows the system by default; the toggle overrides it and is saved in localStorage.
 *  - Language: EN (from HTML) / LV (from i18n.js), saved in localStorage, ?lang=lv supported.
 *  - Nav: Popover API menu on mobile, active-section highlighting.
 *  - Contact: copy-to-clipboard and a mailto: composer for the form (no backend).
 * View Transitions are used for theme/language swaps when supported and motion is allowed.
 */
import { lv, enExtra } from './i18n.js';

const root = document.documentElement;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const systemDark = matchMedia('(prefers-color-scheme: dark)');
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/** Run a DOM update inside a View Transition when available, otherwise immediately. */
function withTransition(update, className) {
  if (!document.startViewTransition || reduceMotion.matches) {
    update();
    return null;
  }
  if (className) root.classList.add(className);
  const vt = document.startViewTransition(update);
  vt.finished.finally(() => className && root.classList.remove(className));
  return vt;
}

/* ----------------------------------------------------------------------------
   i18n
---------------------------------------------------------------------------- */
// Capture the English source strings once, straight from the markup.
const en = { ...enExtra };
$$('[data-i18n]').forEach((el) => (en[el.dataset.i18n] ??= el.innerHTML.trim()));
$$('[data-i18n-label]').forEach((el) => (en[el.dataset.i18nLabel] ??= el.getAttribute('aria-label')));
en['meta.title'] = document.title;
en['meta.desc'] = $('meta[name="description"]').content;

const dict = { en, lv };
const t = (key) => dict[root.lang]?.[key] ?? en[key] ?? key;

// Localise <time datetime="YYYY-MM"> labels (e.g. "Jun 2026" → "2026. g. jūn.")
const timeEls = $$('time[datetime]');
timeEls.forEach((el) => (el.dataset.en = el.textContent));

function applyLanguage(lang) {
  root.lang = lang;
  for (const el of $$('[data-i18n]')) {
    const value = dict[lang][el.dataset.i18n];
    if (value != null) el.innerHTML = value; // trusted static strings only
  }
  for (const el of $$('[data-i18n-label]')) {
    const value = dict[lang][el.dataset.i18nLabel];
    if (value != null) el.setAttribute('aria-label', value);
  }
  // Compact "month year" in both languages (LV: "apr. 2024" rather than the verbose "2024. g. apr.")
  const month = new Intl.DateTimeFormat(lang === 'lv' ? 'lv-LV' : 'en-GB', { month: 'short' });
  for (const el of timeEls) {
    const [y, m] = el.getAttribute('datetime').split('-').map(Number);
    el.textContent = lang === 'en' ? el.dataset.en : `${month.format(new Date(y, m - 1, 15))} ${y}`;
  }
  document.title = t('meta.title');
  $('meta[name="description"]').content = t('meta.desc');

  const btn = $('#lang-toggle');
  $('.lang-current', btn).textContent = lang.toUpperCase();
  $('.lang-other', btn).textContent = lang === 'en' ? 'LV' : 'EN';
  // The accessible name starts with the visible text (WCAG 2.5.3 Label in Name)
  btn.setAttribute('aria-label', `${lang.toUpperCase()}/${lang === 'en' ? 'LV' : 'EN'}: ${t('lang.switch')}`);
  btn.lang = lang === 'en' ? 'lv' : 'en'; // the label is written in the target language
  updateThemeLabel();
}

function initLanguage() {
  let initial = 'en';
  try {
    initial = new URLSearchParams(location.search).get('lang') || localStorage.getItem('lang') || 'en';
  } catch {}
  if (initial === 'lv') applyLanguage('lv');
  else updateThemeLabel();

  $('#lang-toggle').addEventListener('click', () => {
    const next = root.lang === 'lv' ? 'en' : 'lv';
    withTransition(() => applyLanguage(next));
    try { localStorage.setItem('lang', next); } catch {}
    announce(next === 'lv' ? 'Valoda: latviešu' : 'Language: English');
  });
}

/* ----------------------------------------------------------------------------
   Theme
---------------------------------------------------------------------------- */
const themeMetas = $$('meta[name="theme-color"]');
const THEME_COLORS = { light: '#f6f5f2', dark: '#0d1113' };

const effectiveTheme = () => root.dataset.theme || (systemDark.matches ? 'dark' : 'light');

function updateThemeLabel() {
  const btn = $('#theme-toggle');
  btn.setAttribute('aria-label', t(effectiveTheme() === 'dark' ? 'theme.toLight' : 'theme.toDark'));
}

function setTheme(theme) {
  // Choosing the same scheme as the OS clears the override, so the site follows the system again
  const systemTheme = systemDark.matches ? 'dark' : 'light';
  try {
    if (theme === systemTheme) {
      delete root.dataset.theme;
      localStorage.removeItem('theme');
    } else {
      root.dataset.theme = theme;
      localStorage.setItem('theme', theme);
    }
  } catch {
    root.dataset.theme = theme;
  }
  syncThemeColor();
  updateThemeLabel();
}

function syncThemeColor() {
  const forced = root.dataset.theme;
  themeMetas.forEach((m) => {
    m.content = forced ? THEME_COLORS[forced] : m.media.includes('dark') ? THEME_COLORS.dark : THEME_COLORS.light;
  });
}

function initTheme() {
  const btn = $('#theme-toggle');
  syncThemeColor();

  btn.addEventListener('click', async () => {
    const next = effectiveTheme() === 'dark' ? 'light' : 'dark';
    const vt = withTransition(() => setTheme(next), 'vt-theme');
    if (!vt) return;

    // Circular reveal from the toggle button
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    await vt.ready;
    root.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 550, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  });

  systemDark.addEventListener('change', () => { syncThemeColor(); updateThemeLabel(); });
}

/* ----------------------------------------------------------------------------
   Navigation
---------------------------------------------------------------------------- */
function initNav() {
  const menu = $('#nav-menu');
  const toggle = $('.nav-toggle');
  const supportsPopover = typeof menu.showPopover === 'function';

  if (supportsPopover) {
    menu.addEventListener('toggle', (e) => toggle.setAttribute('aria-expanded', String(e.newState === 'open')));
    // Close the mobile sheet after choosing a link
    menu.addEventListener('click', (e) => { if (e.target.closest('a') && menu.matches(':popover-open')) menu.hidePopover(); });
    matchMedia('(width >= 56rem)').addEventListener('change', (e) => { if (e.matches && menu.matches(':popover-open')) menu.hidePopover(); });
  } else {
    // Minimal fallback for browsers without the Popover API
    menu.classList.add('no-popover');
    toggle.addEventListener('click', () => {
      const open = menu.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.classList.remove('is-open'); });
  }
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'nav-menu');

  // Highlight the section currently in view
  const links = new Map($$('a', menu).map((a) => [a.hash.slice(1), a]));
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        links.forEach((a) => a.removeAttribute('aria-current'));
        links.get(entry.target.id)?.setAttribute('aria-current', 'true');
      }
    },
    { rootMargin: '-45% 0px -50% 0px' },
  );
  // The hero has no nav link, so reaching it clears the highlight
  ['top', ...links.keys()].forEach((id) => { const s = document.getElementById(id); if (s) io.observe(s); });
}

/* ----------------------------------------------------------------------------
   Feedback: toast (Popover API) + screen-reader live region
---------------------------------------------------------------------------- */
let toastTimer;
function announce(message) {
  const live = $('#live');
  live.textContent = '';
  requestAnimationFrame(() => (live.textContent = message));
}
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  announce(message);
  if (typeof el.showPopover !== 'function') return;
  if (!el.matches(':popover-open')) el.showPopover();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.hidePopover(), 2200);
}

/* ----------------------------------------------------------------------------
   Contact
---------------------------------------------------------------------------- */
function initContact() {
  for (const btn of $$('[data-copy]')) {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copy);
        toast(t('toast.copied'));
      } catch {
        toast(t('toast.copyFail'));
      }
    });
  }

  const form = $('#contact-form');
  if (!form || 'nativeSubmit' in form.dataset) return; // a real form endpoint was configured

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }
    const data = new FormData(form);
    const subject = `${t('ct.subject')}: ${data.get('topic')}`;
    const body = `${data.get('message')}\n\n${data.get('name')}\n${data.get('email')}`;
    const to = form.getAttribute('action').replace(/^mailto:/, '');
    location.href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

/* ----------------------------------------------------------------------------
   Boot
---------------------------------------------------------------------------- */
$('#year').textContent = new Date().getFullYear();
initTheme();
initLanguage();
initNav();
initContact();
root.classList.add('js-ready');

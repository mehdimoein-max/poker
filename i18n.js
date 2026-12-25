/* Shared, dependency-free FA/EN localization for Planning Poker.
 * Locale is a view preference, never part of room state or vote data.
 */
(function (global) {
  'use strict';
  const storageKey = 'pmpiranPokerLanguage';
  const valid = value => value === 'fa' || value === 'en';
  const norm = value => String(value ?? '').trim().replace(/\s+/g, ' ');
  const doc = global.document;
  const dictionary = new Map();
  const bindings = new Map();
  const observers = new Set();
  const switches = [];
  let localized = false;
  let pruneScheduled = false;
  let locale = 'fa';

  let requested, remembered;
  try { requested = new URL(global.location.href).searchParams.get('lang'); } catch (_) {}
  try { remembered = global.localStorage.getItem(storageKey); } catch (_) {}
  if (valid(requested)) locale = requested;
  else if (valid(remembered)) locale = remembered;

  const language = () => locale;
  const t = (fa, en) => String(locale === 'en' ? (en ?? fa ?? '') : (fa ?? en ?? ''));
  const pair = (fa, en) => [String(fa ?? ''), String(en ?? fa ?? '')];
  const fruits = {
    'موز':'Banana', 'سیب':'Apple', 'بلوبری':'Blueberry', 'آناناس':'Pineapple',
    'آووکادو':'Avocado', 'پرتقال':'Orange', 'توت فرنگی':'Strawberry',
    'توت‌فرنگی':'Strawberry', 'سیب سبز':'Green apple', 'کیوی':'Kiwi',
    'گیلاس':'Cherry', 'هندوانه':'Watermelon', 'انگور':'Grapes', 'لیمو':'Lemon',
    'خربزه':'Melon', 'هلو':'Peach'
  };
  const fruitEnglish = value => fruits[value] ?? value;
  const fruit = value => locale === 'en' ? fruitEnglish(value) : value;

  function apply(node, slot, values) {
    const value = t(...values);
    if (slot === 'text') node.textContent = value;
    else if (slot === 'node') node.nodeValue = value;
    else node.setAttribute(slot, value);
  }

  // One binding per property. Reusing a live DOM node replaces its old binding.
  function bindSlot(node, slot, fa, en) {
    if (!node) return node;
    let props = bindings.get(node);
    if (!props) { props = new Map(); bindings.set(node, props); }
    const values = pair(fa, en);
    props.set(slot, values);
    apply(node, slot, values);
    // Frequent real-time rerenders replace nodes. Periodic pruning after the
    // current render prevents retaining old nodes in long-running rooms.
    if (bindings.size > 512 && !pruneScheduled && typeof global.setTimeout === 'function') {
      pruneScheduled = true;
      global.setTimeout(() => {
        for (const target of bindings.keys()) if (target.isConnected === false) bindings.delete(target);
        pruneScheduled = false;
      }, 0);
    }
    return node;
  }

  const bind = (node, fa, en) => bindSlot(node, 'text', fa, en);
  const attr = (node, name, fa, en) => bindSlot(node, name, fa, en);
  function text(fa, en) {
    const node = doc.createTextNode('');
    return bindSlot(node, 'node', fa, en);
  }

  function setDocumentLanguage() {
    doc.documentElement.lang = locale;
    doc.documentElement.dir = locale === 'en' ? 'ltr' : 'rtl';
    try { global.localStorage.setItem(storageKey, locale); } catch (_) {}
  }

  // Keep each client's language local. A query param can opt in initially; updating it
  // does not modify/delete other query params (including an existing room invite).
  function setLanguage(next) {
    if (!valid(next) || next === locale) return;
    locale = next;
    setDocumentLanguage();
    try {
      const url = new URL(global.location.href);
      if (url.searchParams.has('lang')) {
        url.searchParams.set('lang', locale);
        global.history.replaceState(global.history.state, '', url.href);
      }
    } catch (_) {}
    for (const [node, props] of bindings) {
      if (node.isConnected === false) { bindings.delete(node); continue; }
      for (const [slot, values] of props) apply(node, slot, values);
    }
    for (const control of switches) control.update();
    for (const observer of observers) {
      try { observer(locale); } catch (error) { global.console?.error(error); }
    }
  }
  function onChange(observer) {
    if (typeof observer !== 'function') return () => {};
    observers.add(observer);
    return () => observers.delete(observer);
  }

  // Static scan runs exactly once, before application content arrives. No broad mutation
  // observer, no replacement of player names, questions or task labels, no HTML injection.
  function staticPair(value) {
    const key = norm(value);
    const en = dictionary.get(key);
    if (en === undefined) return null;
    const raw = String(value);
    const leading = raw.match(/^\s*/)?.[0] || '';
    const trailing = raw.match(/\s*$/)?.[0] || '';
    return [raw, leading + en + trailing];
  }

  function createSwitch() {
    const group = doc.createElement('div');
    group.className = 'poker-languages';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', 'زبان / Language');
    const label = doc.createElement('span');
    label.className = 'poker-language-label';
    label.textContent = 'زبان / Language';
    group.appendChild(label);
    const buttons = ['fa', 'en'].map(lang => {
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'poker-language-button';
      button.lang = lang;
      button.dir = lang === 'fa' ? 'rtl' : 'ltr';
      button.textContent = lang === 'fa' ? 'فارسی' : 'English';
      button.addEventListener('click', () => setLanguage(lang));
      group.appendChild(button);
      return [lang, button];
    });
    const update = () => {
      for (const [lang, button] of buttons) button.setAttribute('aria-pressed', String(locale === lang));
    };
    update();
    switches.push({group, update});
    return group;
  }

  function mountSwitches() {
    if (switches.length || !doc.body) return;
    const style = doc.createElement('style');
    style.textContent = '.poker-languages{display:flex;align-items:center;justify-content:flex-end;gap:.35rem;flex-wrap:wrap;margin-block:.3rem .8rem;flex:0 0 auto}.poker-language-label{font-size:.78rem;color:#496075;margin-inline-end:.25rem}.poker-language-button{min-width:4.4rem;min-height:2.5rem;border:1px solid #b9cbdc;border-radius:8px;padding:.35rem .65rem;background:white;color:#17344d;font-size:.85rem;cursor:pointer;line-height:1.4}.poker-language-button[aria-pressed=true]{background:#00569b;color:white;border-color:#00569b}.poker-language-button:focus-visible{outline:3px solid #e94e0b;outline-offset:2px}.poker-languages.poker-fullscreen-control{display:none}#game:fullscreen .poker-languages.poker-fullscreen-control{display:flex}main>header{flex-wrap:wrap}@media(max-width:520px){.poker-languages{justify-content:start}.poker-language-button{min-height:44px}}';
    doc.head.appendChild(style);
    const control = createSwitch();
    const header = doc.querySelector('main > header');
    if (header) header.appendChild(control);
    else {
      const container = doc.querySelector('.container') || doc.querySelector('main') || doc.body;
      container.insertBefore(control, container.firstChild);
    }
    // Fullscreen game panel hides the normal header. A second control is visible only
    // while that existing panel is fullscreen; both report the same preference.
    const game = doc.getElementById('game');
    if (game) {
      const full = createSwitch();
      full.classList.add('poker-fullscreen-control');
      game.insertBefore(full, game.firstChild);
    }
    // A native modal restricts focus to its contents, so offer a live language
    // switch inside the Product Owner question dialog as well.
    const dialog = doc.getElementById('questionDialog');
    if (dialog) dialog.insertBefore(createSwitch(), dialog.firstChild);
  }

  function localizeStatic() {
    if (localized || !doc.body) return;
    localized = true;
    const skipTags = new Set(['SCRIPT','STYLE','NOSCRIPT','CODE','PRE']);
    const walker = doc.createTreeWalker(doc.documentElement, 4 /* SHOW_TEXT */);
    const pending = [];
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || skipTags.has(parent.tagName) || parent.closest?.('[data-user-text]')) continue;
      const translation = staticPair(node.nodeValue);
      if (translation) pending.push([node, 'node', ...translation]);
    }
    const attributes = ['placeholder','title','aria-label','alt','content'];
    for (const el of doc.querySelectorAll(attributes.map(a => '['+a+']').join(','))) {
      for (const name of attributes) {
        const value = el.getAttribute(name);
        if (value == null) continue;
        const translation = staticPair(value);
        if (translation) pending.push([el, name, ...translation]);
      }
    }
    for (const [target, slot, fa, en] of pending) bindSlot(target, slot, fa, en);
    mountSwitches();
  }

  function initialize(catalog = {}) {
    for (const [fa, en] of Object.entries(catalog)) dictionary.set(norm(fa), String(en));
    setDocumentLanguage();
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', localizeStatic, {once:true});
    else localizeStatic();
  }

  function error(fa,en) {
    const exception = new Error(t(fa,en));
    exception.i18nPair = pair(fa,en);
    return exception;
  }
  function errorPair(exception) {
    if (Array.isArray(exception?.i18nPair)) return exception.i18nPair;
    const code = typeof exception?.code === 'string' && /^[a-z0-9_/.-]{1,80}$/i.test(exception.code) ? ' ('+exception.code+')' : '';
    global.console?.error(exception);
    return ['عملیات انجام نشد. اتصال و دسترسی را بررسی کنید و دوباره تلاش کنید.'+code,
            'The action could not be completed. Check your connection and access, then try again.'+code];
  }

  global.PokerI18n = Object.freeze({
    initialize, localizeStatic, lang:language, t, pair, bind, text, attr, onChange,
    setLanguage, fruit, fruitEnglish, error, errorPair
  });
})(window);

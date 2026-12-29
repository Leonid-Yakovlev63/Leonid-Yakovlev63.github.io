'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const sprite = $('#menu use').getAttribute('href').split('#')[0];
const iconHref = name => sprite + '#i-' + name;
const icon = (name, extra = '') => '<svg class="icon ' + extra + '" aria-hidden="true"><use href="' + iconHref(name) + '"/></svg>';
const query = $('#query'), help = $('#help'), favButton = $('#favorites'), fold = $('#fold');
const topics = $$('.topic'), cards = $$('article');
const saved = new Set(readSetting('favorites', []));
const index = new Map();
let type = 'all', favoritesOnly = false, toastTimer;
const normalize = s => s.toLocaleLowerCase('ru').replaceAll('ё', 'е');
const title = (el, text) => { el.title = text; el.setAttribute('aria-label', text) };
function announce(message, error = false) {
  clearTimeout(toastTimer);
  const toast = $('#toast');
  toast.classList.toggle('error',error);
  toast.textContent = message;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true }, 1800);
}
function updateTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  $('#theme').innerHTML = icon(dark ? 'sun' : 'moon');
  title($('#theme'), dark ? 'Включить светлую тему' : 'Включить тёмную тему');
}
$('#theme').onclick = () => {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = theme;
  saveSetting('theme', theme);
  updateTheme();
};
updateTheme();
window.addEventListener('pageshow', () => {
  syncTheme();
  updateTheme();
});
$('#print').onclick = () => window.print();
function menu(open) {
  document.body.classList.toggle('nav-open', open);
  $('#menu').setAttribute('aria-expanded', open);
  $('#menu').innerHTML = icon(open ? 'close' : 'menu');
  $('.page').inert = open;
  if (open) $('#nav a')?.focus({preventScroll:true});
}
$('#menu').onclick = () => menu(!document.body.classList.contains('nav-open'));
$('#shade').onclick = () => menu(false);
$('#keys').onclick = () => { menu(false); help.showModal() };
help.onclick = e => { if (e.target === help) {
  const rect = help.getBoundingClientRect();
  if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) help.close();
}};
const docs = $('.tools .docs');
const searchPlaceholder = query.placeholder;
function layout() {
  if (innerWidth > 1040 && document.body.classList.contains('nav-open')) menu(false);
  if (innerWidth <= 550) $('.rail-bottom').prepend(docs);
  else if (docs.parentElement !== $('.tools')) $('.tools').prepend(docs);
  query.placeholder = innerWidth <= 720 ? 'Поиск…' : searchPlaceholder;
}
layout();
window.addEventListener('resize', layout);
if (/Mac|iPhone|iPad/.test(navigator.platform)) {
  $('#shortcut').textContent = $('#key-hint').textContent = '⌘ K';
  $('#key-print').textContent = '⌘ P';
}
function syncSave(card) {
  const active = saved.has(card.id), button = $('.save',card);
  button.setAttribute('aria-pressed',active);
  title(button,(active ? 'Убрать из избранного' : 'В избранное') + ' — ' + $('h3',card).textContent);
}
function updateCount() {
  $('.count',favButton).textContent = cards.filter(card => saved.has(card.id)).length;
}
const tokenPatterns = {
  command: /^(?<cmd>istioctl|kubectl|groovyc?)\b|(?<!\S)(?<flag>--?[\w-]+)(?==|\s|$)|=[^\s,]+|"[^"]+"|'[^']+'|\b\d+\b/gm,
  yaml: /(?<key>^[ \t-]*[\w.-]+(?=:))|"[^"]*"|\b\d+(?:ms|s)?\b/gm,
  groovy: new RegExp([
    /'''[\s\S]*?'''|"""[\s\S]*?"""/,
    /'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|\/(?:\\.|[^/\\\n])+\//,
    /\b(?:\d+(?:\.\d+)?|true|false|null)\b/,
    /(?<keyword>\b(?:as|assert|break|case|catch|class|def|default|else|final|for|if|import|in|instanceof|new|return|switch|throw|trait|try|while)\b)/,
    /(?<type>@?\b[A-Z]\w*|\b(?:int|boolean|void|println)\b)/
  ].map(pattern => pattern.source).join('|'), 'g')
};
function highlight(pre, source, kind) {
  const tokens = tokenPatterns[kind] || tokenPatterns.command;
  let pos = 0;
  pre.replaceChildren();
  for (const match of source.matchAll(tokens)) {
    const t = match[0], span = document.createElement('span');
    pre.append(source.slice(pos, match.index));
    const {cmd, flag, key, keyword, type} = match.groups;
    span.className = flag || keyword ? 'flag' : cmd || type ? 'cmd' : key ? 'yaml-key' : 'val';
    span.textContent = t;
    pre.append(span);
    pos = match.index + t.length;
  }
  pre.append(source.slice(pos));
}
async function copySnippet(source, button, pre) {
  let success = false;
  try {
    await navigator.clipboard.writeText(source);
    success = true;
  } catch {
    const field = document.createElement('textarea');
    field.style.cssText = 'position:fixed;left:0;top:0;opacity:0';
    field.readOnly = true;
    field.value = source;
    document.body.append(field);
    field.select();
    try { success = document.execCommand('copy') } catch {}
    field.remove();
    button.focus({preventScroll:true});
  }
  if (!success) {
    const range = document.createRange();
    range.selectNodeContents(pre);
    const selection = getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    announce('Код выделен. Скопируйте его с клавиатуры.',true);
    return;
  }
  button.innerHTML = icon('check');
  button.classList.add('done');
  announce('Скопировано');
  setTimeout(() => { button.innerHTML = icon('copy'); button.classList.remove('done') }, 1500);
}
function preview(box, collapsed) {
  const button = $('.reveal',box);
  box.classList.toggle('preview',collapsed);
  button.setAttribute('aria-expanded',!collapsed);
  button.innerHTML = (collapsed ? 'Показать весь YAML' : 'Свернуть YAML') + icon('up');
}
function prepareCode(card) {
  const pre = $('pre',card), kind = card.dataset.kind;
  if (!pre) return;
  const source = pre.textContent;
  const box = document.createElement('div');
  box.className = 'snippet';
  pre.before(box);
  if (kind === 'command') box.innerHTML = '<span class="prompt" aria-hidden="true">$</span>';
  if (kind === 'yaml') box.innerHTML = '<span class="language">YAML</span>';
  box.append(pre);
  highlight(pre,source,kind);
  const copy = document.createElement('button');
  copy.className = 'icon-button copy';
  copy.innerHTML = icon('copy');
  title(copy,'Скопировать' + (kind === 'yaml' ? ' весь YAML' : '') + ' — ' + $('h3',card).textContent);
  copy.onclick = () => copySnippet(source,copy,pre);
  box.append(copy);
  if (kind === 'yaml') {
    const reveal = document.createElement('button');
    reveal.className = 'reveal';
    pre.id = card.id + '-code';
    reveal.setAttribute('aria-controls',pre.id);
    box.append(reveal);
    preview(box,true);
    reveal.onclick = () => {
      const closing = !box.classList.contains('preview');
      preview(box,closing);
      if (closing && reveal.getBoundingClientRect().top < $('.top').offsetHeight)
        card.scrollIntoView({block:'start'});
    };
  }
}
function collapse(topic, closed) {
  topic.classList.toggle('collapsed',closed);
  $('.section-toggle',topic).setAttribute('aria-expanded',!closed);
}
function updateFold() {
  const visible = topics.filter(t => !t.hidden);
  fold.hidden = !visible.length;
  const closing = visible.some(t => !t.classList.contains('collapsed'));
  fold.dataset.action = closing ? 'close' : 'open';
  const label = closing ? 'Свернуть всё' : 'Развернуть всё';
  title(fold,label);
  fold.innerHTML = icon(closing ? 'fold' : 'expand') + '<span>' + label + '</span>';
}
fold.onclick = () => {
  topics.filter(t => !t.hidden).forEach(t => collapse(t,fold.dataset.action === 'close'));
  updateFold();
  currentTopic();
};
for (const topic of topics) {
  const heading = $('h2',topic), name = heading.textContent;
  const link = document.createElement('a');
  link.className = 'nav-item';
  link.href = '#' + topic.id;
  link.innerHTML = icon(topic.dataset.icon) + name;
  $('#nav').append(link);
  const group = $('.cards',topic);
  group.id = topic.id + '-items';
  heading.innerHTML = '<button class="section-toggle" aria-expanded="true" aria-controls="' + group.id +
    '"><span class="topic-icon">' + icon(topic.dataset.icon) + '</span>' + name +
    '<span class="count"></span>' + icon('up','caret') + '</button>';
  $('.section-toggle',topic).onclick = () => {
    collapse(topic,!topic.classList.contains('collapsed'));
    updateFold();
    currentTopic();
  };
  link.onclick = () => {
    menu(false);
    if (topic.hidden) reset();
    collapse(topic,false);
    updateFold();
  };
  for (const card of $$('article',topic)) {
    card.dataset.kind ||= 'command';
    index.set(card,normalize([name,card.dataset.tags || '',card.textContent,card.dataset.kind].join(' ')));
    const save = document.createElement('button');
    save.className = 'icon-button save';
    save.innerHTML = icon('bookmark');
    card.append(save);
    syncSave(card);
    save.onclick = () => {
      if (saved.has(card.id)) saved.delete(card.id);
      else saved.add(card.id);
      saveSetting('favorites',[...saved]);
      syncSave(card);
      updateCount();
      announce(saved.has(card.id) ? 'Добавлено в избранное' : 'Удалено из избранного');
      if (favoritesOnly) filter(false);
    };
    prepareCode(card);
  }
}
updateCount();
function currentTopic() {
  const visible = topics.filter(t => !t.hidden);
  const edge = $('.top').offsetHeight + 65;
  let current = visible.filter(t => t.getBoundingClientRect().top <= edge).at(-1) || visible[0];
  if (scrollY > 0 && innerHeight + scrollY >= document.documentElement.scrollHeight-2) current = visible.at(-1);
  for (const link of $$('#nav a')) {
    if (!favoritesOnly && current && link.hash === '#' + current.id) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
function filter(goTop = true) {
  const terms = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
  let count = 0;
  for (const card of cards) {
    const kind = card.dataset.kind;
    const matches = type === 'all' || type === kind || (type === 'command' && kind === 'query');
    card.hidden = !matches || (favoritesOnly && !saved.has(card.id)) ||
      !terms.every(term => index.get(card).includes(term));
    if (!card.hidden) count++;
    if (kind === 'yaml' && goTop) preview($('.snippet',card),!terms.length);
  }
  for (const topic of topics) {
    const total = $$('article:not([hidden])',topic).length;
    topic.hidden = !total;
    $('.count',topic).textContent = total;
    if (goTop) collapse(topic,false);
  }
  for (const tab of $$('.tab')) tab.setAttribute('aria-pressed',tab.dataset.filter === type);
  favButton.setAttribute('aria-pressed',favoritesOnly);
  $('#clear').hidden = !query.value;
  $('#shortcut').hidden = !!query.value;
  $('.state').hidden = !count || (!terms.length && !favoritesOnly);
  $('#results').textContent = (favoritesOnly ? 'В избранном' : 'Найдено') + ' · ' + count;
  const empty = $('.empty');
  empty.hidden = !!count;
  if (!count) {
    const noSaved = favoritesOnly && $('.count',favButton).textContent === '0';
    $('use',empty).setAttribute('href',iconHref(noSaved ? 'bookmark' : 'search'));
    $('h2',empty).textContent = noSaved ? 'В избранном пока пусто' : 'Ничего не найдено';
    $('p',empty).textContent = noSaved ? 'Нажмите на закладку в углу карточки, чтобы сохранить её в этом браузере.' :
      'Попробуйте другой запрос или сбросьте фильтры.';
  }
  updateFold();
  if (goTop) window.scrollTo(0,0);
  currentTopic();
}
function reset() {
  query.value = '';
  favoritesOnly = false;
  type = 'all';
  filter();
}
function clearSearch() {
  query.value = '';
  filter();
  query.focus({preventScroll:true});
}
query.oninput = () => filter();
query.onfocus = () => menu(false);
$('#clear').onclick = clearSearch;
$('#reset').onclick = reset;
$('.empty button').onclick = reset;
$('.brand').onclick = () => { menu(false); reset() };
favButton.onclick = () => {
  menu(false);
  favoritesOnly = !favoritesOnly;
  type = 'all';
  query.value = '';
  filter();
};
for (const tab of $$('.tab')) tab.onclick = () => { type = tab.dataset.filter; filter() };
window.addEventListener('keydown', e => {
  if (help.open || e.isComposing) return;
  if (((e.metaKey || e.ctrlKey) && e.code === 'KeyK') || (e.key === '/' && e.target !== query)) {
    e.preventDefault();
    menu(false);
    query.focus();
    query.select();
  } else if (e.key === 'Escape') {
    if (document.body.classList.contains('nav-open')) { menu(false); $('#menu').focus() }
    else if (query.value) { e.preventDefault(); clearSearch() }
    else query.blur();
  } else if (e.key === '?' && e.target !== query) {
    e.preventDefault();
    menu(false);
    help.showModal();
  }
});
window.addEventListener('scroll',currentTopic,{passive:true});
window.addEventListener('hashchange',currentTopic);
filter(false);

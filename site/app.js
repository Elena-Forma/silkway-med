const languageButton = document.querySelector('.language-button');
const languageMenu = document.querySelector('#language-menu');
const menuButton = document.querySelector('.menu-button');
const mobileMenu = document.querySelector('#mobile-nav');

function toggle(button, panel, expanded) {
  button.setAttribute('aria-expanded', String(expanded));
  panel.hidden = !expanded;
}
languageButton.addEventListener('click', () => {
  toggle(languageButton, languageMenu, languageButton.getAttribute('aria-expanded') !== 'true');
});
menuButton.addEventListener('click', () => {
  toggle(menuButton, mobileMenu, menuButton.getAttribute('aria-expanded') !== 'true');
});
document.addEventListener('click', event => {
  if (!event.target.closest('.language')) toggle(languageButton, languageMenu, false);
  if (!event.target.closest('.header-inner')) toggle(menuButton, mobileMenu, false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    if (!languageMenu.hidden) { toggle(languageButton, languageMenu, false); languageButton.focus(); }
    if (!mobileMenu.hidden) { toggle(menuButton, mobileMenu, false); menuButton.focus(); }
  }
});
mobileMenu.addEventListener('click', event => {
  if (event.target.closest('a')) toggle(menuButton, mobileMenu, false);
});
const desktop = matchMedia('(min-width: 769px)');
desktop.addEventListener('change', event => { if (event.matches) toggle(menuButton, mobileMenu, false); });

document.querySelectorAll('[data-filter]').forEach(button => {
  button.addEventListener('click', () => {
    const category = button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    let visible = 0;
    document.querySelectorAll('[data-category]').forEach(card => {
      card.hidden = category !== 'Все' && card.dataset.category !== category;
      if (!card.hidden) visible++;
    });
    document.querySelector('.empty-news').hidden = visible > 0;
  });
});

const form = document.querySelector('#lead-form');
if (form) {
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const status = document.querySelector('#form-status');
    status.textContent = 'Это прототип. Заявка не отправлена. Для связи: +7 903 999-91-34 или hello@silkwaymed.ru.';
    status.hidden = false;
    status.focus({ preventScroll: true });
  });
}

document.querySelectorAll('.clinic-card').forEach(card => {
  const button = card.querySelector('.doctors-toggle');
  const main = card.querySelector('.clinic-main');
  if (!button || !main) return;
  let pinned = false;
  const setOpen = open => {
    card.classList.toggle('doctors-open', open);
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => { pinned = !pinned; setOpen(pinned); });
  card.addEventListener('pointerenter', () => {
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) setOpen(true);
  });
  card.addEventListener('pointerleave', () => {
    if (matchMedia('(hover:hover) and (pointer:fine)').matches && !pinned && !card.contains(document.activeElement)) setOpen(false);
  });
  main.addEventListener('focus', () => setOpen(true));
  card.addEventListener('focusout', event => { if (!card.contains(event.relatedTarget)) { pinned = false; setOpen(false); } });
  card.addEventListener('keydown', event => { if (event.key === 'Escape') { pinned = false; setOpen(false); } });
});

document.querySelectorAll('[data-news-browser]').forEach(browser => {
  const cards = [...browser.querySelectorAll('[data-news-card]')];
  const pageSize = Number(browser.dataset.pageSize) || 6;
  const more = browser.querySelector('[data-news-more]');
  const period = browser.querySelector('[data-news-period]');
  const category = browser.querySelector('[data-news-category]');
  let topic = 'Все';
  let limit = pageSize;
  function render() {
    const matched = cards.filter(card =>
      (topic === 'Все' || card.dataset.topic.split('|').includes(topic)) &&
      (!period || period.value === 'all' || card.dataset.recent === 'true') &&
      (!category || category.value === 'Все типы' || card.dataset.category === category.value)
    );
    const shown = new Set(matched.slice(0, limit));
    cards.forEach(card => { card.hidden = !shown.has(card); });
    more.hidden = matched.length <= limit;
    browser.querySelector('[data-news-empty]').hidden = matched.length !== 0;
    browser.querySelector('[data-news-count]').textContent = matched.length ? `${Math.min(limit, matched.length)} из ${matched.length} материалов` : '';
  }
  browser.querySelectorAll('[data-topic-filter]').forEach(button => {
    button.addEventListener('click', () => {
      topic = button.dataset.topicFilter;
      limit = pageSize;
      browser.querySelectorAll('[data-topic-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      render();
    });
  });
  for (const select of [period, category]) select?.addEventListener('change', () => { limit = pageSize; render(); });
  more.addEventListener('click', () => { limit += pageSize; render(); });
  render();
});

(() => {
  const widget = document.querySelector('.currency-widget');
  if (!widget) return;
  const seed = JSON.parse(document.querySelector('#currency-snapshot').textContent);
  const fields = [...widget.querySelectorAll('[data-currency]')];
  const status = widget.querySelector('[data-currency-status]');
  const error = widget.querySelector('[data-currency-error]');
  const refresh = widget.querySelector('[data-currency-refresh]');
  let rates = seed.rates;
  let current = fields[0];
  let pending = false;
  const format = (n, digits = 2) => new Intl.NumberFormat('ru-RU', { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  const parse = value => {
    const normalized = value.trim().replace(/[\s\u00a0\u202f]/g, '').replace(',', '.');
    if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized)) return null;
    const number = Number(normalized);
    return Number.isFinite(number) && number >= 0 && number <= 1e12 ? number : null;
  };
  function convert(field) {
    current = field;
    const number = parse(field.value);
    const empty = !field.value.trim();
    error.hidden = number !== null || empty;
    field.setAttribute('aria-invalid', String(number === null && !empty));
    for (const other of fields) {
      if (other === field) continue;
      other.value = number === null ? '' : format(number * rates[field.dataset.currency] / rates[other.dataset.currency]);
      other.setAttribute('aria-invalid', 'false');
    }
  }
  function display(data) {
    if (!data.rates || !['USD', 'CNY', 'RUB'].every(code => Number.isFinite(data.rates[code]) && data.rates[code] > 0) || data.rates.RUB !== 1) throw new Error('Invalid rates');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date)) throw new Error('Invalid date');
    rates = data.rates;
    const date = new Date(`${data.date}T12:00:00+03:00`);
    widget.querySelector('[data-currency-date]').textContent = `Курс ЦБ на ${date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' })}`;
    widget.querySelectorAll('[data-rate]').forEach(item => { item.textContent = `${format(rates[item.dataset.rate], 4)} ₽`; });
    const source = widget.querySelector('[data-currency-source]');
    if (data.source_url?.startsWith('https://www.cbr.ru/')) source.href = data.source_url;
    convert(current);
  }
  fields.forEach(field => field.addEventListener('input', () => convert(field)));
  display(seed);
  async function update() {
    if (pending) return;
    pending = true;
    refresh.disabled = true;
    status.textContent = 'Проверяем последний опубликованный курс…';
    const offline = location.protocol === 'file:' || location.origin === 'null';
    try {
      // The official CBR XML endpoint is fetched by serve.py to avoid CORS.
      if (offline) throw new Error('Offline preview');
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 12000);
      let response;
      try { response = await fetch(widget.dataset.ratesUrl || '/api/rates', { cache: 'no-store', signal: controller.signal, credentials: 'omit' }); }
      finally { clearTimeout(timeout); }
      if (!response.ok) throw new Error('Rates unavailable');
      const data = await response.json();
      display(data);
      const outdated = widget.dataset.ratesUrl && (!data.fetched_at || Date.now() - Date.parse(data.fetched_at) > 36 * 60 * 60 * 1000);
      status.textContent = data.stale || outdated ? 'Источник временно недоступен. Используем сохранённый курс с датой выше.' : 'Проверено по данным ЦБ. Автопроверка каждые 15 минут.';
    } catch {
      status.textContent = offline ? 'Сохранённый курс. Для автоматического обновления откройте веб-версию.' : 'Не удалось обновить курс. Показаны последние сохранённые данные с датой выше.';
    } finally {
      pending = false;
      refresh.disabled = false;
    }
  }
  refresh.addEventListener('click', update);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) update(); });
  setInterval(() => { if (!document.hidden) update(); }, 15 * 60 * 1000);
  update();
})();

(() => {
  'use strict';
  const lang = document.documentElement.lang;
  const english = lang === 'en';
  const local = location.protocol === 'file:';
  const library = document.body.classList.contains('library');
  const assets = new URL('.', document.currentScript.src);
  const toggle = document.querySelector('.menu');
  const navigation = document.querySelector('#menu-links');

  // Leave the published HTML counts in place for file:// and network failures.
  const total = document.querySelector('[data-et-total]');
  if (total && !local) {
    const url = new URL('catalog.json', total.closest('a').href);
    fetch(url, {cache:'no-cache'}).then(response => {
      if (!response.ok) throw new Error(response.status);
      return response.json();
    }).then(({tools}) => {
      const published = tools.filter(tool => tool.published === true);
      if (!published.length) return;
      total.textContent = published.length;
      for (const card of document.querySelectorAll('#engineering [data-topic]')) {
        card.querySelector('.et-count').textContent =
          published.filter(tool => tool.topic === card.dataset.topic).length;
      }
    }).catch(() => {});
  }

  // The published directory URLs also work when index.html is opened from disk.
  if (local) {
    for (const link of document.links) {
      const url = new URL(link.href);
      if (url.protocol === 'file:' && url.pathname.endsWith('/')) {
        url.pathname += 'index.html';
        link.href = url.href;
      }
    }
  }
  const switches = document.querySelectorAll('.switch a');
  if (!library && !english && new URLSearchParams(location.search).get('lang') === 'en') {
    const dest = new URL(document.querySelector('.switch [lang="en"]').href);
    dest.search = location.search;
    dest.searchParams.delete('lang');
    dest.hash = location.hash;
    location.replace(dest.href);
    return;
  }
  function updateSwitches() {
    for (const link of switches) {
      const url = new URL(link.href);
      url.hash = location.hash;
      link.href = url.href;
    }
  }
  updateSwitches();
  window.addEventListener('hashchange', updateSwitches);
  function menu(open) {
    navigation.classList.toggle('expanded', open);
    toggle.setAttribute('aria-expanded', String(open));
  }
  toggle.addEventListener('click', () => menu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('click', e => { if (!toggle.contains(e.target)) menu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
      menu(false);
      toggle.focus();
    }
  });
  document.documentElement.classList.add('js');

  if (!library) {
    // Preserve the existing counters on the official host only.
    if (location.origin === 'https://electro-industrial-works.github.io') {
      const stats = document.createElement('script');
      stats.src = (english ? '../' : './') + 'site.js?v=kh10';
      document.head.append(stats);
    }
    return;
  }

  // Keep the language convention of the independent HTML simulators.
  function setLabLanguage() {
    try { localStorage.setItem('eiw-lang', lang); } catch { /* storage may be disabled */ }
  }
  setLabLanguage();
  window.addEventListener('pageshow', setLabLanguage);
  document.querySelector('#results').addEventListener('click', setLabLanguage, true);

  // Local HTML files have separate origins in some browsers. On disk only,
  // save a Blob with the same bytes as the published simulator.
  if (local) {
    document.querySelector('#results').addEventListener('click', event => {
      const link = event.target.closest('a.download');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const source = document.createElement('script');
      source.src = new URL('offline/' + link.closest('li').id + '.js', assets);
      source.onload = () => {
        const bytes = Uint8Array.from(atob(source.dataset.html), ch => ch.charCodeAt(0));
        source.remove();
        const save = document.createElement('a');
        save.href = URL.createObjectURL(new Blob([bytes], { type:'text/html' }));
        save.download = link.download;
        save.click();
        setTimeout(() => URL.revokeObjectURL(save.href), 30000);
      };
      source.onerror = () => { source.remove(); location.assign(link.href); };
      document.head.append(source);
    });
  }

  const panel = document.querySelector('.find');
  const input = panel.querySelector('input');
  const select = panel.querySelector('select');
  const filters = [...document.querySelectorAll('[data-filter]')];
  const status = document.querySelector('#result-status');
  const empty = document.querySelector('.empty');
  const clean = value => value.toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, ' ').trim();
  // Index once. All content and download URLs are already present in the HTML.
  const topics = [...document.querySelectorAll('[data-topic]')].map(topic => {
    const title = topic.querySelector('h2').firstChild.textContent;
    const groups = [...topic.querySelectorAll('.series')].map(group => {
      const heading = group.querySelector('h3').textContent;
      const items = [...group.querySelectorAll('li')].map(row => {
        const fields = [title, heading, row.dataset.alt, row.id, row.id.replace(/-/g,''),
          row.querySelector('strong').textContent];
        return { row, text: clean(fields.join(' ')) };
      });
      return { group, items };
    });
    return { topic, groups, count: topic.querySelector('.total') };
  });
  const params = new URLSearchParams(location.search);
  input.value = (params.get('q') || '').slice(0, input.maxLength);
  if (filters.some(btn => btn.dataset.filter === params.get('topic'))) {
    select.value = params.get('topic');
  }
  function filter() {
    const selected = select.value;
    // Keep an MCU lesson ID together so MCU_01 doesn't also match F401RE.
    const words = clean(input.value).replace(/^mcu (\d{2})$/, 'mcu$1').split(' ').filter(Boolean);
    let total = 0;
    for (const { topic, groups, count } of topics) {
      const include = !selected || topic.dataset.topic === selected;
      let matches = 0;
      for (const { group, items } of groups) {
        let visible = 0;
        for (const { row, text } of items) {
          // Distinguish Class A from Class AB and the B, C, E terminals.
          row.hidden = !include || !words.every(word =>
            word.length === 1 && words.length > 1
              ? (' ' + text + ' ').includes(' ' + word + ' ')
              : text.includes(word));
          if (!row.hidden) visible++;
        }
        group.hidden = visible === 0;
        matches += visible;
      }
      topic.hidden = !matches;
      count.textContent = matches;
      total += matches;
    }
    empty.hidden = total > 0;
    for (const button of filters) {
      button.setAttribute('aria-pressed', String(button.dataset.filter === selected));
    }
    status.textContent = total + (english ? (total === 1 ? ' experiment' : ' experiments') : ' bài thực hành');
    const urls = [new URL(location.href), ...Array.from(switches, a => new URL(a.href))];
    for (const url of urls) {
      for (const [key, value] of [['topic', selected], ['q', input.value.trim()]]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
    }
    urls.slice(1).forEach((url, i) => { switches[i].href = url.href; });
    if (!local && location.href !== urls[0].href) {
      try { history.replaceState(null, '', urls[0]); } catch { /* search works without history */ }
    }
  }
  input.addEventListener('input', filter);
  select.addEventListener('change', filter);
  for (const button of filters) {
    button.addEventListener('click', () => {
      select.value = button.dataset.filter;
      filter();
    });
  }
  empty.querySelector('button').addEventListener('click', () => {
    select.value = '';
    input.value = '';
    filter();
    input.focus();
  });
  filter();
  panel.hidden = false;
  document.querySelector('.filters').hidden = false;
})();

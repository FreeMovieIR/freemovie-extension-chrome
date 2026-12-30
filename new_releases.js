(function () {
  'use strict';

  const api = window.FreeMovieExtApi;
  const params = new URLSearchParams(window.location.search);
  const lang = params.get('lang') === 'en' ? 'en' : 'fa';
  const isFa = lang === 'fa';

  document.documentElement.lang = lang;
  document.documentElement.dir = isFa ? 'rtl' : 'ltr';
  document.getElementById('pageTitle').textContent = isFa ? 'تازه‌های فیری مووی' : 'FreeMovie New Releases';
  document.getElementById('backButton').textContent = isFa ? 'بستن' : 'Close';
  document.getElementById('moviesHeading').textContent = isFa ? 'فیلم‌های جدید' : 'New Movies';
  document.getElementById('tvHeading').textContent = isFa ? 'سریال‌های جدید' : 'New TV Shows';
  document.getElementById('animHeading').textContent = isFa ? 'انیمیشن‌های جدید' : 'New Animations';

  function renderSection(containerId, items, type) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    if (!items || !items.length) {
      container.innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${isFa ? 'اطلاعات در دسترس نیست.' : 'Data not available.'}</p>`;
      return;
    }
    items.forEach((item) => {
      const title = item.title || item.name || 'Untitled';
      const year = (item.release_date || item.first_air_date || '').slice(0, 4);
      const img = api.posterUrl(item.poster_path, 'w300');
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        ${img ? `<img src="${api.escapeHtml(img)}" alt="${api.escapeHtml(title)}" loading="lazy">` : ''}
        <div class="card-body">
          <div class="card-title">${api.escapeHtml(title)}</div>
          <div class="card-meta"><span>${api.escapeHtml(year)}</span></div>
        </div>
      `;
      card.addEventListener('click', () => {
        chrome.runtime.sendMessage({ action: 'openDetailsPage', id: item.id, type, lang });
      });
      container.appendChild(card);
    });
  }

  async function loadAll() {
    const loadingText = isFa ? 'در حال بارگذاری...' : 'Loading...';
    ['new-movies', 'new-tv', 'new-animations'].forEach((id) => {
      document.getElementById(id).innerHTML = `<p class="muted" style="grid-column: 1 / -1; text-align: center;">${loadingText}</p>`;
    });

    const [movies, tv, anims] = await Promise.all([
      api.getNowPlaying(lang).catch(() => []),
      api.getOnTheAir(lang).catch(() => []),
      api.getLatestAnimations(lang).catch(() => [])
    ]);

    renderSection('new-movies', movies.slice(0, 15), 'movie');
    renderSection('new-tv', tv.slice(0, 15), 'tv');
    renderSection('new-animations', anims.slice(0, 15), 'movie');
  }

  document.getElementById('backButton').addEventListener('click', () => window.close());
  loadAll();
})();

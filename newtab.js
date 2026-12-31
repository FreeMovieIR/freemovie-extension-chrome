(function () {
  'use strict';

  const api = window.FreeMovieExtApi;
  let currentLang = 'fa';

  function isFa() {
    return currentLang === 'fa';
  }

  function applyLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'fa';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = isFa() ? 'rtl' : 'ltr';
    document.getElementById('brandTitle').textContent = isFa() ? 'فیری مووی' : 'FreeMovie';
    document.getElementById('searchInput').placeholder = isFa()
      ? 'جستجوی فیلم/سریال یا جستجو در گوگل...'
      : 'Search movie/series or Google...';
    document.getElementById('fmSearchBtn').textContent = isFa() ? 'فیری مووی' : 'FreeMovie';
    document.getElementById('searchHeading').textContent = isFa() ? 'نتایج جستجو' : 'Search Results';
    document.getElementById('clearSearchBtn').textContent = isFa() ? 'پاک کردن' : 'Clear';
    document.getElementById('moviesHeading').textContent = isFa() ? 'جدیدترین فیلم‌ها' : 'Latest Movies';
    document.getElementById('tvHeading').textContent = isFa() ? 'جدیدترین سریال‌ها' : 'Latest TV Shows';
    document.getElementById('animHeading').textContent = isFa() ? 'جدیدترین انیمیشن‌ها' : 'Latest Animations';
  }

  function updateClock() {
    const now = new Date();
    document.getElementById('clock').textContent = now.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  function renderCards(containerId, items, fallbackType) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    if (!items || !items.length) {
      container.innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${isFa() ? 'اطلاعات در دسترس نیست.' : 'Data not available.'}</p>`;
      return;
    }

    items.forEach((item) => {
      const type = item.media_type || fallbackType || 'movie';
      const title = api.englishTitle ? api.englishTitle(item) : (item.original_title || item.original_name || item.title || item.name || 'Untitled');
      const year = (item.release_date || item.first_air_date || '').slice(0, 4);
      const posterPath = api.englishPosterPath ? api.englishPosterPath(item) : item.poster_path;
      const img = api.posterUrl(posterPath, 'w300');
      const card = document.createElement('div');
      card.className = 'card';
      card.innerHTML = `
        ${img ? `<img src="${api.escapeHtml(img)}" alt="${api.escapeHtml(title)}" loading="lazy">` : ''}
        <div class="card-body">
          <div class="card-title" dir="ltr">${api.escapeHtml(title)}</div>
          <div class="card-meta"><span>${api.escapeHtml(year)}</span></div>
        </div>
      `;
      card.addEventListener('click', () => {
        window.open(`details.html?id=${encodeURIComponent(item.id)}&type=${encodeURIComponent(type)}&lang=${encodeURIComponent(currentLang)}`, '_blank');
      });
      container.appendChild(card);
    });
  }

  async function loadLatest() {
    const [movies, tv, anims] = await Promise.all([
      api.getNowPlaying(currentLang).catch(() => []),
      api.getOnTheAir(currentLang).catch(() => []),
      api.getLatestAnimations(currentLang).catch(() => [])
    ]);
    renderCards('latest-movies', movies.slice(0, 12), 'movie');
    renderCards('latest-tv', tv.slice(0, 12), 'tv');
    renderCards('latest-animations', anims.slice(0, 12), 'movie');
  }

  document.getElementById('searchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;
    document.getElementById('searchSection').classList.remove('hidden');
    document.getElementById('search-results').innerHTML = `<p class="muted" style="grid-column: 1 / -1;">${isFa() ? 'در حال جستجو...' : 'Searching...'}</p>`;
    try {
      const results = await api.searchMulti(query, currentLang);
      renderCards('search-results', results.slice(0, 12));
    } catch {
      document.getElementById('search-results').innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${isFa() ? 'خطا در جستجو.' : 'Search failed.'}</p>`;
    }
  });

  document.getElementById('googleSearchBtn').addEventListener('click', () => {
    const query = document.getElementById('searchInput').value.trim();
    if (query) {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
    }
  });

  document.getElementById('clearSearchBtn').addEventListener('click', () => {
    document.getElementById('searchSection').classList.add('hidden');
    document.getElementById('searchInput').value = '';
  });

  chrome.storage.local.get('userLang', (result) => {
    applyLang(result.userLang || 'fa');
    loadLatest();
  });

  setInterval(updateClock, 1000);
  updateClock();
})();

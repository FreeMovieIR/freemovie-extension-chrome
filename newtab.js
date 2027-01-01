(function () {
  'use strict';

  const api = window.FreeMovieExtApi;
  let currentLang = 'fa';
  let newTabEnabled = true;
  let searchMode = 'freemovie';
  let activeTab = 'movies';
  const cache = { movies: null, tv: null, animations: null };

  const I18N = {
    fa: {
      dir: 'rtl',
      title: 'FreeMovie — تب جدید',
      brand: 'تب جدید فیری مووی',
      qlWeb: 'وب‌سایت',
      qlReleases: 'تازه‌ها',
      qlTv: 'اپ تلویزیون',
      qlGithub: 'گیت‌هاب',
      modeFm: 'فیری مووی',
      modeGoogle: 'گوگل',
      placeholderFm: 'جستجوی فیلم، سریال یا انیمیشن...',
      placeholderGoogle: 'جستجو در گوگل...',
      searchBtn: 'جستجو',
      searchHeading: 'نتایج جستجو',
      back: 'بازگشت',
      freshHeading: 'تازه‌های سینما و سریال',
      tabMovies: 'فیلم‌ها',
      tabTv: 'سریال‌ها',
      tabAnim: 'انیمیشن',
      loading: 'در حال بارگذاری...',
      noData: 'اطلاعات در دسترس نیست.',
      searchErr: 'خطا در جستجو.',
      ntDisable: 'غیرفعال کردن تب جدید',
      ntEnable: 'نمایش در تب جدید'
    },
    en: {
      dir: 'ltr',
      title: 'FreeMovie — New Tab',
      brand: 'FreeMovie New Tab',
      qlWeb: 'Web Catalog',
      qlReleases: 'New Releases',
      qlTv: 'Android TV',
      qlGithub: 'GitHub',
      modeFm: 'FreeMovie',
      modeGoogle: 'Google',
      placeholderFm: 'Search movies, series, or anime...',
      placeholderGoogle: 'Search Google...',
      searchBtn: 'Search',
      searchHeading: 'Search Results',
      back: 'Back',
      freshHeading: 'Fresh Releases',
      tabMovies: 'Movies',
      tabTv: 'Series',
      tabAnim: 'Animation',
      loading: 'Loading...',
      noData: 'Data not available.',
      searchErr: 'Search failed.',
      ntDisable: 'Disable New Tab',
      ntEnable: 'Enable on New Tab'
    }
  };

  function t(key) {
    return (I18N[currentLang] || I18N.fa)[key] || key;
  }

  function updateClockAndDate() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    document.getElementById('clock').textContent = `${hh}:${mm}`;
    try {
      const locale = currentLang === 'fa' ? 'fa-IR' : 'en-US';
      const formatted = new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }).format(now);
      document.getElementById('dateText').textContent = formatted;
    } catch {
      document.getElementById('dateText').textContent = now.toDateString();
    }
  }

  function applySearchMode(mode) {
    searchMode = mode === 'google' ? 'google' : 'freemovie';
    document.getElementById('modeFmBtn').classList.toggle('active', searchMode === 'freemovie');
    document.getElementById('modeGoogleBtn').classList.toggle('active', searchMode === 'google');
    document.getElementById('searchInput').placeholder = searchMode === 'google'
      ? t('placeholderGoogle')
      : t('placeholderFm');
  }

  function applyLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'fa';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = t('dir');
    document.title = t('title');
    document.getElementById('ntLangFa').classList.toggle('active', currentLang === 'fa');
    document.getElementById('ntLangEn').classList.toggle('active', currentLang === 'en');
    document.getElementById('brandTitle').textContent = t('brand');
    document.getElementById('qlWeb').textContent = t('qlWeb');
    document.getElementById('qlReleases').textContent = t('qlReleases');
    document.getElementById('qlTv').textContent = t('qlTv');
    document.getElementById('qlGithub').textContent = t('qlGithub');
    document.getElementById('modeFmBtn').textContent = t('modeFm');
    document.getElementById('modeGoogleBtn').textContent = t('modeGoogle');
    document.getElementById('searchSubmitBtn').textContent = t('searchBtn');
    document.getElementById('searchHeading').textContent = t('searchHeading');
    document.getElementById('clearSearchBtn').textContent = t('back');
    document.getElementById('freshHeading').textContent = t('freshHeading');
    document.getElementById('tabMovies').textContent = t('tabMovies');
    document.getElementById('tabTv').textContent = t('tabTv');
    document.getElementById('tabAnim').textContent = t('tabAnim');
    updateNewTabToggleLabel();
    applySearchMode(searchMode);
    updateClockAndDate();
  }

  function updateNewTabToggleLabel() {
    const btn = document.getElementById('ntToggleBtn');
    if (!btn) return;
    btn.textContent = newTabEnabled ? t('ntDisable') : t('ntEnable');
    btn.classList.toggle('is-disabled-mode', !newTabEnabled);
  }

  function renderCards(container, items, fallbackType) {
    container.innerHTML = '';
    if (!items || !items.length) {
      container.innerHTML = `<p class="muted" style="grid-column: 1 / -1; text-align: center; padding: 24px 0;">${api.escapeHtml(t('noData'))}</p>`;
      return;
    }

    items.forEach((item) => {
      const type = item.media_type || fallbackType || 'movie';
      const title = api.englishTitle ? api.englishTitle(item) : (item.original_title || item.original_name || item.title || item.name || 'Untitled');
      const year = (item.release_date || item.first_air_date || '').slice(0, 4);
      const rating = item.vote_average ? Number(item.vote_average).toFixed(1) : '';
      const meta = [year, rating ? `★ ${rating}` : ''].filter(Boolean).join(' · ');
      const posterPath = api.englishPosterPath ? api.englishPosterPath(item) : item.poster_path;
      const img = api.posterUrl(posterPath, 'w300');

      const card = document.createElement('div');
      card.className = 'nt-card';
      card.innerHTML = `
        <div class="nt-art">
          ${img ? `<img src="${api.escapeHtml(img)}" alt="${api.escapeHtml(title)}" loading="lazy">` : ''}
          ${rating ? `<span class="nt-qbadge" dir="ltr">★ ${api.escapeHtml(rating)}</span>` : ''}
        </div>
        <div class="nt-cm">
          <div class="nt-ct" dir="ltr">${api.escapeHtml(title)}</div>
          <div class="nt-cs" dir="ltr">${api.escapeHtml(meta || year)}</div>
        </div>
      `;
      card.addEventListener('click', () => {
        window.open(`details.html?id=${encodeURIComponent(item.id)}&type=${encodeURIComponent(type)}&lang=${encodeURIComponent(currentLang)}`, '_blank');
      });
      container.appendChild(card);
    });
  }

  async function loadTab(tab) {
    activeTab = tab;
    document.querySelectorAll('.nt-tab[data-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });

    const container = document.getElementById('fresh-grid');
    const fallbackType = tab === 'tv' ? 'tv' : 'movie';

    if (cache[tab]) {
      renderCards(container, cache[tab].slice(0, 12), fallbackType);
      return;
    }

    container.innerHTML = `<p class="muted" style="grid-column: 1 / -1; text-align: center; padding: 24px 0;">${api.escapeHtml(t('loading'))}</p>`;
    try {
      let results = [];
      if (tab === 'movies') results = await api.getNowPlaying();
      else if (tab === 'tv') results = await api.getOnTheAir();
      else results = await api.getLatestAnimations();
      cache[tab] = results;
      if (activeTab === tab) {
        renderCards(container, results.slice(0, 12), fallbackType);
      }
    } catch {
      if (activeTab === tab) {
        container.innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${api.escapeHtml(t('noData'))}</p>`;
      }
    }
  }

  document.getElementById('modeFmBtn').addEventListener('click', () => applySearchMode('freemovie'));
  document.getElementById('modeGoogleBtn').addEventListener('click', () => applySearchMode('google'));

  document.getElementById('searchForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = document.getElementById('searchInput').value.trim();
    if (!query) return;

    if (searchMode === 'google') {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(query)}`, '_blank', 'noopener,noreferrer');
      return;
    }

    document.getElementById('freshSection').classList.add('hidden');
    document.getElementById('searchSection').classList.remove('hidden');
    const container = document.getElementById('search-results');
    container.innerHTML = `<p class="muted" style="grid-column: 1 / -1; text-align: center; padding: 24px 0;">${api.escapeHtml(t('loading'))}</p>`;
    try {
      const results = await api.searchMulti(query);
      renderCards(container, results.slice(0, 12));
    } catch {
      container.innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${api.escapeHtml(t('searchErr'))}</p>`;
    }
  });

  document.getElementById('clearSearchBtn').addEventListener('click', () => {
    document.getElementById('searchSection').classList.add('hidden');
    document.getElementById('freshSection').classList.remove('hidden');
    document.getElementById('searchInput').value = '';
  });

  document.querySelectorAll('.nt-tab[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => loadTab(btn.dataset.tab));
  });

  document.getElementById('qlReleases').addEventListener('click', () => {
    window.open(`new_releases.html?lang=${encodeURIComponent(currentLang)}`, '_blank');
  });

  function switchLang(lang) {
    const next = lang === 'en' ? 'en' : 'fa';
    if (next === currentLang) return;
    chrome.storage.local.set({ userLang: next }, () => applyLang(next));
  }

  document.getElementById('ntLangFa').addEventListener('click', () => switchLang('fa'));
  document.getElementById('ntLangEn').addEventListener('click', () => switchLang('en'));

  const ntToggleBtn = document.getElementById('ntToggleBtn');
  if (ntToggleBtn) {
    ntToggleBtn.addEventListener('click', () => {
      const next = !newTabEnabled;
      chrome.storage.local.set({ newTabEnabled: next }, () => {
        newTabEnabled = next;
        updateNewTabToggleLabel();
      });
    });
  }

  chrome.storage.local.get(['userLang', 'newTabEnabled'], (res) => {
    newTabEnabled = !res || res.newTabEnabled !== false;
    applyLang(res && res.userLang === 'en' ? 'en' : 'fa');
    setInterval(updateClockAndDate, 15000);
    loadTab('movies');
  });
})();

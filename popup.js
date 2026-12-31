(function () {
  'use strict';

  const api = window.FreeMovieExtApi;
  let currentLang = 'fa';
  let detectedTabTitle = '';
  let detectedSiteMedia = null;

  const I18N = {
    fa: {
      dir: 'rtl',
      brand: 'فیری مووی',
      searchPlaceholder: 'نام فیلم یا سریال را جستجو کنید...',
      searchBtn: 'جستجو',
      tabExtractBtn: 'یافتن لینک',
      resultsHeading: 'نتایج جستجو',
      clearBtn: 'بازگشت',
      latestHeading: 'جدیدترین فیلم‌ها',
      viewAll: 'مشاهده همه تازه‌ها',
      loading: 'در حال بارگذاری...',
      noData: 'خطا در دریافت اطلاعات.',
      noResults: 'نتیجه‌ای یافت نشد.',
      movie: 'فیلم',
      tv: 'سریال'
    },
    en: {
      dir: 'ltr',
      brand: 'FreeMovie',
      searchPlaceholder: 'Search movie or TV series...',
      searchBtn: 'Search',
      tabExtractBtn: 'Find links',
      resultsHeading: 'Search Results',
      clearBtn: 'Back',
      latestHeading: 'Latest Movies',
      viewAll: 'View All New Releases',
      loading: 'Loading...',
      noData: 'Failed to load data.',
      noResults: 'No results found.',
      movie: 'Movie',
      tv: 'Series'
    }
  };

  function t(key) {
    return (I18N[currentLang] || I18N.fa)[key] || key;
  }

  function applyLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'fa';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = t('dir');
    document.getElementById('langSwitch').value = currentLang;
    document.getElementById('brandName').textContent = t('brand');
    document.getElementById('searchInput').placeholder = t('searchPlaceholder');
    document.getElementById('searchBtn').textContent = t('searchBtn');
    document.getElementById('extractBtn').textContent = t('tabExtractBtn');
    document.getElementById('resultsHeading').textContent = t('resultsHeading');
    document.getElementById('clearSearchBtn').textContent = t('clearBtn');
    document.getElementById('latestHeading').textContent = t('latestHeading');
    document.getElementById('viewAllButton').textContent = t('viewAll');
  }

  function renderCards(container, items, fallbackType) {
    container.innerHTML = '';
    if (!items || !items.length) {
      container.innerHTML = `<p class="muted" style="grid-column: 1 / -1; text-align: center;">${api.escapeHtml(t('noResults'))}</p>`;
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
          <div class="card-meta">
            <span>${api.escapeHtml(type === 'tv' ? t('tv') : t('movie'))}</span>
            <span>${api.escapeHtml(year)}</span>
          </div>
        </div>
      `;
      card.addEventListener('click', () => {
        chrome.runtime.sendMessage({
          action: 'openDetailsPage',
          id: item.id,
          type,
          lang: currentLang
        });
      });
      container.appendChild(card);
    });
  }

  async function loadLatest() {
    const container = document.getElementById('movies');
    container.innerHTML = `<p class="muted" style="grid-column: 1 / -1; text-align: center;">${api.escapeHtml(t('loading'))}</p>`;
    try {
      const results = await api.getNowPlaying(currentLang);
      renderCards(container, results.slice(0, 6), 'movie');
    } catch {
      container.innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${api.escapeHtml(t('noData'))}</p>`;
    }
  }

  async function runSearch(query) {
    const cleaned = String(query || '').trim();
    if (!cleaned) return;
    document.getElementById('searchInput').value = cleaned;
    document.getElementById('latestSection').classList.add('hidden');
    document.getElementById('resultsSection').classList.remove('hidden');

    const container = document.getElementById('searchResults');
    container.innerHTML = `<p class="muted" style="grid-column: 1 / -1; text-align: center;">${api.escapeHtml(t('loading'))}</p>`;

    try {
      const results = await api.searchMulti(cleaned, currentLang);
      renderCards(container, results.slice(0, 10));
    } catch {
      container.innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${api.escapeHtml(t('noData'))}</p>`;
    }
  }

  function showTabBanner(label) {
    document.getElementById('tabTitleText').textContent = label;
    document.getElementById('tabBanner').classList.remove('hidden');
  }

  function detectActiveTabTitle() {
    if (!chrome.tabs || !chrome.tabs.query) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || /^chrome|^edge|^about:/i.test(tab.url || '')) return;

      // Ask content-sites.js first on supported movie/series sites
      if (tab.id && chrome.tabs.sendMessage) {
        chrome.tabs.sendMessage(tab.id, { action: 'getDetectedMedia' }, (res) => {
          if (!chrome.runtime.lastError && res && res.ok && res.data) {
            detectedSiteMedia = res.data;
            const label = res.data.originalTitle || res.data.title || res.data.imdbId;
            if (label) {
              detectedTabTitle = label;
              showTabBanner(label);
              return;
            }
          }
          // Fallback to tab title cleanup on any other site
          if (tab.title) {
            const cleaned = api.cleanPageTitle(tab.title);
            if (cleaned && cleaned.length >= 2 && cleaned.length <= 90) {
              detectedTabTitle = cleaned;
              showTabBanner(cleaned);
            }
          }
        });
        return;
      }

      if (tab.title) {
        const cleaned = api.cleanPageTitle(tab.title);
        if (cleaned && cleaned.length >= 2 && cleaned.length <= 90) {
          detectedTabTitle = cleaned;
          showTabBanner(cleaned);
        }
      }
    });
  }

  document.getElementById('searchForm').addEventListener('submit', (e) => {
    e.preventDefault();
    runSearch(document.getElementById('searchInput').value);
  });

  document.getElementById('extractBtn').addEventListener('click', () => {
    if (detectedSiteMedia) {
      const btn = document.getElementById('extractBtn');
      const prev = btn.textContent;
      btn.textContent = '...';
      api.resolveMedia({ ...detectedSiteMedia, lang: currentLang })
        .then((resolved) => {
          btn.textContent = prev;
          if (resolved && resolved.id) {
            chrome.runtime.sendMessage({
              action: 'openDetailsPage',
              id: resolved.id,
              type: resolved.type,
              lang: currentLang
            });
          } else if (detectedTabTitle) {
            runSearch(detectedTabTitle);
          }
        })
        .catch(() => {
          btn.textContent = prev;
          if (detectedTabTitle) runSearch(detectedTabTitle);
        });
      return;
    }
    if (detectedTabTitle) runSearch(detectedTabTitle);
  });

  document.getElementById('clearSearchBtn').addEventListener('click', () => {
    document.getElementById('resultsSection').classList.add('hidden');
    document.getElementById('latestSection').classList.remove('hidden');
    document.getElementById('searchInput').value = '';
  });

  document.getElementById('viewAllButton').addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'openNewReleasesPage', lang: currentLang });
  });

  document.getElementById('langSwitch').addEventListener('change', (e) => {
    const lang = e.target.value;
    chrome.storage.local.set({ userLang: lang }, () => {
      applyLang(lang);
      loadLatest();
    });
  });

  document.getElementById('saveLanguage').addEventListener('click', () => {
    const lang = document.getElementById('language').value;
    chrome.storage.local.set({ userLang: lang }, () => {
      document.getElementById('language-selection').classList.add('hidden');
      applyLang(lang);
      loadLatest();
      detectActiveTabTitle();
    });
  });

  chrome.storage.local.get('userLang', (result) => {
    const lang = result.userLang === 'en' ? 'en' : 'fa';
    applyLang(lang);
    loadLatest();
    detectActiveTabTitle();
  });
})();

(function () {
  'use strict';

  const api = window.FreeMovieExtApi;
  let currentLang = 'fa';
  let detectedTabTitle = '';
  let detectedSiteMedia = null;
  let resolvedTabUrl = 'https://freemovieir.github.io';

  const I18N = {
    fa: {
      dir: 'rtl',
      brand: 'فیری مووی',
      detStatus: 'تشخیص در تب فعال',
      detSites: '۱۴۱ سایت',
      tabExtractBtn: 'دریافت لینک‌های مستقیم',
      openSiteBtn: 'مشاهده در سایت',
      searchPlaceholder: 'جستجوی فیلم یا سریال...',
      searchBtn: 'جستجو',
      resultsHeading: 'نتایج جستجو',
      clearBtn: 'بازگشت',
      latestHeading: 'جدیدترین فیلم‌ها',
      seeAll: 'مشاهده همه',
      viewAll: 'تازه‌ها',
      webCatalog: 'وب‌سایت',
      newTab: 'تب جدید',
      syncNote: 'همگام با freemovieir.github.io',
      loading: 'در حال بارگذاری...',
      updateAvail: 'نسخه جدید {v} آماده است',
      updateBtn: 'دانلود',
      noData: 'خطا در دریافت اطلاعات.',
      noResults: 'نتیجه‌ای یافت نشد.',
      movie: 'MOVIE',
      tv: 'SERIES'
    },
    en: {
      dir: 'ltr',
      brand: 'FreeMovie',
      detStatus: 'Detected on Active Tab',
      detSites: 'IMDb · 141 Sites',
      tabExtractBtn: 'Get Direct Links',
      openSiteBtn: 'Open Site',
      searchPlaceholder: 'Search movie or series...',
      searchBtn: 'Find',
      resultsHeading: 'Search Results',
      clearBtn: 'Back',
      latestHeading: 'Latest Releases',
      seeAll: 'See all',
      viewAll: 'New Releases',
      webCatalog: 'Web Catalog',
      newTab: 'New Tab',
      syncNote: 'Synced with freemovieir.github.io',
      loading: 'Loading...',
      updateAvail: 'New version {v} available',
      updateBtn: 'Download',
      noData: 'Failed to load data.',
      noResults: 'No results found.',
      movie: 'MOVIE',
      tv: 'SERIES'
    }
  };

  function t(key) {
    return (I18N[currentLang] || I18N.fa)[key] || key;
  }

  function applyLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'fa';
    document.documentElement.lang = currentLang;
    document.documentElement.dir = t('dir');
    document.getElementById('langFaBtn').classList.toggle('active', currentLang === 'fa');
    document.getElementById('langEnBtn').classList.toggle('active', currentLang === 'en');
    document.getElementById('brandName').textContent = t('brand');
    document.getElementById('detStatusText').textContent = t('detStatus');
    document.getElementById('detSitesText').textContent = t('detSites');
    document.getElementById('extractBtn').textContent = t('tabExtractBtn');
    document.getElementById('openSiteBtn').textContent = t('openSiteBtn');
    document.getElementById('searchInput').placeholder = t('searchPlaceholder');
    document.getElementById('searchBtn').textContent = t('searchBtn');
    document.getElementById('resultsHeading').textContent = t('resultsHeading');
    document.getElementById('clearSearchBtn').textContent = t('clearBtn');
    document.getElementById('latestHeading').textContent = t('latestHeading');
    document.getElementById('seeAllTopBtn').textContent = t('seeAll');
    document.getElementById('viewAllButton').textContent = t('viewAll');
    document.getElementById('footerWebLink').textContent = t('webCatalog');
    document.getElementById('footerNewTabBtn').textContent = t('newTab');
    document.getElementById('popupSyncNote').textContent = t('syncNote');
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
      const rating = item.vote_average ? `${Number(item.vote_average).toFixed(1)}` : '';
      const badge = rating ? `★ ${rating}` : (type === 'tv' ? t('tv') : t('movie'));
      const posterPath = api.englishPosterPath ? api.englishPosterPath(item) : item.poster_path;
      const img = api.posterUrl(posterPath, 'w300');
      const card = document.createElement('div');
      card.className = 'fm-pop-card';
      card.innerHTML = `
        <div class="fm-pop-art">
          ${img ? `<img src="${api.escapeHtml(img)}" alt="${api.escapeHtml(title)}" loading="lazy">` : ''}
          <span class="fm-pop-qbadge">${api.escapeHtml(badge)}</span>
        </div>
        <div class="fm-pop-ct">${api.escapeHtml(title)}</div>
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
      const results = await api.getNowPlaying();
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
      const results = await api.searchMulti(cleaned);
      renderCards(container, results.slice(0, 9));
    } catch {
      container.innerHTML = `<p class="error-text" style="grid-column: 1 / -1;">${api.escapeHtml(t('noData'))}</p>`;
    }
  }

  function showTabBanner(label, metaParts, posterPath, siteUrl) {
    document.getElementById('tabTitleText').textContent = label;
    document.getElementById('detMetaText').textContent = (metaParts || []).filter(Boolean).join(' · ');
    if (siteUrl) resolvedTabUrl = siteUrl;
    const posterImg = document.getElementById('detPoster');
    const fallback = document.getElementById('detPosterFallback');
    if (posterPath) {
      posterImg.src = api.posterUrl(posterPath, 'w185');
      posterImg.alt = label;
      posterImg.classList.remove('hidden');
      fallback.classList.add('hidden');
    }
    document.getElementById('tabBanner').classList.remove('hidden');
  }

  function detectActiveTabTitle() {
    if (!chrome.tabs || !chrome.tabs.query) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || /^chrome|^edge|^about:|^moz-extension:|^firefox:/i.test(tab.url || '')) return;

      if (tab.id && chrome.tabs.sendMessage) {
        chrome.tabs.sendMessage(tab.id, { action: 'getDetectedMedia' }, (res) => {
          if (!chrome.runtime.lastError && res && res.ok && res.data) {
            detectedSiteMedia = res.data;
            const label = res.data.originalTitle || res.data.title || res.data.imdbId;
            if (label) {
              detectedTabTitle = label;
              const meta = [res.data.year, res.data.type === 'tv' ? 'Series' : 'Movie', res.data.imdbId];
              showTabBanner(label, meta, '', '');
              // Enrich card with English poster & rating in background
              api.resolveMedia({ ...res.data, lang: currentLang })
                .then((resolved) => {
                  if (!resolved || !resolved.details) return;
                  const d = resolved.details;
                  const enTitle = api.englishTitle ? api.englishTitle(d) : label;
                  const year = (d.release_date || d.first_air_date || res.data.year || '').slice(0, 4);
                  const rating = d.vote_average ? `${Number(d.vote_average).toFixed(1)} / 10` : '';
                  const posterPath = api.englishPosterPath ? api.englishPosterPath(d) : d.poster_path;
                  const siteUrl = api.getSitePageUrl({ type: resolved.type, id: resolved.id });
                  showTabBanner(enTitle, [year, resolved.type === 'tv' ? 'Series' : 'Movie', rating], posterPath, siteUrl);
                })
                .catch(() => {});
              return;
            }
          }
          if (tab.title) {
            const cleaned = api.cleanPageTitle(tab.title);
            if (cleaned && cleaned.length >= 2 && cleaned.length <= 90) {
              detectedTabTitle = cleaned;
              showTabBanner(cleaned, ['Web Page'], '', '');
            }
          }
        });
        return;
      }

      if (tab.title) {
        const cleaned = api.cleanPageTitle(tab.title);
        if (cleaned && cleaned.length >= 2 && cleaned.length <= 90) {
          detectedTabTitle = cleaned;
          showTabBanner(cleaned, ['Web Page'], '', '');
        }
      }
    });
  }

  function setLanguage(lang) {
    const next = lang === 'en' ? 'en' : 'fa';
    if (next === currentLang) return;
    chrome.storage.local.set({ userLang: next }, () => {
      applyLang(next);
    });
  }

  document.getElementById('langFaBtn').addEventListener('click', () => setLanguage('fa'));
  document.getElementById('langEnBtn').addEventListener('click', () => setLanguage('en'));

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

  document.getElementById('openSiteBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: resolvedTabUrl });
  });

  document.getElementById('clearSearchBtn').addEventListener('click', () => {
    document.getElementById('resultsSection').classList.add('hidden');
    document.getElementById('latestSection').classList.remove('hidden');
    document.getElementById('searchInput').value = '';
  });

  const openReleases = () => chrome.runtime.sendMessage({ action: 'openNewReleasesPage', lang: currentLang });
  document.getElementById('viewAllButton').addEventListener('click', openReleases);
  document.getElementById('seeAllTopBtn').addEventListener('click', openReleases);

  document.getElementById('footerNewTabBtn').addEventListener('click', () => {
    chrome.tabs.create({ url: chrome.runtime.getURL('newtab.html') });
  });

  function renderUpdateBanner() {
    chrome.storage.local.get('updateInfo', (res) => {
      const info = res && res.updateInfo;
      const banner = document.getElementById('updateBanner');
      if (!banner || !info || !info.hasUpdate) return;
      document.getElementById('updateBannerText').textContent = t('updateAvail').replace('{v}', info.latestTag || `v${info.latestVersion}`);
      document.getElementById('updateBannerAction').textContent = t('updateBtn');
      banner.href = info.downloadUrl || info.releaseUrl;
      banner.classList.remove('hidden');
    });
  }

  chrome.storage.local.get('userLang', (result) => {
    const lang = result.userLang === 'en' ? 'en' : 'fa';
    applyLang(lang);
    loadLatest();
    detectActiveTabTitle();
    renderUpdateBanner();
  });
})();

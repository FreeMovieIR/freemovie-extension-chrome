(function () {
  'use strict';

  const api = window.FreeMovieExtApi;
  let currentLang = 'fa';
  let newTabEnabled = true;
  let detectedTabTitle = '';
  let detectedSiteMedia = null;
  let resolvedTabUrl = 'https://freemovieir.github.io';

  const I18N = {
    fa: {
      dir: 'rtl',
      brand: 'فیری مووی',
      detStatus: 'تشخیص در تب فعال',
      detSites: '۱۴۲ سایت',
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
      settingsBtnTitle: 'تنظیمات',
      settingsTitle: 'تنظیمات افزونه',
      settingsDone: 'بستن',
      newTabSettingLabel: 'صفحه تب جدید فیری مووی',
      newTabSettingDesc: 'نمایش فیری مووی هنگام باز کردن تب جدید (پیش‌فرض فعال است).',
      newTabStatusOn: 'فعال — هر زمان می‌توانید برای بازگشت به تب پیش‌فرض مرورگر خاموش کنید',
      newTabStatusOff: 'غیرفعال — تب جدید با صفحه پیش‌فرض مرورگر باز می‌شود',
      newTabSettingHint: 'در صورت غیرفعال بودن، تب جدید مرورگر بدون تغییر باز می‌شود. همچنان می‌توانید از دکمه تب جدید در پایین پاپ‌آپ استفاده کنید.',
      movie: 'MOVIE',
      tv: 'SERIES'
    },
    en: {
      dir: 'ltr',
      brand: 'FreeMovie',
      detStatus: 'Detected on Active Tab',
      detSites: 'IMDb · 142 Sites',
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
      settingsBtnTitle: 'Settings',
      settingsTitle: 'Extension Settings',
      settingsDone: 'Done',
      newTabSettingLabel: 'FreeMovie New Tab Page',
      newTabSettingDesc: 'Show FreeMovie when opening a new browser tab (enabled by default).',
      newTabStatusOn: 'Active — disable anytime to restore your browser default New Tab',
      newTabStatusOff: 'Disabled — opening a new tab uses your browser default',
      newTabSettingHint: 'When disabled, opening a new tab keeps your native browser New Tab page untouched. You can still open FreeMovie New Tab from the footer button below.',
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
    const settingsBtn = document.getElementById('settingsToggleBtn');
    if (settingsBtn) {
      settingsBtn.title = t('settingsBtnTitle');
      settingsBtn.setAttribute('aria-label', t('settingsBtnTitle'));
    }
    document.getElementById('settingsTitle').textContent = t('settingsTitle');
    document.getElementById('settingsCloseBtn').textContent = t('settingsDone');
    document.getElementById('newTabSettingLabel').textContent = t('newTabSettingLabel');
    document.getElementById('newTabSettingDesc').textContent = t('newTabSettingDesc');
    document.getElementById('newTabSettingHint').textContent = t('newTabSettingHint');
    applyNewTabToggleUI(newTabEnabled);
  }

  function applyNewTabToggleUI(enabled) {
    newTabEnabled = enabled !== false;
    const toggle = document.getElementById('newTabToggle');
    const statusPill = document.getElementById('newTabStatusPill');
    const statusText = document.getElementById('newTabStatusText');
    if (toggle) {
      toggle.classList.toggle('is-on', newTabEnabled);
      toggle.setAttribute('aria-checked', newTabEnabled ? 'true' : 'false');
    }
    if (statusPill) {
      statusPill.classList.toggle('is-on', newTabEnabled);
    }
    if (statusText) {
      statusText.textContent = newTabEnabled ? t('newTabStatusOn') : t('newTabStatusOff');
    }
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

  function parseMediaFromUrl(rawUrl, rawTitle) {
    try {
      const u = new URL(String(rawUrl || ''));
      const path = u.pathname.replace(/\/+$/, '');
      if (!path || /^\/(page|category|tag|genre|genres|search|blog|news|contact|about|login|register|account)(\/|$)/i.test(path)) {
        return null;
      }
      const segments = path.split('/').filter(Boolean);
      const lastRaw = decodeURIComponent(segments[segments.length - 1] || '')
        .replace(/\.(html|php)$/i, '')
        .replace(/^(download-|film-|movie-|series-|serial-)/i, '');
      const slugText = lastRaw
        .replace(/[-_]+/g, ' ')
        .replace(/\b(19\d{2}|20[0-3]\d|farsi|dubbed|sub|subtitle|sansor|uncensored|bluray|web-dl|1080p|720p|480p)\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();

      const imdbMatch = String(rawUrl || '').match(/\/title\/(tt\d{5,10})/i);
      const imdbId = imdbMatch ? imdbMatch[1].toLowerCase() : '';
      const combined = `${path} ${rawTitle || ''}`;
      const type = /\/series|\/tv|\/serial|سریال|مینی\s*سریال|فصل\s*\d+|season\s*\d+/i.test(combined)
        ? 'tv'
        : (/\/movie|\/film|فیلم|انیمیشن/i.test(combined) ? 'movie' : '');
      const year = api.extractYear(lastRaw) || api.extractYear(rawTitle || '');
      const cleanedTitle = api.cleanPageTitle(rawTitle || '');
      const originalTitle = (api.extractEnglishSegment ? api.extractEnglishSegment(cleanedTitle) : '')
        || (api.extractEnglishSegment ? api.extractEnglishSegment(slugText) : '')
        || '';

      if (!imdbId && !originalTitle && !type && !year) return null;
      return {
        imdbId,
        title: cleanedTitle || originalTitle || slugText,
        originalTitle: originalTitle || cleanedTitle,
        year,
        type,
        pageUrl: rawUrl
      };
    } catch {
      return null;
    }
  }

  function applyDetectedMediaCard(media) {
    detectedSiteMedia = media;
    const label = media.originalTitle || media.title || media.imdbId;
    if (!label) return false;
    detectedTabTitle = label;
    const meta = [
      media.year,
      media.type === 'tv' ? 'Series' : (media.type === 'movie' ? 'Movie' : ''),
      media.imdbId
    ];
    showTabBanner(label, meta, '', '');
    // Enrich card with English poster & rating in background
    api.resolveMedia({ ...media, lang: currentLang })
      .then((resolved) => {
        if (!resolved || !resolved.details) return;
        const d = resolved.details;
        const enTitle = api.englishTitle ? api.englishTitle(d) : label;
        const year = (d.release_date || d.first_air_date || media.year || '').slice(0, 4);
        const rating = d.vote_average ? `${Number(d.vote_average).toFixed(1)} / 10` : '';
        const posterPath = api.englishPosterPath ? api.englishPosterPath(d) : d.poster_path;
        const siteUrl = api.getSitePageUrl({ type: resolved.type, id: resolved.id });
        showTabBanner(enTitle, [year, resolved.type === 'tv' ? 'Series' : 'Movie', rating], posterPath, siteUrl);
      })
      .catch(() => {});
    return true;
  }

  function detectActiveTabTitle() {
    if (!chrome.tabs || !chrome.tabs.query) return;
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs && tabs[0];
      if (!tab || /^chrome|^edge|^about:|^moz-extension:|^firefox:/i.test(tab.url || '')) return;

      const handleFallback = () => {
        const urlMedia = parseMediaFromUrl(tab.url, tab.title);
        if (urlMedia && applyDetectedMediaCard(urlMedia)) return;
        if (tab.title) {
          const cleaned = api.cleanPageTitle(tab.title);
          if (cleaned && cleaned.length >= 2 && cleaned.length <= 90) {
            detectedTabTitle = cleaned;
            showTabBanner(cleaned, ['Web Page'], '', '');
          }
        }
      };

      if (tab.id && chrome.tabs.sendMessage) {
        chrome.tabs.sendMessage(tab.id, { action: 'getDetectedMedia' }, (res) => {
          if (!chrome.runtime.lastError && res && res.ok && res.data && applyDetectedMediaCard(res.data)) {
            return;
          }
          handleFallback();
        });
        return;
      }

      handleFallback();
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

  function setSettingsOpen(open) {
    const panel = document.getElementById('settingsPanel');
    const btn = document.getElementById('settingsToggleBtn');
    const main = document.querySelector('.popup-main');
    if (!panel || !btn) return;
    panel.classList.toggle('hidden', !open);
    btn.classList.toggle('active', open);
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (main) main.classList.toggle('is-dimmed', open);
  }

  document.getElementById('settingsToggleBtn').addEventListener('click', () => {
    const panel = document.getElementById('settingsPanel');
    setSettingsOpen(panel.classList.contains('hidden'));
  });

  document.getElementById('settingsCloseBtn').addEventListener('click', () => {
    setSettingsOpen(false);
  });

  document.getElementById('newTabToggle').addEventListener('click', () => {
    const next = !newTabEnabled;
    chrome.storage.local.set({ newTabEnabled: next }, () => {
      applyNewTabToggleUI(next);
    });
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

  chrome.storage.local.get(['userLang', 'newTabEnabled'], (result) => {
    const lang = result.userLang === 'en' ? 'en' : 'fa';
    newTabEnabled = result.newTabEnabled !== false;
    applyLang(lang);
    loadLatest();
    detectActiveTabTitle();
    renderUpdateBanner();
  });
})();

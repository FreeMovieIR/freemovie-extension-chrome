(function () {
  'use strict';

  const HOST_ID = 'freemovie-ext-root';
  let currentUrl = location.href;
  let lastDetected = null;
  let shadowRoot = null;
  let panelOpen = false;
  let linksLoaded = false;

  const NOISE_RE = [
    /\s*[-|–—:]\s*(IMDb|Rotten Tomatoes|TMDb|The Movie Database|Metacritic|Letterboxd|Netflix|Prime Video|Disney\+|Max|Hulu|Apple TV\+?|Paramount\+|Peacock|Crunchyroll|MUBI|Zarfilm.*|زرفیلم.*|زر فیلم.*|Zhomis.*|ژومیس.*|DigiMoviez.*|دیجی موویز.*|Filmo.*|فیلمو.*|FilmParsi.*|فیلم پارسی.*|MovieSho.*|مووی شو.*|MovieLandz.*|مووی لندز.*|UpTVs.*|آپ تی وی.*|Filimo.*|فیلیمو.*|Namava.*|نماوا.*|Filmnet.*|فیلم‌?نت.*|Sheyda.*|شیدا.*|GapFilm.*|گپ‌?فیلم.*|Tamashakhoneh.*|تماشاخونه.*|Lenz.*|لنز.*|Telewebion.*|تلوبیون.*|Hashure.*|هاشور.*|30nama.*|۳۰نما.*|30نما.*|AvaMovie.*|آوامووی.*|AlmasMovie.*|الماس مووی.*|MoboMovies.*|موبوموویز.*|ValaMovie.*|والامووی.*|KingMovie.*|کینگ مووی.*|Film2Movie.*|فیلم تو مووی.*|Bia2Movies.*|بیا تو موویز.*|DonyayeSerial.*|دنیای سریال.*|NightMovie.*|نایت مووی.*|HexDownload.*|هگز دانلود.*|SalamDL.*|سلام دانلود.*|MovieKade.*|مووی کده.*|TinyMoviez.*|تاینی موویز.*|FazFilm.*|فازفیلم.*|FilmBan.*|فیلم‌?بان.*|TakMovie.*|تک مووی.*).*$/i,
    /\s*\|\s*.*$/,
    /^(\s*(دانلود|تماشای\s*آنلاین|مشاهده)\s+)?(فیلم|سریال|انیمیشن|مستند|مینی\s*سریال)\s+/i,
    /\s*((با|همراه\s*با)\s+)?(دانلود\s*(فیلم|سریال|انیمیشن)|تماشای\s*آنلاین|زیرنویس\s*(فارسی|چسبیده)|دوبله\s*فارسی|بدون\s*سانسور|با\s*لینک\s*مستقیم|لینک\s*مستقیم|کیفیت\s*(عالی|خوب|بالا)|نسخه\s*کامل|کامل\s*رایگان|فصل\s*\d+|قسمت\s*\d+).*$/i,
    /\s*\(\s*(?:TV Series|TV Mini Series|Movie|Film)?\s*\d{4}[^)]*\)\s*$/i,
    /\s*\b(1080p|720p|480p|2160p|4K|HDRip|BluRay|WEB-DL|WEBRip|x264|x265|HEVC)\b.*$/i
  ];

  function esc(val) {
    return String(val ?? '').replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function cleanTitle(raw) {
    let text = String(raw || '').trim();
    if (!text) return '';
    for (const re of NOISE_RE) {
      text = text.replace(re, '');
    }
    return text
      .replace(/\s+\b(19\d{2}|20[0-3]\d)\b\s*$/g, '')
      .replace(/^[\s\-–—:|]+|[\s\-–—:|]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractYear(raw) {
    const m = String(raw || '').match(/\b(19\d{2}|20[0-3]\d)\b/);
    return m ? m[1] : '';
  }

  function extractEnglishSegment(raw) {
    const cleaned = cleanTitle(raw);
    const match = cleaned.match(/[A-Za-z][A-Za-z0-9\s:'"&!.,?\-]+/);
    if (!match) return '';
    const candidate = match[0].replace(/\s+/g, ' ').trim();
    return candidate.length >= 2 ? candidate : '';
  }

  function extractImdbId() {
    // 0. Current page URL (e.g. imdb.com/title/tt...)
    const urlMatch = location.href.match(/\/title\/(tt\d{5,10})/i);
    if (urlMatch) return urlMatch[1].toLowerCase();

    // 1. Links to imdb.com/title/tt...
    const links = document.querySelectorAll('a[href*="imdb.com/title/tt"]');
    for (const a of links) {
      const m = (a.getAttribute('href') || '').match(/tt\d{5,10}/i);
      if (m) return m[0].toLowerCase();
    }
    // 2. Meta tags or inline data attributes
    const metaNodes = document.querySelectorAll('meta[content*="tt"], [data-imdb], [data-imdb-id]');
    for (const node of metaNodes) {
      const val = node.getAttribute('content') || node.getAttribute('data-imdb') || node.getAttribute('data-imdb-id') || '';
      const m = val.match(/\b(tt\d{6,10})\b/i);
      if (m) return m[1].toLowerCase();
    }
    // 3. JSON-LD
    const ldScripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const s of ldScripts) {
      const m = (s.textContent || '').match(/imdb\.com\/title\/(tt\d{5,10})/i);
      if (m) return m[1].toLowerCase();
    }
    return '';
  }

  function extractFromJsonLd() {
    const out = { title: '', originalTitle: '', year: '', type: '', imdbId: '' };
    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    for (const script of scripts) {
      try {
        const parsed = JSON.parse(script.textContent || '{}');
        const nodes = Array.isArray(parsed) ? parsed : (parsed['@graph'] || [parsed]);
        for (const node of nodes) {
          if (!node || typeof node !== 'object') continue;
          const t = String(node['@type'] || '').toLowerCase();
          if (t === 'movie' || t === 'tvseries' || t === 'tvminiseries') {
            out.type = t.includes('tv') ? 'tv' : 'movie';
            out.title = cleanTitle(node.name || '');
            out.originalTitle = cleanTitle(node.alternateName || node.name || '');
            out.year = extractYear(node.datePublished || node.startDate || '');
            const sameAs = Array.isArray(node.sameAs) ? node.sameAs.join(' ') : String(node.sameAs || '');
            const imdbMatch = sameAs.match(/tt\d{5,10}/i);
            if (imdbMatch) out.imdbId = imdbMatch[0].toLowerCase();
            return out;
          }
        }
      } catch {
        // ignore invalid JSON-LD
      }
    }
    return out;
  }

  function inferType(text) {
    const sample = `${location.pathname} ${text}`.toLowerCase();
    if (/\/series|\/tv|\/serial|سریال|مینی\s*سریال|فصل\s*\d+|season\s*\d+/i.test(sample)) {
      return 'tv';
    }
    if (/\/movie|\/film|فیلم|انیمیشن/i.test(sample)) {
      return 'movie';
    }
    return '';
  }

  function detectSlugTitle() {
    const path = location.pathname.replace(/\/+$/, '');
    const segments = path.split('/').filter(Boolean);
    if (!segments.length) return { title: '', year: '' };
    const last = decodeURIComponent(segments[segments.length - 1])
      .replace(/\.(html|php)$/i, '')
      .replace(/^(tt\d+|download-|film-|movie-|series-|serial-)/i, '');
    if (!last || last.length < 3 || /^\d+$/.test(last)) return { title: '', year: '' };
    const year = extractYear(last);
    const cleaned = last
      .replace(/[-_]+/g, ' ')
      .replace(/\b(19\d{2}|20[0-3]\d|farsi|dubbed|sub|subtitle|sansor|uncensored|bluray|web-dl|1080p|720p|480p)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    return { title: cleaned, year };
  }

  function detectMedia() {
    const path = location.pathname.replace(/\/+$/, '');
    const ld = extractFromJsonLd();
    const imdbId = ld.imdbId || extractImdbId();
    const h1 = document.querySelector('h1')?.textContent?.trim() || '';
    const ogTitle = document.querySelector('meta[property="og:title"]')?.getAttribute('content')?.trim() || '';
    const docTitle = document.title || '';

    const rawCombined = `${h1} ${ogTitle} ${docTitle}`;
    const isMediaText = /دانلود\s*(فیلم|سریال|انیمیشن|مستند)|تماشای\s*آنلاین|series|movie|season|فصل\s*\d+/i.test(rawCombined);

    // Skip obvious homepages/archive pages without strong signals
    if (!path && !imdbId && !ld.type) return null;
    if (/^\/(page|category|tag|genre|genres|search|blog|news|contact|about|login|register|account)(\/|$)/i.test(path) && !imdbId) {
      return null;
    }
    if (!imdbId && !ld.type && !isMediaText) return null;

    const slug = detectSlugTitle();
    const year = ld.year || extractYear(h1) || extractYear(ogTitle) || extractYear(docTitle) || slug.year;
    const type = ld.type || inferType(rawCombined);
    const primaryRaw = h1 || ogTitle || docTitle;
    const title = ld.title || cleanTitle(primaryRaw) || slug.title;
    const originalTitle = ld.originalTitle || extractEnglishSegment(h1) || extractEnglishSegment(ogTitle) || extractEnglishSegment(docTitle) || slug.title;

    if (!imdbId && !title && !originalTitle) return null;

    return {
      imdbId,
      title,
      originalTitle,
      year,
      type,
      pageUrl: location.href
    };
  }

  function removeWidget() {
    const existing = document.getElementById(HOST_ID);
    if (existing) existing.remove();
    shadowRoot = null;
    panelOpen = false;
    linksLoaded = false;
  }

  function ensureFontLoaded() {
    const styleId = 'freemovie-ext-font';
    if (document.getElementById(styleId)) return;
    const fontUrl = chrome.runtime.getURL('vazirmatn.woff2');
    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @font-face {
        font-family: "Vazirmatn";
        src: url("${fontUrl}") format("woff2");
        font-weight: 100 900;
        font-style: normal;
        font-display: swap;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function getWidgetStyles() {
    const fontUrl = chrome.runtime.getURL('vazirmatn.woff2');
    return `
      @font-face {
        font-family: "Vazirmatn";
        src: url("${fontUrl}") format("woff2");
        font-weight: 100 900;
        font-style: normal;
        font-display: swap;
      }
      :host {
        all: initial;
        font-family: "Vazirmatn", -apple-system, BlinkMacSystemFont, "Segoe UI", Tahoma, sans-serif;
        direction: rtl;
        z-index: 2147483647;
        position: fixed;
        bottom: 20px;
        left: 20px;
      }
      button {
        font-family: inherit;
      }
      .fm-fab {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        background: linear-gradient(135deg, #020617, #1e293b);
        color: #f59e0b;
        border: 1.5px solid rgba(250, 204, 21, 0.7);
        border-radius: 999px;
        padding: 10px 16px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
        transition: transform 0.15s ease, box-shadow 0.2s ease;
      }
      .fm-fab:hover {
        transform: translateY(-2px);
        box-shadow: 0 14px 32px rgba(0, 0, 0, 0.55);
      }
      .fm-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #22c55e;
        box-shadow: 0 0 8px rgba(34, 197, 94, 0.8);
      }
      .fm-panel {
        width: 360px;
        max-width: calc(100vw - 40px);
        max-height: 75vh;
        overflow-y: auto;
        background: #0f172a;
        color: #f1f5f9;
        border: 1px solid #334155;
        border-radius: 16px;
        padding: 14px;
        margin-bottom: 10px;
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.65);
        display: none;
      }
      .fm-panel.open {
        display: block;
      }
      .fm-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #1e293b;
        padding-bottom: 10px;
        margin-bottom: 12px;
      }
      .fm-brand {
        font-size: 14px;
        font-weight: 800;
        color: #f59e0b;
      }
      .fm-close {
        background: #1e293b;
        color: #cbd5e1;
        border: none;
        border-radius: 8px;
        width: 28px;
        height: 28px;
        cursor: pointer;
        font-size: 15px;
      }
      .fm-media {
        display: flex;
        gap: 10px;
        margin-bottom: 12px;
      }
      .fm-poster {
        width: 64px;
        height: 96px;
        object-fit: cover;
        border-radius: 8px;
        border: 1px solid #334155;
        background: #1e293b;
        flex-shrink: 0;
      }
      .fm-title {
        font-size: 14px;
        font-weight: 700;
        color: #f8fafc;
        margin-bottom: 4px;
      }
      .fm-meta {
        font-size: 12px;
        color: #94a3b8;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .fm-sec-title {
        font-size: 12px;
        font-weight: 700;
        color: #93c5fd;
        margin: 12px 0 6px;
      }
      .fm-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .fm-dl {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 10px;
        padding: 8px 10px;
        color: #f1f5f9;
        text-decoration: none;
        font-size: 12px;
      }
      .fm-dl:hover {
        border-color: #f59e0b;
        background: #273449;
      }
      .fm-badge {
        background: #f59e0b;
        color: #020617;
        font-weight: 800;
        font-size: 11px;
        padding: 2px 6px;
        border-radius: 6px;
        direction: ltr;
        white-space: nowrap;
      }
      .fm-dl-info {
        flex: 1;
        min-width: 0;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .fm-size {
        color: #94a3b8;
        font-size: 11px;
        direction: ltr;
        white-space: nowrap;
      }
      .fm-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 4px;
      }
      .fm-pill {
        background: #1e293b;
        border: 1px solid #334155;
        color: #e2e8f0;
        border-radius: 8px;
        padding: 4px 10px;
        font-size: 11px;
        text-decoration: none;
      }
      .fm-pill:hover {
        border-color: #f59e0b;
      }
      .fm-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 12px;
      }
      .fm-btn {
        flex: 1;
        text-align: center;
        background: #f59e0b;
        color: #fff;
        border: none;
        border-radius: 10px;
        padding: 8px 10px;
        font-size: 12px;
        font-weight: 700;
        text-decoration: none;
        cursor: pointer;
        white-space: nowrap;
      }
      .fm-btn-sub {
        background: #334155;
      }
      .fm-btn-accent {
        background: #f59e0b;
        color: #020617;
      }
      .fm-msg {
        text-align: center;
        color: #94a3b8;
        font-size: 12px;
        padding: 16px 8px;
      }
      .fm-err {
        text-align: center;
        color: #fca5a5;
        font-size: 12px;
        padding: 12px 8px;
      }
    `;
  }

  function renderResult(contentEl, res) {
    if (!res || !res.ok || !res.data) {
      contentEl.innerHTML = `<div class="fm-err">فیلم یا سریال روی freemovieir.github.io پیدا نشد.</div>`;
      return;
    }

    const { media, links } = res.data;
    const isTv = media.type === 'tv';
    const poster = media.posterUrl || '';
    let directHtml = '';

    if (!isTv && links.directMovies?.length) {
      directHtml = `
        <div class="fm-sec-title">لینک‌های مستقیم (${links.directMovies.length})</div>
        <div class="fm-list">
          ${links.directMovies.slice(0, 12).map((item) => `
            <a class="fm-dl" href="${esc(item.url)}" target="_blank" rel="nofollow noopener noreferrer">
              ${item.quality ? `<span class="fm-badge">${esc(item.quality)}</span>` : ''}
              <span class="fm-dl-info">${esc(item.hint || item.label || 'دانلود')}</span>
              ${item.size ? `<span class="fm-size">${esc(item.size)}</span>` : ''}
            </a>
          `).join('')}
        </div>
      `;
    } else if (isTv && links.directSeasons?.length) {
      directHtml = `
        <div class="fm-sec-title">لینک‌های مستقیم سریال</div>
        ${links.directSeasons.slice(0, 3).map((s) => `
          <div style="margin-bottom:8px;">
            <div style="font-size:11px;color:#cbd5e1;margin-bottom:4px;">${esc(s.name)}</div>
            <div class="fm-pills">
              ${s.episodes.slice(0, 12).map((ep) => `
                <a class="fm-pill" href="${esc(ep.url)}" target="_blank" rel="nofollow noopener noreferrer">
                  ${esc(ep.name ? `قسمت ${ep.name}` : 'دانلود')}
                </a>
              `).join('')}
            </div>
          </div>
        `).join('')}
      `;
    }

    let mirrorHtml = '';
    if (!isTv && links.mirrors?.length) {
      mirrorHtml = `
        <div class="fm-sec-title">سرورهای کمکی الماس مووی</div>
        <div class="fm-list">
          ${links.mirrors.map((m) => `
            <a class="fm-dl" href="${esc(m.url)}" target="_blank" rel="nofollow noopener noreferrer">
              <span class="fm-dl-info">${esc(m.name)}</span>
              <span class="fm-size">⬇</span>
            </a>
          `).join('')}
        </div>
      `;
    } else if (isTv && links.mirrors?.length) {
      mirrorHtml = `
        <div class="fm-sec-title">سرورهای کمکی سریال</div>
        ${links.mirrors.slice(0, 4).map((s) => `
          <div style="margin-bottom:6px;">
            <div style="font-size:11px;color:#cbd5e1;">فصل ${s.season}</div>
            <div class="fm-pills">
              ${s.links.map((l) => `
                <a class="fm-pill" href="${esc(l.url)}" target="_blank" rel="nofollow noopener noreferrer">${esc(l.label)}</a>
              `).join('')}
            </div>
          </div>
        `).join('')}
      `;
    }

    contentEl.innerHTML = `
      <div class="fm-media">
        ${poster ? `<img class="fm-poster" src="${esc(poster)}" alt="${esc(media.title)}">` : ''}
        <div>
          <div class="fm-title">${esc(media.title)}</div>
          <div class="fm-meta">
            ${media.year ? `<span>📅 ${esc(media.year)}</span>` : ''}
            ${media.rating ? `<span>⭐ ${esc(media.rating)}/10</span>` : ''}
            ${media.imdbId ? `<span dir="ltr">${esc(media.imdbId)}</span>` : ''}
          </div>
        </div>
      </div>
      ${directHtml}
      ${mirrorHtml}
      ${!directHtml && !mirrorHtml ? '<div class="fm-msg">لینکی یافت نشد.</div>' : ''}
      <div class="fm-actions">
        ${links.subtitleUrl ? `<a class="fm-btn fm-btn-sub" href="${esc(links.subtitleUrl)}" target="_blank" rel="nofollow noopener noreferrer">زیرنویس</a>` : ''}
        <a class="fm-btn fm-btn-accent" href="${esc(links.sitePageUrl)}" target="_blank" rel="noopener noreferrer">مشاهده در سایت</a>
      </div>
      <div class="fm-actions" style="margin-top:6px;">
        <button class="fm-btn" id="fmOpenDetailsBtn" type="button">صفحه کامل دانلود در افزونه</button>
      </div>
    `;

    const detailsBtn = contentEl.querySelector('#fmOpenDetailsBtn');
    if (detailsBtn) {
      detailsBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({
          action: 'openDetailsPage',
          id: media.id,
          type: media.type,
          lang: 'fa'
        });
      });
    }
  }

  function fetchAndRender() {
    if (!shadowRoot || !lastDetected || linksLoaded) return;
    const contentEl = shadowRoot.querySelector('#fmContent');
    if (!contentEl) return;
    linksLoaded = true;
    contentEl.innerHTML = `<div class="fm-msg">در حال دریافت لینک دانلود از freemovieir.github.io...</div>`;

    chrome.runtime.sendMessage(
      { action: 'resolveAndFetchLinks', payload: lastDetected },
      (res) => {
        if (chrome.runtime.lastError) {
          contentEl.innerHTML = `<div class="fm-err">خطا در ارتباط با افزونه. صفحه را دوباره بارگذاری کنید.</div>`;
          linksLoaded = false;
          return;
        }
        renderResult(contentEl, res);
      }
    );
  }

  function mountWidget(detected) {
    removeWidget();
    lastDetected = detected;

    const host = document.createElement('div');
    host.id = HOST_ID;
    shadowRoot = host.attachShadow({ mode: 'open' });

    const label = detected.originalTitle || detected.title || 'دانلود';
    ensureFontLoaded();
    shadowRoot.innerHTML = `
      <style>${getWidgetStyles()}</style>
      <div class="fm-panel" id="fmPanel">
        <div class="fm-header">
          <span class="fm-brand">🎬 فیری مووی</span>
          <button class="fm-close" id="fmClose" type="button" title="بستن">×</button>
        </div>
        <div id="fmContent">
          <div class="fm-msg">عنوان شناسایی‌شده: ${esc(label)}</div>
        </div>
      </div>
      <button class="fm-fab" id="fmFab" type="button" title="دریافت لینک دانلود از فیری مووی">
        <span class="fm-dot"></span>
        <span>لینک دانلود در فیری مووی</span>
      </button>
    `;

    const panel = shadowRoot.querySelector('#fmPanel');
    const fab = shadowRoot.querySelector('#fmFab');
    const closeBtn = shadowRoot.querySelector('#fmClose');

    fab.addEventListener('click', () => {
      panelOpen = !panelOpen;
      panel.classList.toggle('open', panelOpen);
      if (panelOpen) fetchAndRender();
    });

    closeBtn.addEventListener('click', () => {
      panelOpen = false;
      panel.classList.remove('open');
    });

    document.documentElement.appendChild(host);
  }

  function scanPage() {
    const detected = detectMedia();
    if (detected) {
      mountWidget(detected);
    } else {
      lastDetected = null;
      removeWidget();
    }
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request && request.action === 'getDetectedMedia') {
      sendResponse({ ok: Boolean(lastDetected), data: lastDetected || detectMedia() });
      return false;
    }
    return false;
  });

  // Initial scan + watch for SPA route changes
  scanPage();
  setInterval(() => {
    if (location.href !== currentUrl) {
      currentUrl = location.href;
      setTimeout(scanPage, 400);
    }
  }, 1500);
})();

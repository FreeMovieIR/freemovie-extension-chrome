(function () {
  'use strict';

  const HOST_ID = 'freemovie-ext-root';
  let currentUrl = location.href;
  let lastDetected = null;
  let shadowRoot = null;
  let panelOpen = false;
  let linksLoaded = false;
  let currentLang = 'fa';
  let lastResult = null;
  let activeFilter = 'all';

  const WIDGET_I18N = {
    fa: {
      brand: 'فیری مووی',
      statusMatched: 'تطبیق دقیق با IMDb',
      statusDetected: 'شناسایی‌شده روی صفحه',
      close: 'بستن',
      fabText: 'لینک دانلود در فیری مووی',
      fabTitle: 'دریافت لینک دانلود از فیری مووی',
      loading: 'در حال دریافت لینک دانلود...',
      notFound: 'این فیلم یا سریال روی فیری مووی پیدا نشد.',
      connError: 'خطا در ارتباط با افزونه. صفحه را دوباره بارگذاری کنید.',
      noLinks: 'لینکی یافت نشد.',
      directTitle: 'لینک‌های مستقیم',
      directSeriesTitle: 'لینک‌های مستقیم سریال',
      mirrorsTitle: 'سرورهای کمکی',
      mirrorsSeriesTitle: 'سرورهای کمکی سریال',
      filterAll: 'همه',
      filterDub: 'دوبله',
      filterSub: 'زیرنویس',
      download: 'دانلود',
      playVlc: 'پخش در VLC',
      playPot: 'پخش در PotPlayer',
      dubLabel: 'دوبله فارسی',
      subLabel: 'زیرنویس فارسی',
      sizeUnknown: 'نامشخص',
      episode: 'قسمت',
      season: 'فصل',
      minutes: 'دقیقه',
      mirrorPrimary: 'اصلی',
      mirror1: 'کمکی ۱',
      mirror2: 'کمکی ۲',
      fullDetails: 'صفحه کامل و زیرنویس',
      viewSite: 'مشاهده در سایت',
      subtitle: 'زیرنویس',
      noFiltered: 'لینکی در این دسته‌بندی موجود نیست.',
      retryDirect: 'تلاش مجدد برای دریافت لینک مستقیم',
      directUnavailable: 'لینک مستقیم در دسترس نبود؛ می‌توانید از سرورهای کمکی استفاده کنید یا دوباره تلاش کنید.',
      teaserTitle: 'تیزر و معرفی',
      teaserMeta: 'پیش‌نمایش رسمی',
      officialTeaser: 'تیزر رسمی',
      finale: 'پایان فصل',
      episodesUnit: 'قسمت',
      qualitiesUnit: 'کیفیت',
      seasonsUnit: 'فصل',
      videoUnit: 'ویدیو',
      tapToExpand: 'برای باز کردن فصل کلیک کنید',
      subShort: 'زیرنویس',
      dubShort: 'دوبله'
    },
    en: {
      brand: 'FreeMovie',
      statusMatched: 'Matched via IMDb',
      statusDetected: 'Detected on page',
      close: 'Close',
      fabText: 'Download Links on FreeMovie',
      fabTitle: 'Fetch download links from FreeMovie',
      loading: 'Fetching download links...',
      notFound: 'This title was not found on FreeMovie.',
      connError: 'Extension connection error. Please reload the page.',
      noLinks: 'No links found.',
      directTitle: 'Direct Links',
      directSeriesTitle: 'Direct Series Links',
      mirrorsTitle: 'Mirror Servers',
      mirrorsSeriesTitle: 'Series Mirror Servers',
      filterAll: 'All',
      filterDub: 'Dubbed',
      filterSub: 'Subbed',
      download: 'Download',
      playVlc: 'Play in VLC',
      playPot: 'Play in PotPlayer',
      dubLabel: 'Persian Dub',
      subLabel: 'Persian Sub',
      sizeUnknown: 'Unknown',
      episode: 'Ep',
      season: 'Season',
      minutes: 'min',
      mirrorPrimary: 'Primary',
      mirror1: 'Mirror 1',
      mirror2: 'Mirror 2',
      fullDetails: 'Full Details & Subtitles',
      viewSite: 'Open Site',
      subtitle: 'Subtitles',
      noFiltered: 'No links in this category.',
      retryDirect: 'Retry direct links',
      directUnavailable: 'Direct links unavailable right now; use mirror servers below or retry.',
      teaserTitle: 'Teaser & Extras',
      teaserMeta: 'Official preview',
      officialTeaser: 'Official Teaser',
      finale: 'Season Finale',
      episodesUnit: 'eps',
      qualitiesUnit: 'qualities',
      seasonsUnit: 'seasons',
      videoUnit: 'video',
      tapToExpand: 'Click a season to expand',
      subShort: 'Sub',
      dubShort: 'Dub'
    }
  };

  function wt(key) {
    return (WIDGET_I18N[currentLang] || WIDGET_I18N.fa)[key] || key;
  }

  function qualityRank(label) {
    const s = String(label || '').toLowerCase();
    let score = 0;
    if (s.includes('2160') || s.includes('4k')) score = 2160;
    else if (s.includes('1080')) score = 1080;
    else if (s.includes('720')) score = 720;
    else if (s.includes('480')) score = 480;
    else if (s.includes('360')) score = 360;
    if (s.includes('x265') || s.includes('hevc')) score += 1;
    if (s.includes('دوبله') || s.includes('dub')) score += 10000;
    return score;
  }

  function parseSeasonEntry(rawName) {
    const raw = String(rawName || '').trim();
    const isTeaser = /تیزر|teaser|trailer|پیش\s*نمایش|آنونس|extra/i.test(raw);
    if (isTeaser) {
      return { key: 'teaser', isTeaser: true, badge: 'PV', seasonNum: 0, label: raw || wt('teaserTitle'), resShort: '', tag: '' };
    }

    const numMatch = raw.match(/(?:فصل|season|s)\s*(\d+)/i) || raw.match(/^(\d{1,2})\b/);
    const seasonNum = numMatch ? parseInt(numMatch[1], 10) : 0;
    const isDub = /دوبله|dub/i.test(raw);
    const isSub = /زیرنویس|sub/i.test(raw);
    const tag = isDub ? wt('dubShort') : (isSub ? wt('subShort') : '');

    let qualityLabel = raw;
    if (numMatch) {
      qualityLabel = qualityLabel.replace(numMatch[0], '');
    }
    qualityLabel = qualityLabel
      .replace(/زیرنویس|دوبله|فارسی|چسبیده|sub|dub|farsi/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    if (!qualityLabel) qualityLabel = raw;

    const resMatch = qualityLabel.match(/\b(2160p|4K|1080p|720p|480p|360p)\b/i);
    const resShort = resMatch ? resMatch[1] : '';

    return {
      key: seasonNum ? `s${seasonNum}` : `other:${raw}`,
      isTeaser: false,
      badge: seasonNum ? `S${seasonNum}` : '★',
      seasonNum,
      label: qualityLabel,
      resShort,
      tag
    };
  }

  function groupSeriesSeasons(rawSeasons) {
    const map = new Map();
    (rawSeasons || []).forEach((s) => {
      const episodes = Array.isArray(s.episodes) ? s.episodes : [];
      if (!episodes.length) return;
      const meta = parseSeasonEntry(s.name);
      if (!map.has(meta.key)) {
        map.set(meta.key, {
          key: meta.key,
          isTeaser: meta.isTeaser,
          badge: meta.badge,
          seasonNum: meta.seasonNum,
          qualities: []
        });
      }
      map.get(meta.key).qualities.push({
        label: meta.label,
        resShort: meta.resShort,
        tag: meta.tag,
        rawName: s.name || '',
        rank: qualityRank(s.name),
        episodes
      });
    });

    const groups = Array.from(map.values());
    groups.forEach((g) => {
      if (!g.isTeaser) {
        g.qualities.sort((a, b) => b.rank - a.rank);
      }
    });
    groups.sort((a, b) => {
      if (a.isTeaser && !b.isTeaser) return -1;
      if (!a.isTeaser && b.isTeaser) return 1;
      return (a.seasonNum || 999) - (b.seasonNum || 999);
    });
    return groups;
  }

  function parseEpisodeDisplay(epName, isTeaser) {
    const raw = String(epName || '').trim();
    if (isTeaser || /تیزر|teaser|trailer/i.test(raw)) {
      return { num: 'PV', label: wt('officialTeaser'), isFinale: false };
    }
    const isFinale = /پایان\s*فصل|finale|end/i.test(raw);
    const cleaned = raw.replace(/پایان\s*فصل|finale/gi, '').trim();
    const numMatch = cleaned.match(/(\d+)/);
    const num = numMatch ? String(parseInt(numMatch[1], 10)).padStart(2, '0') : '•';
    const label = cleaned ? `${wt('episode')} ${cleaned}` : wt('download');
    return { num, label, isFinale };
  }

  function loadStoredLang(cb) {
    try {
      chrome.storage.local.get('userLang', (res) => {
        if (res && (res.userLang === 'en' || res.userLang === 'fa')) {
          currentLang = res.userLang;
        }
        if (cb) cb(currentLang);
      });
    } catch {
      if (cb) cb(currentLang);
    }
  }

  function saveStoredLang(lang) {
    currentLang = lang === 'en' ? 'en' : 'fa';
    try {
      chrome.storage.local.set({ userLang: currentLang });
    } catch {
      // ignore storage errors
    }
  }

  function detectLinkCategory(item) {
    const raw = `${item.hint || ''} ${item.label || ''}`.toLowerCase();
    if (/دوبله|dub|farsi|فارسی.*دوبله/.test(raw)) return 'dub';
    if (/زیرنویس|sub|hardsub|softsub/.test(raw)) return 'sub';
    return 'other';
  }

  function detectCodecChip(item) {
    const raw = `${item.hint || ''} ${item.label || ''} ${item.quality || ''}`.toLowerCase();
    if (/x265|hevc/.test(raw)) return 'x265';
    if (/2160|4k/.test(raw)) return '4K';
    if (/1080/.test(raw)) return 'Full HD';
    return '';
  }

  function qualityTierClass(quality) {
    const q = String(quality || '').toLowerCase();
    if (q.includes('2160') || q.includes('4k') || q.includes('1080')) return 'fm-q-1080';
    if (q.includes('720')) return 'fm-q-720';
    return 'fm-q-480';
  }

  function formatMirrorDisplay(name) {
    const raw = String(name || '');
    const cityMatch = raw.match(/\(([^)]+)\)/);
    const city = cityMatch ? cityMatch[1] : '';
    const lower = raw.toLowerCase();
    let label = raw.replace(/\s*\([^)]*\)\s*/g, '').trim();
    if (lower.includes('berlin') || lower.includes('اصلی') || lower.includes('primary')) label = wt('mirrorPrimary');
    else if (lower.includes('tokyo') || lower.includes('1') || lower.includes('۱')) label = wt('mirror1');
    else if (lower.includes('nairobi') || lower.includes('2') || lower.includes('۲')) label = wt('mirror2');
    return { label: label || raw, city };
  }

  function formatLinkHint(item) {
    const cat = detectLinkCategory(item);
    const raw = String(item.hint || item.label || '').trim();
    if (cat === 'dub') return wt('dubLabel');
    if (cat === 'sub') return wt('subLabel');
    return raw || wt('download');
  }

  const NOISE_RE = [
    /\s*[-|–—:]\s*(IMDb|Rotten Tomatoes|TMDb|The Movie Database|Metacritic|Letterboxd|Netflix|Prime Video|Disney\+|Max|Hulu|Apple TV\+?|Paramount\+|Peacock|Crunchyroll|MUBI|Zarfilm.*|زرفیلم.*|زر فیلم.*|Zhomis.*|ژومیس.*|DigiMoviez.*|دیجی موویز.*|Filmo.*|فیلمو.*|FilmParsi.*|فیلم پارسی.*|MovieSho.*|مووی شو.*|MovieLandz.*|مووی لندز.*|UpTVs.*|آپ تی وی.*|Filimo.*|فیلیمو.*|Namava.*|نماوا.*|Filmnet.*|فیلم‌?نت.*|Sheyda.*|شیدا.*|GapFilm.*|گپ‌?فیلم.*|Tamashakhoneh.*|تماشاخونه.*|Lenz.*|لنز.*|Telewebion.*|تلوبیون.*|Hashure.*|هاشور.*|30nama.*|۳۰نما.*|30نما.*|AvaMovie.*|آوامووی.*|AlmasMovie.*|الماس مووی.*|MoboMovies.*|موبوموویز.*|ValaMovie.*|والامووی.*|KingMovie.*|کینگ مووی.*|Film2Movie.*|فیلم تو مووی.*|Bia2Movies.*|بیا تو موویز.*|DonyayeSerial.*|دنیای سریال.*|NightMovie.*|نایت مووی.*|HexDownload.*|هگز دانلود.*|SalamDL.*|سلام دانلود.*|MovieKade.*|مووی کده.*|TinyMoviez.*|تاینی موویز.*|FazFilm.*|فازفیلم.*|FilmBan.*|فیلم‌?بان.*|TakMovie.*|تک مووی.*|MyMoviz.*|مای موویز.*|Movie-?Chi.*|مووی چی.*|9Movie.*|BoxMovie.*|باکس مووی.*|BankMoviez.*|بانک موویز.*|FamilyMovie.*|فمیلی مووی.*|NovaMovie.*|نوا مووی.*|BolbolKhaan.*|بلبل خان.*|Maviz.*|ماویز.*|KhaneCinema.*|خانه سینما.*|StreamWide.*|KargadanMovie.*|کرگدن مووی.*|F2Medi.*|Cinema-?Tika.*|سینما تیکا.*|SarvNema.*|سرونما.*|HydraHD.*|FlyStream.*|HexDL.*|UpMedia.*|DLRoozane.*|Doostihaa.*|دوستی‌ها.*|EmpireBestTV.*|FilmKio.*|فیلمکیو.*|GolchinDL.*|گلچین دانلود.*|iMovies-?DL.*|AnimeBin.*|FilmAz.*|FilmYar.*|DarkNama.*|CinemaFreak.*|MerciMovie.*|MiraMovie.*|UncutMovie.*|ShowFilix.*|BamaBin.*|Limo\.?Film.*|FardaDL.*|BCMovie.*|BlueMovie.*|LianMovie.*|FilmKade.*|FilmZi.*|ZardFilm.*|Cineby.*|ZedMovie.*|JustWatch.*|Trakt.*|Simkl.*|TV Time.*|Serializd.*|MyAnimeList.*|AniList.*|Plex.*|Tubi.*|Pluto TV.*|Kanopy.*|Viki.*|HIDIVE.*|Shudder.*|Criterion.*|AllMovie.*|AlloCiné.*|Filmweb.*|Kinopoisk.*|SensCritique.*|Box Office Mojo.*|TVI.*|KoreFa.*|Koreefa.*|کره‌?فا.*|کره فا.*).*$/i,
    /\s*\|\s*.*$/,
    /^(\s*(دانلود|تماشای\s*آنلاین|مشاهده)\s+)?(فیلم|سریال|انیمیشن|مستند|مینی\s*سریال)\s+((چینی|کره‌ای|کره\s*ای|ژاپنی|تایلندی|تایوانی|ترکی|هندی|آمریکایی|انگلیسی|فرانسوی|آلمانی|ایتالیایی|اسپانیایی|روسی|خارجی|ایرانی|آسیایی)\s+)?/i,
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
    const isMediaPath = /\/(series|tv|serial|movie|film)\/[^/]+/i.test(path);
    const isMediaText = isMediaPath || /دانلود\s*(فیلم|سریال|انیمیشن|مستند)|تماشای\s*آنلاین|series|movie|season|فصل\s*\d+/i.test(rawCombined);

    // Skip obvious homepages/archive pages without strong signals
    if (!path && !imdbId && !ld.type) return null;
    if (/^\/(page|category|tag|genre|genres|search|blog|news|contact|about|login|register|account)(\/|$)/i.test(path) && !imdbId) {
      return null;
    }
    if (!imdbId && !ld.type && !isMediaText) return null;

    const slug = detectSlugTitle();
    const slugEnglish = extractEnglishSegment(slug.title);
    const year = ld.year || extractYear(h1) || extractYear(ogTitle) || extractYear(docTitle) || slug.year;
    const type = ld.type || inferType(rawCombined);
    const primaryRaw = h1 || ogTitle || docTitle;
    const title = ld.title || cleanTitle(primaryRaw) || slugEnglish || slug.title;
    const originalTitle = ld.originalTitle || extractEnglishSegment(h1) || extractEnglishSegment(ogTitle) || extractEnglishSegment(docTitle) || slugEnglish || slug.title;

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
        z-index: 2147483647;
        position: fixed;
        bottom: 20px;
        left: 20px;
      }
      * {
        box-sizing: border-box;
      }
      button, a {
        font-family: inherit;
      }
      .fm-root {
        direction: rtl;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        letter-spacing: 0;
      }
      .fm-root.is-en {
        direction: ltr;
        font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      .fm-fab {
        display: inline-flex;
        align-items: center;
        gap: 10px;
        background: linear-gradient(135deg, rgba(15, 23, 42, 0.96), rgba(2, 6, 23, 0.99));
        color: #fde68a;
        border: 1px solid rgba(245, 158, 11, 0.58);
        border-radius: 999px;
        padding: 10px 16px;
        font-size: 13px;
        font-weight: 700;
        cursor: pointer;
        box-shadow: 0 14px 34px rgba(0, 0, 0, 0.6), 0 0 28px rgba(245, 158, 11, 0.16);
        transition: transform 0.18s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        backdrop-filter: blur(16px);
      }
      .fm-fab:hover {
        transform: translateY(-2px);
        border-color: rgba(251, 191, 36, 0.9);
        box-shadow: 0 18px 38px rgba(0, 0, 0, 0.68), 0 0 34px rgba(245, 158, 11, 0.28);
      }
      .fm-dot {
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: #10b981;
        box-shadow: 0 0 10px rgba(16, 185, 129, 0.9);
        flex-shrink: 0;
      }
      .fm-fab-count {
        font-family: ui-monospace, "SF Mono", Menlo, monospace;
        font-size: 11px;
        font-weight: 800;
        background: linear-gradient(135deg, #fbbf24, #d97706);
        color: #020617;
        padding: 1px 8px;
        border-radius: 999px;
        direction: ltr;
        display: none;
      }
      .fm-fab-count.show {
        display: inline-block;
      }
      .fm-panel {
        width: 420px;
        max-width: calc(100vw - 40px);
        max-height: 78vh;
        overflow-y: auto;
        background: linear-gradient(165deg, rgba(17, 25, 44, 0.96) 0%, rgba(7, 12, 26, 0.98) 100%);
        backdrop-filter: blur(26px);
        -webkit-backdrop-filter: blur(26px);
        color: #f8fafc;
        border: 1px solid rgba(245, 158, 11, 0.28);
        border-radius: 24px;
        margin-bottom: 12px;
        box-shadow:
          0 32px 80px rgba(0, 0, 0, 0.72),
          0 1px 0 rgba(253, 230, 138, 0.22) inset,
          0 0 56px rgba(245, 158, 11, 0.08);
        display: none;
        scrollbar-width: thin;
        scrollbar-color: rgba(245, 158, 11, 0.35) transparent;
      }
      .fm-panel.open {
        display: block;
      }
      .fm-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 14px 16px 12px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        background: linear-gradient(180deg, rgba(245, 158, 11, 0.08) 0%, transparent 100%);
      }
      .fm-brand-wrap {
        display: flex;
        align-items: center;
        gap: 10px;
      }
      .fm-logo {
        width: 30px;
        height: 30px;
        border-radius: 10px;
        background: linear-gradient(135deg, #fbbf24, #d97706);
        display: grid;
        place-items: center;
        box-shadow: 0 6px 18px rgba(245, 158, 11, 0.34);
        flex-shrink: 0;
      }
      .fm-brand {
        display: block;
        font-size: 14px;
        font-weight: 800;
        color: #fde68a;
        line-height: 1.2;
      }
      .fm-status {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 10px;
        color: #6ee7b7;
        font-weight: 500;
      }
      .fm-status::before {
        content: "";
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: #10b981;
      }
      .fm-header-actions {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .fm-lang-switch {
        display: inline-flex;
        align-items: center;
        background: rgba(2, 6, 23, 0.78);
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 999px;
        padding: 2px;
        direction: ltr;
      }
      .fm-lang-btn {
        border: none;
        background: transparent;
        color: #94a3b8;
        font-size: 10.5px;
        font-weight: 700;
        padding: 4px 9px;
        border-radius: 999px;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .fm-lang-btn.active {
        background: linear-gradient(135deg, #f59e0b, #d97706);
        color: #020617;
      }
      .fm-close {
        background: rgba(30, 41, 59, 0.65);
        color: #cbd5e1;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 10px;
        width: 30px;
        height: 30px;
        cursor: pointer;
        font-size: 17px;
        line-height: 1;
        display: grid;
        place-items: center;
      }
      .fm-close:hover {
        border-color: rgba(245, 158, 11, 0.45);
        color: #fff;
      }
      .fm-body {
        padding: 12px 14px 14px;
      }
      .fm-hero {
        display: flex;
        gap: 12px;
        padding: 12px;
        border-radius: 18px;
        border: 1px solid rgba(255, 255, 255, 0.09);
        background:
          radial-gradient(circle at 12% 20%, rgba(245, 158, 11, 0.16), transparent 56%),
          linear-gradient(135deg, rgba(30, 41, 59, 0.74), rgba(15, 23, 42, 0.9));
        margin-bottom: 12px;
      }
      .fm-poster {
        width: 78px;
        height: 116px;
        object-fit: cover;
        border-radius: 11px;
        border: 1px solid rgba(253, 230, 138, 0.28);
        background: #1e293b;
        box-shadow: 0 10px 24px rgba(0, 0, 0, 0.55);
        flex-shrink: 0;
      }
      .fm-hero-info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .fm-title {
        font-family: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        direction: ltr;
        text-align: left;
        font-size: 16px;
        font-weight: 800;
        color: #ffffff;
        line-height: 1.2;
      }
      .fm-root:not(.is-en) .fm-title {
        text-align: right;
      }
      .fm-meta {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      .fm-meta-pill {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        font-size: 10.5px;
        font-weight: 600;
        color: #cbd5e1;
        background: rgba(2, 6, 23, 0.58);
        border: 1px solid rgba(255, 255, 255, 0.08);
        padding: 2px 7px;
        border-radius: 999px;
      }
      .fm-meta-pill.rating {
        color: #fde68a;
        border-color: rgba(245, 158, 11, 0.3);
        background: rgba(245, 158, 11, 0.14);
        direction: ltr;
        font-family: "Inter", sans-serif;
      }
      .fm-meta-pill.imdb {
        direction: ltr;
        font-family: ui-monospace, "SF Mono", Menlo, monospace;
        font-size: 10px;
        color: #94a3b8;
      }
      .fm-desc {
        font-size: 11px;
        line-height: 1.65;
        color: #94a3b8;
        margin: 0;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }
      .fm-sec-bar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin: 8px 0 8px;
      }
      .fm-sec-title {
        font-size: 12px;
        font-weight: 700;
        color: #e2e8f0;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        margin: 10px 0 6px;
      }
      .fm-sec-bar .fm-sec-title {
        margin: 0;
      }
      .fm-sec-count {
        font-size: 10px;
        font-weight: 700;
        color: #fde68a;
        background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(245, 158, 11, 0.26);
        padding: 1px 7px;
        border-radius: 999px;
        direction: ltr;
      }
      .fm-sec-hint {
        font-size: 10px;
        color: #94a3b8;
        white-space: nowrap;
      }
      .fm-acc-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .fm-acc-item {
        background: rgba(30, 41, 59, 0.42);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 13px;
        overflow: hidden;
        transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
      }
      .fm-acc-item:hover {
        border-color: rgba(245, 158, 11, 0.32);
      }
      .fm-acc-item.is-open {
        background: rgba(15, 23, 42, 0.92);
        border-color: rgba(245, 158, 11, 0.5);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
      }
      .fm-acc-head {
        width: 100%;
        border: none;
        background: transparent;
        color: #f8fafc;
        padding: 10px 12px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        cursor: pointer;
        text-align: inherit;
        font-family: inherit;
      }
      .fm-acc-left {
        display: flex;
        align-items: center;
        gap: 10px;
        min-width: 0;
      }
      .fm-s-badge {
        min-width: 34px;
        height: 28px;
        border-radius: 8px;
        padding: 0 7px;
        background: rgba(245, 158, 11, 0.14);
        border: 1px solid rgba(245, 158, 11, 0.3);
        color: #fbbf24;
        font-family: "Inter", sans-serif;
        font-size: 11px;
        font-weight: 800;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        direction: ltr;
        flex-shrink: 0;
        transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease;
      }
      .fm-acc-item.is-open .fm-s-badge {
        background: #f59e0b;
        color: #020617;
        border-color: #f59e0b;
      }
      .fm-s-badge.is-teaser {
        background: rgba(56, 189, 248, 0.12);
        border-color: rgba(56, 189, 248, 0.3);
        color: #7dd3fc;
      }
      .fm-acc-item.is-open .fm-s-badge.is-teaser {
        background: #38bdf8;
        color: #020617;
        border-color: #38bdf8;
      }
      .fm-s-info {
        display: flex;
        flex-direction: column;
        min-width: 0;
        gap: 2px;
      }
      .fm-s-title {
        font-size: 12.5px;
        font-weight: 800;
        color: #f8fafc;
        line-height: 1.25;
      }
      .fm-s-meta {
        font-size: 10.5px;
        color: #94a3b8;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .fm-acc-chev {
        color: #94a3b8;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        transition: transform 0.2s ease, color 0.18s ease;
      }
      .fm-acc-item.is-open .fm-acc-chev {
        color: #fbbf24;
        transform: rotate(180deg);
      }
      .fm-acc-body {
        display: none;
        padding: 0 11px 11px;
        border-top: 1px solid rgba(255, 255, 255, 0.06);
      }
      .fm-acc-item.is-open .fm-acc-body {
        display: block;
      }
      .fm-q-tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        padding: 10px 0 9px;
      }
      .fm-q-tab {
        border: 1px solid rgba(255, 255, 255, 0.1);
        background: rgba(30, 41, 59, 0.72);
        color: #cbd5e1;
        border-radius: 8px;
        padding: 5px 9px;
        font-family: inherit;
        font-size: 10.5px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        transition: all 0.15s ease;
      }
      .fm-q-tab:hover {
        border-color: rgba(245, 158, 11, 0.5);
        color: #f8fafc;
      }
      .fm-q-tab.active {
        background: #f59e0b;
        border-color: #f59e0b;
        color: #020617;
      }
      .fm-q-res {
        direction: ltr;
        font-family: "Inter", sans-serif;
        font-weight: 800;
      }
      .fm-q-tag {
        font-size: 9px;
        font-weight: 700;
        opacity: 0.82;
        padding-inline-start: 5px;
        border-inline-start: 1px solid rgba(255, 255, 255, 0.2);
      }
      .fm-q-tab.active .fm-q-tag {
        border-inline-start-color: rgba(2, 6, 23, 0.28);
      }
      .fm-ep-panel {
        display: none;
      }
      .fm-ep-panel.active {
        display: block;
      }
      .fm-ep-grid {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 7px;
      }
      .fm-ep-grid.single {
        grid-template-columns: 1fr;
      }
      .fm-ep-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 7px;
        padding: 8px 9px;
        border-radius: 10px;
        background: rgba(30, 41, 59, 0.56);
        border: 1px solid rgba(255, 255, 255, 0.08);
        color: #f1f5f9;
        text-decoration: none;
        transition: border-color 0.15s ease, background 0.15s ease, transform 0.15s ease;
        min-width: 0;
      }
      .fm-ep-card:hover {
        border-color: rgba(245, 158, 11, 0.65);
        background: rgba(30, 41, 59, 0.88);
        transform: translateY(-1px);
      }
      .fm-ep-card.is-finale {
        border-color: rgba(245, 158, 11, 0.42);
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.12), rgba(30, 41, 59, 0.64));
      }
      .fm-ep-main {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 1;
      }
      .fm-ep-num {
        min-width: 25px;
        height: 24px;
        padding: 0 5px;
        border-radius: 7px;
        background: rgba(2, 6, 23, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.1);
        font-family: "Inter", sans-serif;
        font-size: 10.5px;
        font-weight: 800;
        color: #e2e8f0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        direction: ltr;
        flex-shrink: 0;
      }
      .fm-ep-card.is-finale .fm-ep-num {
        color: #fbbf24;
        border-color: rgba(245, 158, 11, 0.38);
      }
      .fm-ep-text {
        display: flex;
        flex-direction: column;
        min-width: 0;
      }
      .fm-ep-label {
        font-size: 11px;
        font-weight: 700;
        color: #f8fafc;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .fm-ep-badge {
        font-size: 9px;
        font-weight: 800;
        color: #fbbf24;
        line-height: 1.25;
      }
      .fm-ep-size {
        font-size: 9.5px;
        color: #94a3b8;
        direction: ltr;
        text-align: start;
      }
      .fm-ep-dl {
        color: #94a3b8;
        font-size: 12px;
        flex-shrink: 0;
      }
      .fm-ep-card:hover .fm-ep-dl {
        color: #fbbf24;
      }
      .fm-tabs {
        display: inline-flex;
        background: rgba(2, 6, 23, 0.72);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 999px;
        padding: 2px;
        gap: 2px;
      }
      .fm-tab {
        border: none;
        background: transparent;
        color: #94a3b8;
        font-size: 10px;
        font-weight: 600;
        padding: 3px 8px;
        border-radius: 999px;
        cursor: pointer;
      }
      .fm-tab.active {
        background: rgba(245, 158, 11, 0.2);
        color: #fde68a;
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
        gap: 10px;
        background: rgba(30, 41, 59, 0.48);
        border: 1px solid rgba(255, 255, 255, 0.07);
        border-radius: 13px;
        padding: 8px 10px;
        color: #f1f5f9;
        text-decoration: none;
        font-size: 12px;
        transition: all 0.15s ease;
      }
      .fm-dl.featured {
        background: linear-gradient(90deg, rgba(245, 158, 11, 0.1), rgba(30, 41, 59, 0.72));
        border-color: rgba(245, 158, 11, 0.34);
      }
      .fm-dl:hover {
        border-color: rgba(245, 158, 11, 0.65);
        background: rgba(30, 41, 59, 0.85);
        transform: translateY(-1px);
      }
      .fm-dl-row {
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .fm-dl-row .fm-dl {
        flex: 1;
        min-width: 0;
      }
      .fm-player-btns {
        display: flex;
        flex-direction: column;
        gap: 3px;
        flex-shrink: 0;
      }
      .fm-player-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 3px 6px;
        border-radius: 6px;
        font-family: "Inter", sans-serif;
        font-size: 9px;
        font-weight: 800;
        text-decoration: none;
        letter-spacing: 0.02em;
        background: rgba(15, 23, 42, 0.85);
        border: 1px solid rgba(255, 255, 255, 0.12);
        color: #cbd5e1;
        line-height: 1.15;
        transition: border-color 0.15s ease, color 0.15s ease, background 0.15s ease;
      }
      .fm-player-btn.vlc:hover {
        border-color: #f97316;
        color: #fdba74;
        background: rgba(249, 115, 22, 0.16);
      }
      .fm-player-btn.pot:hover {
        border-color: #f59e0b;
        color: #fde68a;
        background: rgba(245, 158, 11, 0.16);
      }
      .fm-dl-row .fm-dl-main {
        display: flex;
        align-items: center;
        gap: 9px;
        min-width: 0;
        flex: 1;
      }
      .fm-badge {
        min-width: 56px;
        text-align: center;
        font-family: "Inter", sans-serif;
        font-weight: 800;
        font-size: 11px;
        padding: 4px 7px;
        border-radius: 8px;
        direction: ltr;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .fm-q-1080 {
        background: linear-gradient(135deg, #fbbf24, #d97706);
        color: #020617;
      }
      .fm-q-720 {
        background: rgba(245, 158, 11, 0.16);
        color: #fde68a;
        border: 1px solid rgba(245, 158, 11, 0.28);
      }
      .fm-q-480 {
        background: rgba(71, 85, 105, 0.42);
        color: #cbd5e1;
        border: 1px solid rgba(255, 255, 255, 0.1);
      }
      .fm-dl-info {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        font-size: 12px;
        font-weight: 700;
        color: #f1f5f9;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .fm-codec {
        font-family: "Inter", sans-serif;
        direction: ltr;
        font-size: 9px;
        font-weight: 700;
        color: #93c5fd;
        background: rgba(59, 130, 246, 0.14);
        border: 1px solid rgba(59, 130, 246, 0.26);
        padding: 0 5px;
        border-radius: 4px;
        flex-shrink: 0;
      }
      .fm-dl-end {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }
      .fm-size {
        color: #cbd5e1;
        font-family: ui-monospace, "SF Mono", Menlo, monospace;
        font-size: 11px;
        font-weight: 600;
        direction: ltr;
        white-space: nowrap;
      }
      .fm-size.muted {
        color: #64748b;
        font-family: inherit;
        font-size: 10px;
      }
      .fm-dl-icon {
        width: 26px;
        height: 26px;
        border-radius: 8px;
        display: grid;
        place-items: center;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.1);
        color: #e2e8f0;
        font-size: 12px;
      }
      .fm-dl.featured .fm-dl-icon {
        background: linear-gradient(135deg, #f59e0b, #d97706);
        border-color: transparent;
        color: #020617;
      }
      .fm-mirror-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 7px;
      }
      .fm-mirror-pill {
        padding: 8px 6px;
        border-radius: 11px;
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(15, 23, 42, 0.78);
        text-align: center;
        text-decoration: none;
        display: flex;
        flex-direction: column;
        gap: 1px;
        transition: border-color 0.15s ease, background 0.15s ease;
      }
      .fm-mirror-pill:hover {
        border-color: rgba(245, 158, 11, 0.55);
        background: rgba(30, 41, 59, 0.85);
      }
      .fm-mirror-name {
        font-size: 11px;
        font-weight: 700;
        color: #e2e8f0;
      }
      .fm-mirror-city {
        font-family: "Inter", sans-serif;
        font-size: 9.5px;
        color: #64748b;
        direction: ltr;
      }
      .fm-pills {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 4px;
      }
      .fm-pill {
        background: rgba(30, 41, 59, 0.75);
        border: 1px solid rgba(255, 255, 255, 0.1);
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
        gap: 8px;
        margin-top: 12px;
      }
      .fm-btn {
        flex: 1;
        text-align: center;
        background: linear-gradient(135deg, #fbbf24, #d97706);
        color: #020617;
        border: none;
        border-radius: 12px;
        padding: 9px 12px;
        font-size: 12px;
        font-weight: 800;
        text-decoration: none;
        cursor: pointer;
        white-space: nowrap;
        box-shadow: 0 8px 20px rgba(245, 158, 11, 0.24);
      }
      .fm-btn:hover {
        filter: brightness(1.06);
      }
      .fm-btn-sec {
        flex: 0 0 auto;
        background: rgba(30, 41, 59, 0.68);
        color: #cbd5e1;
        border: 1px solid rgba(255, 255, 255, 0.1);
        box-shadow: none;
        font-weight: 600;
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

  function applyWidgetChrome() {
    if (!shadowRoot) return;
    const root = shadowRoot.querySelector('#fmRoot');
    const brandEl = shadowRoot.querySelector('#fmBrand');
    const statusEl = shadowRoot.querySelector('#fmStatus');
    const closeEl = shadowRoot.querySelector('#fmClose');
    const fabText = shadowRoot.querySelector('#fmFabText');
    const fabBtn = shadowRoot.querySelector('#fmFab');
    if (root) root.classList.toggle('is-en', currentLang === 'en');
    if (brandEl) brandEl.textContent = wt('brand');
    if (statusEl) statusEl.textContent = (lastResult?.ok && lastResult?.data?.media?.imdbId) ? wt('statusMatched') : wt('statusDetected');
    if (closeEl) closeEl.setAttribute('title', wt('close'));
    if (fabText) fabText.textContent = wt('fabText');
    if (fabBtn) fabBtn.setAttribute('title', wt('fabTitle'));
    shadowRoot.querySelectorAll('.fm-lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.lang === currentLang);
    });
  }

  function updateFabCount(count) {
    if (!shadowRoot) return;
    const badge = shadowRoot.querySelector('#fmFabCount');
    if (!badge) return;
    if (count > 0) {
      badge.textContent = String(count);
      badge.classList.add('show');
    } else {
      badge.classList.remove('show');
    }
  }

  function renderResult(contentEl, res) {
    lastResult = res;
    applyWidgetChrome();
    if (!res || !res.ok || !res.data) {
      updateFabCount(0);
      contentEl.innerHTML = `<div class="fm-err">${esc(wt('notFound'))}</div>`;
      return;
    }

    const { media, links } = res.data;
    const isTv = media.type === 'tv';
    // Always keep English title & English poster
    const enTitle = media.title || media.originalTitle || 'Untitled';
    const poster = media.posterUrl || '';
    const overview = currentLang === 'en'
      ? (media.overviewEn || media.overviewFa || '')
      : (media.overviewFa || media.overviewEn || '');

    let directHtml = '';
    let linkCount = 0;

    if (!isTv && links.directMovies?.length) {
      const allLinks = links.directMovies;
      linkCount = allLinks.length;
      const dubCount = allLinks.filter((i) => detectLinkCategory(i) === 'dub').length;
      const subCount = allLinks.filter((i) => detectLinkCategory(i) === 'sub').length;
      const filtered = activeFilter === 'all'
        ? allLinks
        : allLinks.filter((i) => detectLinkCategory(i) === activeFilter);
      const showTabs = dubCount > 0 && subCount > 0;

      directHtml = `
        <div class="fm-sec-bar">
          <div class="fm-sec-title">
            ${esc(wt('directTitle'))}
            <span class="fm-sec-count">${allLinks.length}</span>
          </div>
          ${showTabs ? `
            <div class="fm-tabs">
              <button class="fm-tab ${activeFilter === 'all' ? 'active' : ''}" data-filter="all" type="button">${esc(wt('filterAll'))}</button>
              <button class="fm-tab ${activeFilter === 'dub' ? 'active' : ''}" data-filter="dub" type="button">${esc(wt('filterDub'))} (${dubCount})</button>
              <button class="fm-tab ${activeFilter === 'sub' ? 'active' : ''}" data-filter="sub" type="button">${esc(wt('filterSub'))} (${subCount})</button>
            </div>
          ` : ''}
        </div>
        <div class="fm-list">
          ${filtered.length ? filtered.map((item, idx) => {
            const codec = detectCodecChip(item);
            const isFeatured = idx === 0 && /1080|2160|4k/i.test(item.quality || '');
            const vlcUrl = `vlc://${item.url}`;
            const potUrl = `potplayer://${item.url}`;
            return `
              <div class="fm-dl-row">
                <a class="fm-dl ${isFeatured ? 'featured' : ''}" href="${esc(item.url)}" target="_blank" rel="nofollow noopener noreferrer">
                  <div class="fm-dl-main">
                    ${item.quality ? `<span class="fm-badge ${qualityTierClass(item.quality)}">${esc(item.quality)}</span>` : ''}
                    <span class="fm-dl-info">
                      ${esc(formatLinkHint(item))}
                      ${codec ? `<span class="fm-codec">${esc(codec)}</span>` : ''}
                    </span>
                  </div>
                  <div class="fm-dl-end">
                    <span class="fm-size ${item.size ? '' : 'muted'}">${esc(item.size || wt('sizeUnknown'))}</span>
                    <span class="fm-dl-icon" aria-hidden="true">↓</span>
                  </div>
                </a>
                <div class="fm-player-btns">
                  <a class="fm-player-btn vlc" href="${esc(vlcUrl)}" title="${esc(wt('playVlc'))}">VLC</a>
                  <a class="fm-player-btn pot" href="${esc(potUrl)}" title="${esc(wt('playPot'))}">Pot</a>
                </div>
              </div>
            `;
          }).join('') : `<div class="fm-msg">${esc(wt('noFiltered'))}</div>`}
        </div>
      `;
    } else if (isTv && links.directSeasons?.length) {
      linkCount = links.directSeasons.reduce((acc, s) => acc + (s.episodes?.length || 0), 0);
      const groupedSeasons = groupSeriesSeasons(links.directSeasons);
      const realSeasonCount = groupedSeasons.filter((g) => !g.isTeaser).length;
      const chevronSvg = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

      const accItemsHtml = groupedSeasons.map((group, gIdx) => {
        const defaultQIdx = 0;
        const maxEpCount = group.qualities.reduce((mx, q) => Math.max(mx, q.episodes.length), 0);
        const title = group.isTeaser
          ? wt('teaserTitle')
          : `${wt('season')} ${group.seasonNum}`;
        const metaParts = group.isTeaser
          ? [`${maxEpCount} ${wt('videoUnit')}`, wt('teaserMeta')]
          : [
              `${maxEpCount} ${wt('episodesUnit')}`,
              `${group.qualities.length} ${wt('qualitiesUnit')}`,
              group.qualities.map((q) => q.resShort).filter(Boolean).slice(0, 3).join(' / ')
            ].filter(Boolean);

        const qTabsHtml = !group.isTeaser && group.qualities.length > 0
          ? `<div class="fm-q-tabs" role="tablist">
              ${group.qualities.map((q, qIdx) => `
                <button class="fm-q-tab ${qIdx === defaultQIdx ? 'active' : ''}" type="button" role="tab" aria-selected="${qIdx === defaultQIdx ? 'true' : 'false'}" data-group="${gIdx}" data-qidx="${qIdx}">
                  <span class="fm-q-res">${esc(q.label)}</span>
                  ${q.tag ? `<span class="fm-q-tag">${esc(q.tag)}</span>` : ''}
                </button>
              `).join('')}
            </div>`
          : '';

        const panelsHtml = group.qualities.map((q, qIdx) => {
          const single = q.episodes.length === 1;
          return `
            <div class="fm-ep-panel ${qIdx === defaultQIdx ? 'active' : ''}" data-group="${gIdx}" data-qidx="${qIdx}" style="${group.isTeaser ? 'padding-top:10px;' : ''}">
              <div class="fm-ep-grid ${single ? 'single' : ''}">
                ${q.episodes.map((ep) => {
                  const info = parseEpisodeDisplay(ep.name, group.isTeaser);
                  return `
                    <a class="fm-ep-card ${info.isFinale ? 'is-finale' : ''}" href="${esc(ep.url)}" target="_blank" rel="nofollow noopener noreferrer">
                      <span class="fm-ep-main">
                        <span class="fm-ep-num">${esc(info.num)}</span>
                        <span class="fm-ep-text">
                          <span class="fm-ep-label">${esc(info.label)}</span>
                          ${info.isFinale ? `<span class="fm-ep-badge">${esc(wt('finale'))}</span>` : (ep.size ? `<span class="fm-ep-size">${esc(ep.size)}</span>` : '')}
                        </span>
                      </span>
                      <span class="fm-ep-dl" aria-hidden="true">↓</span>
                    </a>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('');

        return `
          <div class="fm-acc-item" data-acc-group="${gIdx}">
            <button class="fm-acc-head" type="button" aria-expanded="false">
              <span class="fm-acc-left">
                <span class="fm-s-badge ${group.isTeaser ? 'is-teaser' : ''}">${esc(group.badge)}</span>
                <span class="fm-s-info">
                  <span class="fm-s-title">${esc(title)}</span>
                  <span class="fm-s-meta">${esc(metaParts.join(' · '))}</span>
                </span>
              </span>
              <span class="fm-acc-chev">${chevronSvg}</span>
            </button>
            <div class="fm-acc-body">
              ${qTabsHtml}
              ${panelsHtml}
            </div>
          </div>
        `;
      }).join('');

      directHtml = `
        <div class="fm-sec-bar">
          <div class="fm-sec-title">${esc(wt('directSeriesTitle'))} <span class="fm-sec-count">${linkCount}</span></div>
          <span class="fm-sec-hint">${realSeasonCount ? `${realSeasonCount} ${esc(wt('seasonsUnit'))} · ` : ''}${esc(wt('tapToExpand'))}</span>
        </div>
        <div class="fm-acc-list">${accItemsHtml}</div>
      `;
    } else {
      directHtml = `
        <div class="fm-msg" style="padding:10px 8px;">
          <div>${esc(wt('directUnavailable'))}</div>
          <button class="fm-btn fm-btn-sec" id="fmRetryDirectBtn" type="button" style="margin-top:8px;padding:6px 12px;font-size:11px;">${esc(wt('retryDirect'))}</button>
        </div>
      `;
    }

    let mirrorHtml = '';
    if (!isTv && links.mirrors?.length) {
      mirrorHtml = `
        <div class="fm-sec-title">${esc(wt('mirrorsTitle'))}</div>
        <div class="fm-mirror-grid">
          ${links.mirrors.map((m) => {
            const parsed = formatMirrorDisplay(m.name);
            return `
              <a class="fm-mirror-pill" href="${esc(m.url)}" target="_blank" rel="nofollow noopener noreferrer">
                <span class="fm-mirror-name">${esc(parsed.label)}</span>
                ${parsed.city ? `<span class="fm-mirror-city">${esc(parsed.city)}</span>` : ''}
              </a>
            `;
          }).join('')}
        </div>
      `;
    } else if (isTv && links.mirrors?.length) {
      const mirrorChevron = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
      mirrorHtml = `
        <div class="fm-sec-title">${esc(wt('mirrorsSeriesTitle'))}</div>
        <div class="fm-acc-list">
          ${links.mirrors.slice(0, 6).map((s) => `
            <div class="fm-acc-item">
              <button class="fm-acc-head" type="button" aria-expanded="false">
                <span class="fm-acc-left">
                  <span class="fm-s-badge">S${esc(s.season)}</span>
                  <span class="fm-s-info">
                    <span class="fm-s-title">${esc(wt('season'))} ${esc(s.season)}</span>
                    <span class="fm-s-meta">${esc(s.links.length)} ${esc(wt('qualitiesUnit'))}</span>
                  </span>
                </span>
                <span class="fm-acc-chev">${mirrorChevron}</span>
              </button>
              <div class="fm-acc-body" style="padding-top:10px;">
                <div class="fm-pills">
                  ${s.links.map((l) => `
                    <a class="fm-pill" href="${esc(l.url)}" target="_blank" rel="nofollow noopener noreferrer">${esc(l.label)}</a>
                  `).join('')}
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }

    updateFabCount(linkCount);

    contentEl.innerHTML = `
      <div class="fm-hero">
        ${poster ? `<img class="fm-poster" src="${esc(poster)}" alt="${esc(enTitle)}">` : ''}
        <div class="fm-hero-info">
          <div class="fm-title">${esc(enTitle)}</div>
          <div class="fm-meta">
            ${media.rating ? `<span class="fm-meta-pill rating">★ ${esc(media.rating)}/10</span>` : ''}
            ${media.year ? `<span class="fm-meta-pill">${esc(media.year)}</span>` : ''}
            ${media.runtime ? `<span class="fm-meta-pill">${esc(media.runtime)} ${esc(wt('minutes'))}</span>` : ''}
            ${media.imdbId ? `<span class="fm-meta-pill imdb">${esc(media.imdbId)}</span>` : ''}
          </div>
          ${overview ? `<p class="fm-desc">${esc(overview)}</p>` : ''}
        </div>
      </div>
      ${directHtml}
      ${mirrorHtml}
      ${!directHtml && !mirrorHtml ? `<div class="fm-msg">${esc(wt('noLinks'))}</div>` : ''}
      <div class="fm-actions">
        <button class="fm-btn" id="fmOpenDetailsBtn" type="button">${esc(wt('fullDetails'))}</button>
        ${links.subtitleUrl ? `<a class="fm-btn fm-btn-sec" href="${esc(links.subtitleUrl)}" target="_blank" rel="nofollow noopener noreferrer">${esc(wt('subtitle'))}</a>` : ''}
        <a class="fm-btn fm-btn-sec" href="${esc(links.sitePageUrl)}" target="_blank" rel="noopener noreferrer">${esc(wt('viewSite'))}</a>
      </div>
    `;

    contentEl.querySelectorAll('.fm-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        activeFilter = tab.dataset.filter || 'all';
        renderResult(contentEl, res);
      });
    });

    contentEl.querySelectorAll('.fm-acc-head').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.fm-acc-item');
        if (!item) return;
        const willOpen = !item.classList.contains('is-open');
        item.classList.toggle('is-open', willOpen);
        btn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      });
    });

    contentEl.querySelectorAll('.fm-q-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        const gIdx = tab.dataset.group;
        const qIdx = tab.dataset.qidx;
        const item = tab.closest('.fm-acc-item');
        if (!item) return;
        item.querySelectorAll(`.fm-q-tab[data-group="${gIdx}"]`).forEach((t) => {
          const active = t.dataset.qidx === qIdx;
          t.classList.toggle('active', active);
          t.setAttribute('aria-selected', active ? 'true' : 'false');
        });
        item.querySelectorAll(`.fm-ep-panel[data-group="${gIdx}"]`).forEach((p) => {
          p.classList.toggle('active', p.dataset.qidx === qIdx);
        });
      });
    });

    const retryBtn = contentEl.querySelector('#fmRetryDirectBtn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        linksLoaded = false;
        fetchAndRender();
      });
    }

    const detailsBtn = contentEl.querySelector('#fmOpenDetailsBtn');
    if (detailsBtn) {
      detailsBtn.addEventListener('click', () => {
        chrome.runtime.sendMessage({
          action: 'openDetailsPage',
          id: media.id,
          type: media.type,
          lang: currentLang
        });
      });
    }
  }

  function fetchAndRender() {
    if (!shadowRoot || !lastDetected || linksLoaded) return;
    const contentEl = shadowRoot.querySelector('#fmContent');
    if (!contentEl) return;
    linksLoaded = true;
    contentEl.innerHTML = `<div class="fm-msg">${esc(wt('loading'))}</div>`;

    chrome.runtime.sendMessage(
      { action: 'resolveAndFetchLinks', payload: { ...lastDetected, lang: currentLang } },
      (res) => {
        if (chrome.runtime.lastError) {
          contentEl.innerHTML = `<div class="fm-err">${esc(wt('connError'))}</div>`;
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
    lastResult = null;
    activeFilter = 'all';

    const host = document.createElement('div');
    host.id = HOST_ID;
    shadowRoot = host.attachShadow({ mode: 'open' });

    const label = detected.originalTitle || detected.title || '';
    ensureFontLoaded();
    shadowRoot.innerHTML = `
      <style>${getWidgetStyles()}</style>
      <div class="fm-root ${currentLang === 'en' ? 'is-en' : ''}" id="fmRoot">
        <div class="fm-panel" id="fmPanel">
          <div class="fm-header">
            <div class="fm-brand-wrap">
              <div class="fm-logo">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="#020617" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>
              </div>
              <div>
                <span class="fm-brand" id="fmBrand">${esc(wt('brand'))}</span>
                <span class="fm-status" id="fmStatus">${esc(wt('statusDetected'))}</span>
              </div>
            </div>
            <div class="fm-header-actions">
              <div class="fm-lang-switch" role="group" aria-label="Language">
                <button class="fm-lang-btn ${currentLang === 'fa' ? 'active' : ''}" data-lang="fa" type="button">FA</button>
                <button class="fm-lang-btn ${currentLang === 'en' ? 'active' : ''}" data-lang="en" type="button">EN</button>
              </div>
              <button class="fm-close" id="fmClose" type="button" title="${esc(wt('close'))}">×</button>
            </div>
          </div>
          <div class="fm-body" id="fmContent">
            <div class="fm-msg">${esc(label)}</div>
          </div>
        </div>
        <button class="fm-fab" id="fmFab" type="button" title="${esc(wt('fabTitle'))}">
          <span class="fm-dot"></span>
          <span id="fmFabText">${esc(wt('fabText'))}</span>
          <span class="fm-fab-count" id="fmFabCount"></span>
        </button>
      </div>
    `;

    const panel = shadowRoot.querySelector('#fmPanel');
    const fab = shadowRoot.querySelector('#fmFab');
    const closeBtn = shadowRoot.querySelector('#fmClose');
    const contentEl = shadowRoot.querySelector('#fmContent');

    fab.addEventListener('click', () => {
      panelOpen = !panelOpen;
      panel.classList.toggle('open', panelOpen);
      if (panelOpen) fetchAndRender();
    });

    closeBtn.addEventListener('click', () => {
      panelOpen = false;
      panel.classList.remove('open');
    });

    shadowRoot.querySelectorAll('.fm-lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextLang = btn.dataset.lang === 'en' ? 'en' : 'fa';
        if (nextLang === currentLang) return;
        saveStoredLang(nextLang);
        applyWidgetChrome();
        if (lastResult && lastResult.ok) {
          renderResult(contentEl, lastResult);
        } else if (panelOpen) {
          linksLoaded = false;
          fetchAndRender();
        }
      });
    });

    document.documentElement.appendChild(host);
  }

  function scanPage() {
    const detected = detectMedia();
    if (detected) {
      loadStoredLang(() => mountWidget(detected));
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

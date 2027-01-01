(function (global) {
  'use strict';

  const DEFAULT_CONFIG = {
    siteBaseUrl: 'https://freemovieir.github.io',
    tmdbApiKey: '1dc4cbf81f0accf4fa108820d551dafc',
    proxyBaseUrl: 'https://odd-disk-9903.armin-apple816467.workers.dev/',
    backupTmdbBaseUrl: 'https://zxcode.ir/3/',
    imageBaseUrl: 'https://image.tmdb.org/t/p/',
    proxyImageBaseUrl: 'https://wsrv.nl/?url=image.tmdb.org/t/p/',
    directApiBase: 'https://winappserver.com/playstore/api/',
    directApiKey: '1661e8b60126d9f9',
    requestTimeoutMs: 12000,
    configCacheTtlMs: 1000 * 60 * 60 * 6 // 6 hours
  };

  const ALMAS_MOVIE_SERVERS = [
    { name: 'اصلی (Berlin)', nameEn: 'Primary (Berlin)', baseUrl: 'https://berlin.saymyname.website' },
    { name: 'کمکی ۱ (Tokyo)', nameEn: 'Mirror 1 (Tokyo)', baseUrl: 'https://tokyo.saymyname.website' },
    { name: 'کمکی ۲ (Nairobi)', nameEn: 'Mirror 2 (Nairobi)', baseUrl: 'https://nairobi.saymyname.website' }
  ];

  const LABEL_NOISE = /(دانلود|با\s*کیفیت|کیفیت|لینک|مستقیم|فیلم|سریال|قسمت|نسخه|کامل|\bdownload\b|\blink\b|moviejavan|مووی\s*جوان)/gi;
  const TITLE_NOISE_PATTERNS = [
    /\s*[-|–—:]\s*(IMDb|Rotten Tomatoes|TMDb|The Movie Database|Metacritic|Wikipedia|Letterboxd|Netflix|Prime Video|Disney\+|Max|Hulu|Apple TV\+?|Paramount\+|Peacock|Crunchyroll|MUBI|Watch Online.*|FreeMovie.*|فیری مووی.*|Zarfilm.*|زرفیلم.*|زر فیلم.*|Zhomis.*|ژومیس.*|DigiMoviez.*|دیجی موویز.*|Filmo.*|فیلمو.*|FilmParsi.*|فیلم پارسی.*|MovieSho.*|مووی شو.*|MovieLandz.*|مووی لندز.*|UpTVs.*|آپ تی وی.*|Filimo.*|فیلیمو.*|Namava.*|نماوا.*|Filmnet.*|فیلم‌?نت.*|Sheyda.*|شیدا.*|GapFilm.*|گپ‌?فیلم.*|Tamashakhoneh.*|تماشاخونه.*|Lenz.*|لنز.*|Telewebion.*|تلوبیون.*|Hashure.*|هاشور.*|30nama.*|۳۰نما.*|30نما.*|AvaMovie.*|آوامووی.*|AlmasMovie.*|الماس مووی.*|MoboMovies.*|موبوموویز.*|ValaMovie.*|والامووی.*|KingMovie.*|کینگ مووی.*|Film2Movie.*|فیلم تو مووی.*|Bia2Movies.*|بیا تو موویز.*|DonyayeSerial.*|دنیای سریال.*|NightMovie.*|نایت مووی.*|HexDownload.*|هگز دانلود.*|SalamDL.*|سلام دانلود.*|MovieKade.*|مووی کده.*|TinyMoviez.*|تاینی موویز.*|FazFilm.*|فازفیلم.*|FilmBan.*|فیلم‌?بان.*|TakMovie.*|تک مووی.*|MyMoviz.*|مای موویز.*|Movie-?Chi.*|مووی چی.*|9Movie.*|BoxMovie.*|باکس مووی.*|BankMoviez.*|بانک موویز.*|FamilyMovie.*|فمیلی مووی.*|NovaMovie.*|نوا مووی.*|BolbolKhaan.*|بلبل خان.*|Maviz.*|ماویز.*|KhaneCinema.*|خانه سینما.*|StreamWide.*|KargadanMovie.*|کرگدن مووی.*|F2Medi.*|Cinema-?Tika.*|سینما تیکا.*|SarvNema.*|سرونما.*|HydraHD.*|FlyStream.*|HexDL.*|UpMedia.*|DLRoozane.*|Doostihaa.*|دوستی‌ها.*|EmpireBestTV.*|FilmKio.*|فیلمکیو.*|GolchinDL.*|گلچین دانلود.*|iMovies-?DL.*|AnimeBin.*|FilmAz.*|FilmYar.*|DarkNama.*|CinemaFreak.*|MerciMovie.*|MiraMovie.*|UncutMovie.*|ShowFilix.*|BamaBin.*|Limo\.?Film.*|FardaDL.*|BCMovie.*|BlueMovie.*|LianMovie.*|FilmKade.*|FilmZi.*|ZardFilm.*|Cineby.*|ZedMovie.*|JustWatch.*|Trakt.*|Simkl.*|TV Time.*|Serializd.*|MyAnimeList.*|AniList.*|Plex.*|Tubi.*|Pluto TV.*|Kanopy.*|Viki.*|HIDIVE.*|Shudder.*|Criterion.*|AllMovie.*|AlloCiné.*|Filmweb.*|Kinopoisk.*|SensCritique.*|Box Office Mojo.*|TVI.*|KoreFa.*|Koreefa.*|کره‌?فا.*|کره فا.*).*$/i,
    /\s*\|\s*.*$/,
    /^(\s*(دانلود|تماشای\s*آنلاین|مشاهده)\s+)?(فیلم|سریال|انیمیشن|مستند|مینی\s*سریال)\s+((چینی|کره‌ای|کره\s*ای|ژاپنی|تایلندی|تایوانی|ترکی|هندی|آمریکایی|انگلیسی|فرانسوی|آلمانی|ایتالیایی|اسپانیایی|روسی|خارجی|ایرانی|آسیایی)\s+)?/i,
    /\s*((با|همراه\s*با)\s+)?(دانلود\s*(فیلم|سریال|انیمیشن)|تماشای\s*آنلاین|زیرنویس\s*(فارسی|چسبیده)|دوبله\s*فارسی|بدون\s*سانسور|با\s*لینک\s*مستقیم|لینک\s*مستقیم|کیفیت\s*(عالی|خوب|بالا)|نسخه\s*کامل|کامل\s*رایگان|فصل\s*\d+|قسمت\s*\d+).*$/i,
    /\s*\(\s*(?:TV Series|TV Mini Series|Movie|Film)?\s*\d{4}[^)]*\)\s*$/i,
    /\s*\b(1080p|720p|480p|2160p|4K|HDRip|BluRay|WEB-DL|WEBRip|x264|x265|HEVC)\b.*$/i
  ];

  const CONFIG_CACHE_KEY = 'fm_remote_config_v1';
  let activeConfig = { ...DEFAULT_CONFIG };
  let configPromise = null;

  function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]
    ));
  }

  function safeUrl(raw) {
    try {
      const u = new URL(String(raw || ''));
      return (u.protocol === 'http:' || u.protocol === 'https:') ? u.href : '';
    } catch {
      return '';
    }
  }

  function norm(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function cleanLabel(value) {
    return String(value || '')
      .replace(/[*\u25ba\u21e9^]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractYear(rawText) {
    const match = String(rawText || '').match(/\b(19\d{2}|20[0-3]\d)\b/);
    return match ? match[1] : '';
  }

  function extractEnglishSegment(rawText) {
    const cleaned = cleanPageTitle(rawText);
    const match = cleaned.match(/[A-Za-z][A-Za-z0-9\s:'"&!.,?\-]+/);
    if (!match) return '';
    const candidate = match[0].replace(/\s+/g, ' ').trim();
    return candidate.length >= 2 ? candidate : '';
  }

  function cleanPageTitle(rawTitle) {
    let title = String(rawTitle || '').trim();
    if (!title) return '';
    for (const pattern of TITLE_NOISE_PATTERNS) {
      title = title.replace(pattern, '');
    }
    return title
      .replace(/\s+\b(19\d{2}|20[0-3]\d)\b\s*$/g, '')
      .replace(/^[\s\-–—:|]+|[\s\-–—:|]+$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatSize(raw) {
    const mb = parseFloat(String(raw || '').replace(/[^\d.]/g, ''));
    if (!Number.isFinite(mb) || mb <= 0) return '';
    return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${Math.round(mb)} MB`;
  }

  function describeLabel(label) {
    const text = cleanLabel(label);
    const match = text.match(/(2160|1440|1080|720|480|360)\s*p/i);
    const quality = match ? `${match[1]}p` : '';
    const hint = text
      .replace(/(2160|1440|1080|720|480|360)\s*p/gi, ' ')
      .replace(LABEL_NOISE, ' ')
      .replace(/[()\[\]«»|/\\-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return { quality, hint };
  }

  function tmdbLang(lang) {
    return lang === 'fa' || lang === 'fa-IR' ? 'fa-IR' : 'en-US';
  }

  function posterUrl(path, size = 'w300') {
    if (!path) return '';
    return `${activeConfig.imageBaseUrl}${size}${path}`;
  }

  function englishTitle(item) {
    if (!item) return 'Untitled';
    return item.english_title || item.original_title || item.original_name || item.title || item.name || 'Untitled';
  }

  function englishPosterPath(item) {
    if (!item) return '';
    return item.english_poster_path || item.poster_path || '';
  }

  async function fetchWithTimeout(url, timeoutMs = activeConfig.requestTimeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  function storageGet(key) {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(key, (res) => resolve(res ? res[key] : undefined));
      } else {
        resolve(undefined);
      }
    });
  }

  function storageSet(obj) {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set(obj, () => resolve());
      } else {
        resolve();
      }
    });
  }

  // Sync proxyBaseUrl & tmdbApiKey from https://freemovieir.github.io/js/config.js
  async function loadConfig() {
    if (configPromise) return configPromise;
    configPromise = (async () => {
      const cached = await storageGet(CONFIG_CACHE_KEY);
      if (cached && cached.exp > Date.now() && cached.cfg) {
        activeConfig = { ...DEFAULT_CONFIG, ...cached.cfg };
        return activeConfig;
      }
      try {
        const res = await fetchWithTimeout(`${DEFAULT_CONFIG.siteBaseUrl}/js/config.js`, 6000);
        if (res.ok) {
          const text = await res.text();
          const parsed = {};
          const proxyMatch = text.match(/proxyBaseUrl\s*:\s*['"]([^'"]+)['"]/);
          const keyMatch = text.match(/tmdbApiKey\s*:\s*['"]([^'"]+)['"]/);
          const imgMatch = text.match(/imageBaseUrl\s*:\s*['"]([^'"]+)['"]/);
          if (proxyMatch && safeUrl(proxyMatch[1])) parsed.proxyBaseUrl = proxyMatch[1];
          if (keyMatch && keyMatch[1].length > 8) parsed.tmdbApiKey = keyMatch[1];
          if (imgMatch && safeUrl(imgMatch[1])) parsed.proxyImageBaseUrl = imgMatch[1];
          activeConfig = { ...DEFAULT_CONFIG, ...parsed };
          await storageSet({
            [CONFIG_CACHE_KEY]: {
              cfg: parsed,
              exp: Date.now() + DEFAULT_CONFIG.configCacheTtlMs
            }
          });
        }
      } catch {
        // Offline or blocked; keep DEFAULT_CONFIG
      }
      return activeConfig;
    })();
    return configPromise;
  }

  function proxify(url) {
    const base = activeConfig.proxyBaseUrl || DEFAULT_CONFIG.proxyBaseUrl;
    return `${base}?url=${encodeURIComponent(url)}`;
  }

  async function fetchJsonWithFallback(urls, timeoutMs = activeConfig.requestTimeoutMs) {
    let lastError = null;
    for (const url of urls) {
      if (!url) continue;
      try {
        const res = await fetchWithTimeout(url, timeoutMs);
        if (!res.ok) {
          lastError = new Error(`HTTP ${res.status}`);
          continue;
        }
        return await res.json();
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('Network error');
  }

  async function tmdbFetch(endpoint, params = {}) {
    await loadConfig();
    const qs = new URLSearchParams({
      api_key: activeConfig.tmdbApiKey,
      ...params
    }).toString();
    const cleanEndpoint = endpoint.replace(/^\/+/, '');
    const mainUrl = `https://api.themoviedb.org/3/${cleanEndpoint}?${qs}`;
    const proxyUrl = proxify(mainUrl);
    const backupUrl = `${activeConfig.backupTmdbBaseUrl}${cleanEndpoint}?${qs}`;
    return fetchJsonWithFallback([proxyUrl, mainUrl, backupUrl]);
  }

  async function searchMulti(query) {
    const data = await tmdbFetch('search/multi', {
      query: String(query || '').trim(),
      language: 'en-US',
      page: '1'
    });
    const results = Array.isArray(data?.results) ? data.results : [];
    return results.filter((r) => r.media_type === 'movie' || r.media_type === 'tv');
  }

  async function findByImdbId(imdbId, lang = 'fa') {
    const cleanId = String(imdbId || '').trim().toLowerCase();
    if (!/^tt\d{5,10}$/.test(cleanId)) return null;
    const data = await tmdbFetch(`find/${encodeURIComponent(cleanId)}`, {
      external_source: 'imdb_id',
      language: tmdbLang(lang)
    });
    if (Array.isArray(data?.movie_results) && data.movie_results.length) {
      return { id: data.movie_results[0].id, type: 'movie', item: data.movie_results[0] };
    }
    if (Array.isArray(data?.tv_results) && data.tv_results.length) {
      return { id: data.tv_results[0].id, type: 'tv', item: data.tv_results[0] };
    }
    return null;
  }

  async function resolveMedia({ imdbId, title, originalTitle, year, type, lang = 'fa' }) {
    // 1. Highest precision: IMDb ID lookup
    if (imdbId) {
      try {
        const found = await findByImdbId(imdbId, lang);
        if (found) {
          const details = await getDetails(found.id, found.type, lang);
          return { id: found.id, type: found.type, details };
        }
      } catch {
        // Fallback to title search
      }
    }

    // 2. Fallback: smart title + year search
    const queries = [...new Set([originalTitle, title].map((q) => cleanPageTitle(q)).filter((q) => q.length >= 2))];
    const wantYear = String(year || '').slice(0, 4);
    const wantType = type === 'tv' ? 'tv' : (type === 'movie' ? 'movie' : '');

    for (const q of queries) {
      try {
        const results = await searchMulti(q, lang);
        if (!results.length) continue;
        const normQ = norm(q);
        const scored = [...results].sort((a, b) => {
          const score = (r) => {
            let s = 0;
            const rt = norm(r.title || r.name);
            const rot = norm(r.original_title || r.original_name);
            const ry = (r.release_date || r.first_air_date || '').slice(0, 4);
            if (rt === normQ || rot === normQ) s += 12;
            else if (rt.includes(normQ) || rot.includes(normQ)) s += 5;
            if (wantYear && ry === wantYear) s += 8;
            if (wantType && r.media_type === wantType) s += 3;
            s += Math.min(2, (r.popularity || 0) / 100);
            return s;
          };
          return score(b) - score(a);
        });
        const best = scored[0];
        if (best) {
          const bestType = best.media_type === 'tv' ? 'tv' : 'movie';
          const details = await getDetails(best.id, bestType, lang);
          return { id: best.id, type: bestType, details };
        }
      } catch {
        // try next query
      }
    }
    return null;
  }

  async function getDetails(id, type = 'movie', lang = 'fa') {
    const endpoint = type === 'tv' ? 'tv' : 'movie';
    const wantFa = tmdbLang(lang) === 'fa-IR';
    const enPromise = tmdbFetch(`${endpoint}/${encodeURIComponent(id)}`, {
      language: 'en-US',
      append_to_response: 'external_ids'
    });
    if (!wantFa) {
      const en = await enPromise;
      return {
        ...en,
        english_title: en.title || en.name || en.original_title || en.original_name || '',
        english_poster_path: en.poster_path || '',
        overview_en: en.overview || '',
        overview_fa: '',
        genres_en: en.genres || [],
        genres_fa: []
      };
    }

    const faPromise = tmdbFetch(`${endpoint}/${encodeURIComponent(id)}`, {
      language: 'fa-IR',
      append_to_response: 'external_ids'
    }).catch(() => null);

    const [en, fa] = await Promise.all([enPromise, faPromise]);
    const faOverview = (fa && typeof fa.overview === 'string' && fa.overview.trim()) ? fa.overview.trim() : '';
    const enOverview = (en && typeof en.overview === 'string' && en.overview.trim()) ? en.overview.trim() : '';
    const faGenres = Array.isArray(fa?.genres) ? fa.genres : [];
    const enGenres = Array.isArray(en?.genres) ? en.genres : [];

    return {
      ...en,
      // Always keep English title & English poster
      english_title: en.title || en.name || en.original_title || en.original_name || '',
      english_poster_path: en.poster_path || fa?.poster_path || '',
      title: en.title || en.name || '',
      name: en.name || en.title || '',
      poster_path: en.poster_path || fa?.poster_path || '',
      // Prefer Persian description & genres with clean English fallback
      overview: faOverview || enOverview,
      overview_fa: faOverview,
      overview_en: enOverview,
      genres: faGenres.length ? faGenres : enGenres,
      genres_fa: faGenres,
      genres_en: enGenres,
      runtime: en.runtime || fa?.runtime || 0,
      episode_run_time: en.episode_run_time || fa?.episode_run_time || []
    };
  }

  async function getNowPlaying() {
    const data = await tmdbFetch('movie/now_playing', { language: 'en-US', page: '1' });
    return Array.isArray(data?.results) ? data.results : [];
  }

  async function getOnTheAir() {
    const data = await tmdbFetch('tv/on_the_air', { language: 'en-US', page: '1' });
    return Array.isArray(data?.results) ? data.results : [];
  }

  async function getLatestAnimations() {
    const data = await tmdbFetch('discover/movie', {
      language: 'en-US',
      with_genres: '16',
      sort_by: 'popularity.desc',
      page: '1'
    });
    return Array.isArray(data?.results) ? data.results : [];
  }

  function directApiUrl(endpoint, extra) {
    return `${activeConfig.directApiBase}${endpoint}?api_secret_key=${activeConfig.directApiKey}&&version=4.5.0&&sp=1&&country=IR${extra ? `&&${extra}` : ''}`;
  }

  async function directApiFetch(endpoint, extra) {
    await loadConfig();
    const url = directApiUrl(endpoint, extra);
    // Match freemovieir.github.io: go through its Cloudflare Worker proxy first, fallback direct
    return fetchJsonWithFallback([proxify(url), url], 15000);
  }

  function rankCandidates(items, targetTitle, targetYear) {
    const wantTitle = norm(targetTitle);
    const wantYear = String(targetYear || '').slice(0, 4);
    return [...items].sort((a, b) => {
      const score = (item) => {
        const t = norm(item.title);
        const y = String(item.release || '').slice(0, 4);
        let s = 0;
        if (t && wantTitle && t === wantTitle) s += 10;
        else if (t && wantTitle && t.includes(wantTitle)) s += 4;
        if (wantYear && y === wantYear) s += 5;
        return s;
      };
      return score(b) - score(a);
    });
  }

  async function findDirectDetail({ title, originalTitle, imdbId, type, year }) {
    const queries = [...new Set([originalTitle, title].map((t) => String(t || '').trim()).filter(Boolean))];
    if (!queries.length) return null;

    const bucket = type === 'tv' || type === 'tvseries' ? 'tvseries' : 'movie';
    const seen = new Set();
    const candidates = [];

    for (const q of queries) {
      try {
        const data = await directApiFetch('search', `q=${encodeURIComponent(q)}`);
        const list = Array.isArray(data?.[bucket]) ? data[bucket] : [];
        for (const item of list) {
          if (item?.videos_id && !seen.has(item.videos_id)) {
            seen.add(item.videos_id);
            candidates.push(item);
          }
        }
      } catch {
        // continue to next query
      }
    }

    if (!candidates.length) return null;

    const targetTitle = originalTitle || title;
    const ranked = rankCandidates(candidates, targetTitle, year).slice(0, 4);
    const wantImdb = String(imdbId || '').toLowerCase();
    const wantTitles = new Set([norm(originalTitle), norm(title)].filter(Boolean));
    const wantYear = String(year || '').slice(0, 4);

    for (const item of ranked) {
      try {
        const detail = await directApiFetch(
          'get_single_details',
          `type=${bucket}&&id=${encodeURIComponent(item.videos_id)}`
        );
        if (!detail || typeof detail !== 'object') continue;
        const gotImdb = String(detail.imdbid || '').toLowerCase();
        if (wantImdb && gotImdb && gotImdb === wantImdb) {
          return detail;
        }
        if (!wantImdb || !gotImdb) {
          const gotYear = String(detail.release || '').slice(0, 4);
          if (wantTitles.has(norm(detail.title)) && (!wantYear || gotYear === wantYear)) {
            return detail;
          }
        }
      } catch {
        // try next candidate
      }
    }
    return null;
  }

  function extractMovieLinks(detail) {
    if (!detail) return [];
    const raw = Array.isArray(detail.download_links) && detail.download_links.length
      ? detail.download_links
      : (Array.isArray(detail.videos) ? detail.videos : []);

    const seen = new Set();
    const out = [];
    for (const entry of raw) {
      const url = safeUrl(entry.download_url || entry.file_url);
      if (!url || seen.has(url)) continue;
      const label = cleanLabel(entry.label);
      if (/تیزر|trailer/i.test(label) || /\/teaser\//i.test(url)) continue;
      seen.add(url);
      const { quality, hint } = describeLabel(label);
      out.push({ quality, hint, url, size: formatSize(entry.file_size), label });
    }
    return out;
  }

  function extractSeasons(detail) {
    if (!detail || !Array.isArray(detail.season)) return [];
    return detail.season
      .map((s) => {
        const episodes = (Array.isArray(s.episodes) ? s.episodes : [])
          .map((ep) => {
            const url = safeUrl(ep.file_url || ep.download_url);
            if (!url) return null;
            return {
              name: cleanLabel(ep.episodes_name) || String(ep.order || ''),
              order: parseInt(ep.order, 10) || 0,
              url,
              size: formatSize(ep.file_size)
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.order - b.order);
        if (!episodes.length) return null;
        return {
          name: cleanLabel(s.seasons_name) || 'فصل',
          episodes
        };
      })
      .filter(Boolean);
  }

  // Same mirror servers used by freemovieir.github.io/movie/movie.js & series/series.js
  function getMirrorLinks({ type, imdbId, year, numberOfSeasons = 1 }) {
    if (!imdbId) return [];
    if (type === 'tv' || type === 'tvseries') {
      const seasons = Math.max(1, parseInt(numberOfSeasons, 10) || 1);
      const out = [];
      for (let season = 1; season <= seasons; season++) {
        const links = [];
        for (let quality = 1; quality <= 4; quality++) {
          links.push({
            label: `Q${quality}`,
            url: `https://subtitle.saymyname.website/DL/filmgir/?i=${encodeURIComponent(imdbId)}&f=${season}&q=${quality}`
          });
        }
        out.push({ season, links });
      }
      return out;
    }

    if (!year) return [];
    const imdbShort = String(imdbId).replace(/^tt/i, '');
    return ALMAS_MOVIE_SERVERS.map((server) => ({
      name: server.name,
      nameEn: server.nameEn,
      url: `${server.baseUrl}/Movies/${encodeURIComponent(String(year).slice(0, 4))}/${encodeURIComponent(imdbShort)}/`
    }));
  }

  function getSubtitleUrl({ imdbId, title }) {
    if (!imdbId) return '';
    return `http://subtitlestar.com/go-to.php?imdb-id=${encodeURIComponent(imdbId)}&movie-name=${encodeURIComponent(title || '')}`;
  }

  function getSitePageUrl({ type, id }) {
    const section = (type === 'tv' || type === 'tvseries') ? 'series' : 'movie';
    return `${DEFAULT_CONFIG.siteBaseUrl}/${section}/?id=${encodeURIComponent(id)}`;
  }

  function getBrokenReportUrl({ title, year, imdbId, tmdbId, label, url }) {
    const issueTitle = `گزارش لینک خراب: ${title || ''} (${year || ''}) ${label || ''}`.trim();
    const issueBody = [
      `عنوان: ${title || ''}`,
      `سال: ${year || ''}`,
      `IMDb: ${imdbId || ''}`,
      `TMDb: ${tmdbId || ''}`,
      `منبع: ${label || ''}`,
      `لینک: ${url || ''}`,
      `منبع گزارش: FreeMovie Chrome Extension`
    ].join('\n');
    return `https://github.com/FreeMovieIR/freemovieir.github.io/issues/new?title=${encodeURIComponent(issueTitle)}&body=${encodeURIComponent(issueBody)}`;
  }

  // High-level helper: resolve all freemovieir.github.io download data for a TMDb item
  async function getAllDownloadLinks({ id, type, title, originalTitle, imdbId, year, numberOfSeasons }) {
    const isTv = type === 'tv' || type === 'tvseries';
    const detail = await findDirectDetail({
      title,
      originalTitle,
      imdbId,
      type: isTv ? 'tvseries' : 'movie',
      year
    }).catch(() => null);

    const directMovies = isTv ? [] : extractMovieLinks(detail);
    const directSeasons = isTv ? extractSeasons(detail) : [];
    const mirrors = getMirrorLinks({ type: isTv ? 'tv' : 'movie', imdbId, year, numberOfSeasons });
    const subtitleUrl = getSubtitleUrl({ imdbId, title: originalTitle || title });
    const sitePageUrl = getSitePageUrl({ type: isTv ? 'tv' : 'movie', id });

    return {
      directMovies,
      directSeasons,
      mirrors,
      subtitleUrl,
      sitePageUrl
    };
  }

  global.FreeMovieExtApi = {
    DEFAULT_CONFIG,
    escapeHtml,
    safeUrl,
    cleanPageTitle,
    extractYear,
    extractEnglishSegment,
    tmdbLang,
    posterUrl,
    englishTitle,
    englishPosterPath,
    loadConfig,
    searchMulti,
    findByImdbId,
    resolveMedia,
    getDetails,
    getNowPlaying,
    getOnTheAir,
    getLatestAnimations,
    findDirectDetail,
    extractMovieLinks,
    extractSeasons,
    getMirrorLinks,
    getSubtitleUrl,
    getSitePageUrl,
    getBrokenReportUrl,
    getAllDownloadLinks
  };
})(typeof self !== 'undefined' ? self : window);

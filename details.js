(function () {
  'use strict';

  const api = window.FreeMovieExtApi;
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id') || params.get('movieId');
  const type = params.get('type') === 'tv' ? 'tv' : 'movie';
  const lang = params.get('lang') === 'en' ? 'en' : 'fa';

  const isFa = lang === 'fa';
  document.documentElement.lang = lang;
  document.documentElement.dir = isFa ? 'rtl' : 'ltr';
  document.getElementById('brandName').textContent = isFa ? 'فیری مووی' : 'FreeMovie';
  document.getElementById('backButton').textContent = isFa ? 'بستن' : 'Close';

  function renderDirectMovieLinks(links, ctx) {
    if (!links || !links.length) return '';
    const rows = links.map((item) => {
      const label = item.quality || item.hint || (isFa ? 'دانلود' : 'Download');
      const reportUrl = api.getBrokenReportUrl({
        title: ctx.title,
        year: ctx.year,
        imdbId: ctx.imdbId,
        tmdbId: ctx.tmdbId,
        label,
        url: item.url
      });
      return `
        <div class="dl-row">
          <a class="dl-chip" href="${api.escapeHtml(item.url)}" target="_blank" rel="nofollow noopener noreferrer">
            ${item.quality ? `<span class="dl-badge" dir="ltr">${api.escapeHtml(item.quality)}</span>` : ''}
            <span class="dl-meta">
              <span class="dl-name">${api.escapeHtml(item.hint || item.label || label)}</span>
              ${item.size ? `<span class="dl-size" dir="ltr">${api.escapeHtml(item.size)}</span>` : ''}
            </span>
            <span aria-hidden="true">⬇</span>
          </a>
          <a class="player-pill vlc" href="${api.escapeHtml(`vlc://${item.url}`)}" title="${isFa ? 'پخش در VLC' : 'Play in VLC'}">VLC</a>
          <a class="player-pill pot" href="${api.escapeHtml(`potplayer://${item.url}`)}" title="${isFa ? 'پخش در PotPlayer' : 'Play in PotPlayer'}">Pot</a>
          <a class="report-btn" href="${api.escapeHtml(reportUrl)}" target="_blank" rel="nofollow noopener noreferrer"
             title="${isFa ? 'گزارش خرابی' : 'Report broken link'}">!</a>
        </div>
      `;
    }).join('');

    return `
      <div class="dl-block">
        <div class="section-title" style="margin-top: 0;">
          <span>${isFa ? 'لینک‌های مستقیم (freemovieir.github.io)' : 'Direct Links (freemovieir.github.io)'}</span>
          <span class="muted">${links.length} ${isFa ? 'لینک' : 'links'}</span>
        </div>
        <div class="dl-grid">${rows}</div>
        <p class="muted" style="margin-top: 10px;">
          ${isFa ? 'لینک‌های مستقیم زمان‌دار هستند؛ در صورت نیاز صفحه را دوباره بارگذاری کنید.' : 'Direct links are time-limited; reload if a link expires.'}
        </p>
      </div>
    `;
  }

  function renderDirectSeriesLinks(seasons, ctx) {
    if (!seasons || !seasons.length) return '';
    const seasonsHtml = seasons.map((season) => {
      const epsHtml = season.episodes.map((ep) => {
        const label = ep.name ? (isFa ? `قسمت ${ep.name}` : `Ep ${ep.name}`) : (isFa ? 'دانلود' : 'Download');
        const reportUrl = api.getBrokenReportUrl({
          title: ctx.title,
          year: ctx.year,
          imdbId: ctx.imdbId,
          tmdbId: ctx.tmdbId,
          label: `${season.name} - ${label}`,
          url: ep.url
        });
        return `
          <div class="dl-row">
            <a class="dl-chip" href="${api.escapeHtml(ep.url)}" target="_blank" rel="nofollow noopener noreferrer">
              <span class="dl-meta">
                <span class="dl-name">${api.escapeHtml(label)}</span>
                ${ep.size ? `<span class="dl-size" dir="ltr">${api.escapeHtml(ep.size)}</span>` : ''}
              </span>
              <span aria-hidden="true">⬇</span>
            </a>
            <a class="player-pill vlc" href="${api.escapeHtml(`vlc://${ep.url}`)}" title="${isFa ? 'پخش در VLC' : 'Play in VLC'}">VLC</a>
            <a class="player-pill pot" href="${api.escapeHtml(`potplayer://${ep.url}`)}" title="${isFa ? 'پخش در PotPlayer' : 'Play in PotPlayer'}">Pot</a>
            <a class="report-btn" href="${api.escapeHtml(reportUrl)}" target="_blank" rel="nofollow noopener noreferrer"
               title="${isFa ? 'گزارش خرابی' : 'Report broken link'}">!</a>
          </div>
        `;
      }).join('');

      return `
        <div class="season-block">
          <div class="season-title">${api.escapeHtml(season.name)}</div>
          <div class="dl-grid">${epsHtml}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="dl-block">
        <div class="section-title" style="margin-top: 0;">
          <span>${isFa ? 'لینک‌های مستقیم سریال' : 'Direct Series Links'}</span>
        </div>
        ${seasonsHtml}
      </div>
    `;
  }

  function renderMirrors(mirrors, ctx) {
    if (!mirrors || !mirrors.length) return '';
    if (type === 'tv') {
      const html = mirrors.map((s) => `
        <div class="season-block">
          <div class="season-title">${isFa ? `فصل ${s.season}` : `Season ${s.season}`}</div>
          <div class="quality-pills">
            ${s.links.map((l) => `
              <a class="btn btn-secondary btn-sm" href="${api.escapeHtml(l.url)}" target="_blank" rel="nofollow noopener noreferrer">
                ${api.escapeHtml(l.label)}
              </a>
            `).join('')}
          </div>
        </div>
      `).join('');
      return `
        <div class="dl-block">
          <div class="section-title" style="margin-top: 0;">
            <span>${isFa ? 'سرورهای کمکی سریال (الماس مووی)' : 'Series Mirror Servers (AlmasMovie)'}</span>
          </div>
          ${html}
        </div>
      `;
    }

    const html = mirrors.map((m) => {
      const serverName = isFa ? m.name : m.nameEn;
      const reportUrl = api.getBrokenReportUrl({
        title: ctx.title,
        year: ctx.year,
        imdbId: ctx.imdbId,
        tmdbId: ctx.tmdbId,
        label: serverName,
        url: m.url
      });
      return `
        <div class="dl-row">
          <a class="dl-chip" href="${api.escapeHtml(m.url)}" target="_blank" rel="nofollow noopener noreferrer">
            <span class="dl-meta">
              <span class="dl-name">${api.escapeHtml(serverName)}</span>
              <span class="dl-size">${isFa ? 'الماس مووی' : 'AlmasMovie'}</span>
            </span>
            <span aria-hidden="true">⬇</span>
          </a>
          <a class="report-btn" href="${api.escapeHtml(reportUrl)}" target="_blank" rel="nofollow noopener noreferrer"
             title="${isFa ? 'گزارش خرابی' : 'Report broken link'}">!</a>
        </div>
      `;
    }).join('');

    return `
      <div class="dl-block">
        <div class="section-title" style="margin-top: 0;">
          <span>${isFa ? 'سرورهای کمکی (الماس مووی)' : 'Mirror Servers (AlmasMovie)'}</span>
          <span class="muted">${mirrors.length} ${isFa ? 'سرور' : 'servers'}</span>
        </div>
        <div class="dl-grid">${html}</div>
      </div>
    `;
  }

  async function load() {
    const container = document.getElementById('details');
    if (!id) {
      container.innerHTML = `<p class="error-text">${isFa ? 'شناسه نامعتبر است.' : 'Invalid ID.'}</p>`;
      return;
    }

    try {
      const details = await api.getDetails(id, type, lang);
      const title = api.englishTitle ? api.englishTitle(details) : (details.original_title || details.original_name || details.title || details.name || '');
      const originalTitle = details.original_title || details.original_name || title;
      const releaseDate = details.release_date || details.first_air_date || '';
      const year = releaseDate.slice(0, 4);
      const rating = details.vote_average ? Number(details.vote_average).toFixed(1) : '—';
      const genres = (details.genres || []).map((g) => g.name).join(isFa ? '، ' : ', ');
      const posterPath = api.englishPosterPath ? api.englishPosterPath(details) : details.poster_path;
      const poster = api.posterUrl(posterPath, 'w500');
      const imdbId = details.external_ids?.imdb_id || details.imdb_id || '';
      const numberOfSeasons = details.number_of_seasons || 1;
      const siteUrl = api.getSitePageUrl({ type, id });

      document.title = `${title} — FreeMovie`;

      container.innerHTML = `
        <div class="details-hero">
          ${poster ? `<img class="details-poster" src="${api.escapeHtml(poster)}" alt="${api.escapeHtml(title)}">` : ''}
          <div>
            <h1 class="details-title" dir="ltr">${api.escapeHtml(title)}</h1>
            <div class="details-meta">
              ${year ? `<span>📅 ${api.escapeHtml(year)}</span>` : ''}
              <span>⭐ ${api.escapeHtml(rating)}/10</span>
              ${genres ? `<span>🎭 ${api.escapeHtml(genres)}</span>` : ''}
              ${imdbId ? `<span dir="ltr">IMDb: ${api.escapeHtml(imdbId)}</span>` : ''}
            </div>
            <p class="details-overview">${api.escapeHtml(details.overview || (isFa ? 'خلاصه‌ای ثبت نشده است.' : 'No overview available.'))}</p>
            <div class="actions-row">
              <a class="btn btn-accent" href="${api.escapeHtml(siteUrl)}" target="_blank" rel="noopener noreferrer">
                ${isFa ? 'باز کردن در freemovieir.github.io' : 'Open on freemovieir.github.io'}
              </a>
            </div>
          </div>
        </div>
        <div id="downloadSection">
          <p class="muted" style="text-align: center;">${isFa ? 'در حال دریافت لینک‌های دانلود از freemovieir.github.io...' : 'Fetching download links from freemovieir.github.io...'}</p>
        </div>
      `;

      const ctx = { title: originalTitle || title, year, imdbId, tmdbId: id };
      const dlData = await api.getAllDownloadLinks({
        id,
        type,
        title,
        originalTitle,
        imdbId,
        year,
        numberOfSeasons
      });

      const directHtml = type === 'tv'
        ? renderDirectSeriesLinks(dlData.directSeasons, ctx)
        : renderDirectMovieLinks(dlData.directMovies, ctx);
      const mirrorsHtml = renderMirrors(dlData.mirrors, ctx);
      const subtitleHtml = dlData.subtitleUrl
        ? `<a class="btn btn-secondary" href="${api.escapeHtml(dlData.subtitleUrl)}" target="_blank" rel="nofollow noopener noreferrer">${isFa ? 'دریافت زیرنویس' : 'Download Subtitles'}</a>`
        : '';

      const dlContainer = document.getElementById('downloadSection');
      dlContainer.innerHTML = `
        <div style="display: flex; flex-direction: column; gap: 14px;">
          ${directHtml || ''}
          ${mirrorsHtml || ''}
          ${!directHtml && !mirrorsHtml ? `<p class="muted" style="text-align: center;">${isFa ? 'لینک دانلود مستقیمی یافت نشد.' : 'No direct download links found.'}</p>` : ''}
          <div class="actions-row">
            ${subtitleHtml}
            <a class="btn btn-primary" href="${api.escapeHtml(dlData.sitePageUrl)}" target="_blank" rel="noopener noreferrer">
              ${isFa ? 'مشاهده صفحه دانلود در سایت' : 'View download page on site'}
            </a>
          </div>
        </div>
      `;
    } catch {
      container.innerHTML = `<p class="error-text">${isFa ? 'خطا در دریافت اطلاعات.' : 'Failed to load details.'}</p>`;
    }
  }

  document.getElementById('backButton').addEventListener('click', () => window.close());
  load();
})();

'use strict';

importScripts('lib/freemovie-api.js');

chrome.runtime.onInstalled.addListener(() => {
  // Warm remote config from freemovieir.github.io
  if (self.FreeMovieExtApi) {
    self.FreeMovieExtApi.loadConfig().catch(() => {});
  }
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (!request || typeof request !== 'object') return false;

  if (request.action === 'openDetailsPage') {
    const lang = encodeURIComponent(request.lang || 'fa');
    const type = encodeURIComponent(request.type || 'movie');
    const id = encodeURIComponent(request.id || '');
    chrome.tabs.create({
      url: chrome.runtime.getURL(`details.html?id=${id}&type=${type}&lang=${lang}`)
    });
    return false;
  }

  if (request.action === 'openNewReleasesPage') {
    const lang = encodeURIComponent(request.lang || 'fa');
    chrome.tabs.create({
      url: chrome.runtime.getURL(`new_releases.html?lang=${lang}`)
    });
    return false;
  }

  if (request.action === 'fetchDownloadLinks') {
    self.FreeMovieExtApi.getAllDownloadLinks(request.payload || {})
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err?.message || 'Error' }));
    return true;
  }

  if (request.action === 'resolveAndFetchLinks') {
    (async () => {
      const api = self.FreeMovieExtApi;
      const payload = request.payload || {};
      const lang = payload.lang || 'fa';
      const resolved = await api.resolveMedia({
        imdbId: payload.imdbId,
        title: payload.title,
        originalTitle: payload.originalTitle,
        year: payload.year,
        type: payload.type,
        lang
      });
      if (!resolved || !resolved.details) {
        sendResponse({ ok: false, error: 'not_found' });
        return;
      }

      const d = resolved.details;
      const enTitle = api.englishTitle ? api.englishTitle(d) : (d.title || d.name || payload.title || '');
      const originalTitle = d.original_title || d.original_name || payload.originalTitle || enTitle;
      const year = (d.release_date || d.first_air_date || payload.year || '').slice(0, 4);
      const imdbId = d.external_ids?.imdb_id || d.imdb_id || payload.imdbId || '';
      const numberOfSeasons = d.number_of_seasons || 1;
      const runtime = d.runtime || (Array.isArray(d.episode_run_time) && d.episode_run_time[0]) || 0;
      const posterPath = api.englishPosterPath ? api.englishPosterPath(d) : d.poster_path;

      const links = await api.getAllDownloadLinks({
        id: resolved.id,
        type: resolved.type,
        title: enTitle,
        originalTitle,
        imdbId,
        year,
        numberOfSeasons
      });

      sendResponse({
        ok: true,
        data: {
          media: {
            id: resolved.id,
            type: resolved.type,
            title: enTitle,
            originalTitle,
            overviewFa: d.overview_fa || d.overview || '',
            overviewEn: d.overview_en || d.overview || '',
            runtime,
            year,
            rating: d.vote_average ? Number(d.vote_average).toFixed(1) : '',
            imdbId,
            posterUrl: api.posterUrl(posterPath, 'w300')
          },
          links
        }
      });
    })().catch((err) => {
      sendResponse({ ok: false, error: err?.message || 'Error' });
    });
    return true;
  }

  return false;
});

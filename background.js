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

  return false;
});

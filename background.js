'use strict';

importScripts('lib/freemovie-api.js');

const UPDATE_ALARM = 'fm_github_update_check';
const UPDATE_REPO = 'FreeMovieIR/freemovie-extension-chrome';
const UPDATE_ASSET = 'freemovie-extension-chrome.zip';

function compareSemver(a, b) {
  const pa = String(a || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const da = pa[i] || 0;
    const db = pb[i] || 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

async function checkForGithubUpdate() {
  try {
    const current = chrome.runtime.getManifest().version;
    const res = await fetch(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' }
    });
    if (!res.ok) return null;
    const data = await res.json();
    const latestTag = String(data.tag_name || '').trim();
    if (!latestTag) return null;

    const hasUpdate = compareSemver(latestTag, current) > 0;
    const asset = Array.isArray(data.assets)
      ? data.assets.find((a) => a.name === UPDATE_ASSET) || data.assets[0]
      : null;

    const updateInfo = {
      hasUpdate,
      currentVersion: current,
      latestVersion: latestTag.replace(/^v/i, ''),
      latestTag,
      releaseUrl: data.html_url || `https://github.com/${UPDATE_REPO}/releases/latest`,
      downloadUrl: asset?.browser_download_url || data.html_url || `https://github.com/${UPDATE_REPO}/releases/latest`,
      checkedAt: Date.now()
    };

    await chrome.storage.local.set({ updateInfo });
    if (chrome.action && chrome.action.setBadgeText) {
      if (hasUpdate) {
        chrome.action.setBadgeBackgroundColor({ color: '#F59E0B' });
        chrome.action.setBadgeText({ text: 'UP' });
      } else {
        chrome.action.setBadgeText({ text: '' });
      }
    }
    return updateInfo;
  } catch {
    return null;
  }
}

function scheduleUpdateAlarm() {
  if (chrome.alarms && chrome.alarms.create) {
    chrome.alarms.create(UPDATE_ALARM, { delayInMinutes: 1, periodInMinutes: 360 });
  }
}

chrome.runtime.onInstalled.addListener(() => {
  if (self.FreeMovieExtApi) {
    self.FreeMovieExtApi.loadConfig().catch(() => {});
  }
  scheduleUpdateAlarm();
  checkForGithubUpdate();
});

if (chrome.runtime.onStartup) {
  chrome.runtime.onStartup.addListener(() => {
    scheduleUpdateAlarm();
    checkForGithubUpdate();
  });
}

if (chrome.alarms && chrome.alarms.onAlarm) {
  chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm && alarm.name === UPDATE_ALARM) {
      checkForGithubUpdate();
    }
  });
}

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

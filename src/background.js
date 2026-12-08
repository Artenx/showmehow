importScripts('shared.js', 'i18n.js');

const MAX_EVENTS = PTAR.MAX_EVENTS;
const MAX_SESSIONS = PTAR.MAX_SESSIONS;
let activeSession = null;
let persistTimer = null;
let requestStarts = new Map();

function statePayload() {
  if (!activeSession) return { active: null };
  return {
    active: {
      id: activeSession.id,
      tabId: activeSession.tabId,
      status: activeSession.status,
      startedAt: activeSession.startedAt,
      url: activeSession.url,
      title: activeSession.title,
      name: activeSession.name || '',
      eventCount: activeSession.events.length
    }
  };
}

async function loadState() {
  const stored = await chrome.storage.local.get(['ptarActiveSession']);
  activeSession = stored.ptarActiveSession || null;
  if (activeSession?.tabId) await updateBadge(activeSession.tabId);
}

async function updateBadge(tabId) {
  if (!activeSession || activeSession.tabId !== tabId) {
    await chrome.action.setBadgeText({ tabId, text: '' });
    return;
  }
  const isRecording = activeSession.status === 'recording';
  await chrome.action.setBadgeBackgroundColor({ tabId, color: isRecording ? '#d93025' : '#f9ab00' });
  await chrome.action.setBadgeText({ tabId, text: isRecording ? 'REC' : 'PAUSE' });
  await chrome.action.setTitle({ tabId, title: PTAR_I18N.t(isRecording ? 'indicator.recording' : 'indicator.paused') });
}

async function sendState(tabId) {
  if (!tabId) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'PTAR_STATE', payload: statePayload() });
  } catch {
    return;
  }
}

async function persistActiveNow() {
  if (persistTimer) {
    clearTimeout(persistTimer);
    persistTimer = null;
  }
  if (activeSession) {
    await chrome.storage.local.set({ ptarActiveSession: activeSession });
  } else {
    await chrome.storage.local.remove('ptarActiveSession');
  }
}

function schedulePersist() {
  if (persistTimer) return;
  persistTimer = setTimeout(async () => {
    persistTimer = null;
    try {
      await persistActiveNow();
    } catch {
      persistTimer = null;
    }
  }, 200);
}

async function ensureContentScript(tabId) {
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      files: ['src/shared.js', 'src/i18n.js', 'src/content.js']
    });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ['src/shared.js', 'src/i18n.js', 'src/content.js']
    });
  }
  try {
    await chrome.scripting.executeScript({
      target: { tabId, allFrames: true },
      world: 'MAIN',
      files: ['src/page-hook.js']
    });
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        world: 'MAIN',
        files: ['src/page-hook.js']
      });
    } catch {
      return;
    }
  }
}

async function startRecording(tabId, tab) {
  await PTAR_I18N.init(false);
  if (activeSession) {
    if (activeSession.tabId === tabId) return statePayload();
    throw new Error(PTAR_I18N.t('errors.anotherTab'));
  }
  if (!PTAR.isRecordableUrl(tab.url)) {
    throw new Error(PTAR_I18N.t('errors.restrictedPage'));
  }
  await ensureContentScript(tabId);
  activeSession = {
    id: PTAR.createId('session'),
    tabId,
    status: 'recording',
    startedAt: PTAR.nowIso(),
    endedAt: null,
    url: PTAR.redactUrl(tab.url),
    title: PTAR.redactText(tab.title || ''),
    events: []
  };
  await persistActiveNow();
  await updateBadge(tabId);
  await sendState(tabId);
  return statePayload();
}

async function pauseRecording(tabId) {
  if (!activeSession || activeSession.tabId !== tabId) throw new Error(PTAR_I18N.t('errors.noActiveRecording'));
  activeSession.status = 'paused';
  await persistActiveNow();
  await updateBadge(tabId);
  await sendState(tabId);
  return statePayload();
}

async function resumeRecording(tabId) {
  if (!activeSession || activeSession.tabId !== tabId) throw new Error(PTAR_I18N.t('errors.noActiveRecording'));
  activeSession.status = 'recording';
  await persistActiveNow();
  await updateBadge(tabId);
  await sendState(tabId);
  return statePayload();
}

async function stopRecording(tabId) {
  if (!activeSession || activeSession.tabId !== tabId) throw new Error(PTAR_I18N.t('errors.noActiveRecording'));
  activeSession.endedAt = PTAR.nowIso();
  activeSession.status = activeSession.events.length >= MAX_EVENTS ? 'truncated' : 'completed';
  const stored = await chrome.storage.local.get('ptarSessions');
  const sessions = [activeSession, ...(stored.ptarSessions || [])].slice(0, MAX_SESSIONS);
  activeSession = null;
  await chrome.storage.local.set({ ptarSessions: sessions, ptarActiveSession: null });
  await updateBadge(tabId);
  await sendState(tabId);
  return { ok: true, session: sessions[0] };
}

async function renameSession(sessionId, rawName) {
  const name = PTAR.redactText(rawName).trim().slice(0, 120);
  if (!name) throw new Error(PTAR_I18N.t('errors.emptyName'));
  if (activeSession?.id === sessionId) {
    activeSession.name = name;
    await persistActiveNow();
    await sendState(activeSession.tabId);
    return { ok: true, session: activeSession };
  }
  const stored = await chrome.storage.local.get('ptarSessions');
  const sessions = stored.ptarSessions || [];
  const session = sessions.find((item) => item.id === sessionId);
  if (!session) throw new Error(PTAR_I18N.t('errors.sessionNotFound'));
  session.name = name;
  await chrome.storage.local.set({ ptarSessions: sessions });
  return { ok: true, session };
}

async function deleteSession(sessionId) {
  if (activeSession?.id === sessionId) {
    const tabId = activeSession.tabId;
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    activeSession = null;
    await chrome.storage.local.remove('ptarActiveSession');
    await updateBadge(tabId);
    await sendState(tabId);
    return { ok: true };
  }
  const stored = await chrome.storage.local.get('ptarSessions');
  const sessions = (stored.ptarSessions || []).filter((item) => item.id !== sessionId);
  await chrome.storage.local.set({ ptarSessions: sessions });
  return { ok: true };
}

function appendEvent(tabId, event) {
  if (!activeSession || activeSession.tabId !== tabId || activeSession.status !== 'recording') return false;
  if (activeSession.events.length >= MAX_EVENTS) {
    activeSession.status = 'truncated';
    schedulePersist();
    return false;
  }
  const sanitized = PTAR.sanitizeEvent({
    id: event.id || PTAR.createId('evt'),
    timestamp: event.timestamp || PTAR.nowIso(),
    type: event.type || 'system',
    url: event.url || '',
    summary: event.summary || event.type || 'Event',
    data: event.data || {}
  });
  activeSession.events.push(sanitized);
  schedulePersist();
  return true;
}

function recordNetworkFailure(details, error) {
  if (!activeSession || activeSession.status !== 'recording' || details.tabId !== activeSession.tabId) return;
  const started = requestStarts.get(details.requestId);
  requestStarts.delete(details.requestId);
  appendEvent(details.tabId, {
    type: 'network',
    url: details.url,
    summary: error
      ? PTAR_I18N.t('event.networkFailed', { method: details.method || 'REQUEST', url: PTAR.redactUrl(details.url) })
      : PTAR_I18N.t('event.networkStatus', { method: details.method || 'REQUEST', url: PTAR.redactUrl(details.url), status: details.statusCode }),
    data: {
      method: details.method || '',
      url: details.url,
      status: details.statusCode,
      durationMs: started ? Math.max(0, Math.round(details.timeStamp - started.timeStamp)) : undefined,
      error: error || ''
    }
  });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabId = sender.tab?.id ?? message.tabId;
  (async () => {
    switch (message.type) {
      case 'PTAR_GET_STATE':
        return statePayload();
      case 'PTAR_START': {
        const tab = await chrome.tabs.get(tabId);
        return startRecording(tabId, tab);
      }
      case 'PTAR_PAUSE':
        return pauseRecording(tabId);
      case 'PTAR_RESUME':
        return resumeRecording(tabId);
      case 'PTAR_STOP':
        return stopRecording(tabId);
      case 'PTAR_EVENT':
        appendEvent(tabId, message.payload);
        return { ok: true };
      case 'PTAR_CONTENT_READY':
        await sendState(tabId);
        return statePayload();
      case 'PTAR_RENAME_SESSION':
        return renameSession(message.sessionId, message.name);
      case 'PTAR_DELETE_SESSION':
        return deleteSession(message.sessionId);
      case 'PTAR_CLEAR_ALL': {
        const previousTabId = activeSession?.tabId;
        activeSession = null;
        await chrome.storage.local.remove(['ptarActiveSession', 'ptarSessions']);
        if (previousTabId) {
          await updateBadge(previousTabId);
          await sendState(previousTabId);
        }
        return { ok: true };
      }
      default:
        return { ok: false, error: 'Unknown command.' };
    }
  })().then(sendResponse).catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});

chrome.webRequest.onBeforeRequest.addListener((details) => {
  if (!activeSession || activeSession.status !== 'recording' || details.tabId !== activeSession.tabId) return;
  requestStarts.set(details.requestId, { timeStamp: details.timeStamp, method: details.method, url: details.url });
}, { urls: ['http://*/*', 'https://*/*'] });

chrome.webRequest.onCompleted.addListener((details) => {
  if (details.statusCode >= 400) {
    recordNetworkFailure(details, '');
  } else {
    requestStarts.delete(details.requestId);
  }
}, { urls: ['http://*/*', 'https://*/*'] });

chrome.webRequest.onErrorOccurred.addListener((details) => {
  recordNetworkFailure(details, details.error || '');
}, { urls: ['http://*/*', 'https://*/*'] });

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local' && changes.ptarLocale && activeSession?.tabId) {
    PTAR_I18N.setLocale(changes.ptarLocale.newValue, false);
    updateBadge(activeSession.tabId).catch(() => {});
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  if (activeSession?.tabId === tabId) stopRecording(tabId).catch(() => {});
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!activeSession || activeSession.tabId !== tabId || !changeInfo.url) return;
  if (changeInfo.url === activeSession.url) return;
  activeSession.url = PTAR.redactUrl(changeInfo.url);
  if (tab.title) activeSession.title = PTAR.redactText(tab.title);
  appendEvent(tabId, {
    type: 'navigation',
    url: changeInfo.url,
    summary: PTAR_I18N.t('event.navigation', { url: PTAR.redactUrl(changeInfo.url) }),
    data: { url: changeInfo.url, navigationType: 'full' }
  });
  schedulePersist();
});

async function initialize() {
  await PTAR_I18N.init(false);
  await loadState();
}

chrome.runtime.onInstalled.addListener(() => {
  initialize().catch(() => {});
});

chrome.runtime.onStartup.addListener(() => {
  initialize().catch(() => {});
});

initialize().catch(() => {});

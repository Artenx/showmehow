const startButton = document.getElementById('startButton');
const pauseButton = document.getElementById('pauseButton');
const resumeButton = document.getElementById('resumeButton');
const stopButton = document.getElementById('stopButton');
const dashboardButton = document.getElementById('dashboardButton');
const languageButton = document.getElementById('languageButton');
const statusText = document.getElementById('statusText');
const statusMeta = document.getElementById('statusMeta');
const statusDot = document.getElementById('statusDot');
const eventCount = document.getElementById('eventCount');
const errorText = document.getElementById('errorText');

let currentTabId = null;
let activeSession = null;
let busy = false;

function t(key, variables) {
  return PTAR_I18N.t(key, variables);
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error(t('errors.noActiveTab'));
  currentTabId = tab.id;
  return tab;
}

async function sendCommand(type) {
  const tab = await getActiveTab();
  const response = await chrome.runtime.sendMessage({ type, tabId: tab.id });
  if (!response?.ok && response?.error) throw new Error(response.error);
  return response;
}

function render() {
  const status = activeSession?.status || 'idle';
  statusDot.className = `status-dot ${status}`;
  eventCount.textContent = t('popup.events', { count: activeSession?.eventCount || 0 });
  startButton.disabled = busy || Boolean(activeSession);
  pauseButton.disabled = busy || status !== 'recording';
  resumeButton.disabled = busy || status !== 'paused';
  stopButton.disabled = busy || !activeSession;
  dashboardButton.disabled = busy;

  if (!activeSession) {
    statusText.textContent = t('popup.idle');
    statusMeta.textContent = t('popup.idleMeta');
    return;
  }

  const statusKey = status === 'recording' ? 'popup.recording' : status === 'paused' ? 'popup.paused' : `status.${status}`;
  statusText.textContent = t(statusKey);
  const elapsed = Date.now() - new Date(activeSession.startedAt).getTime();
  statusMeta.textContent = `${PTAR.formatDuration(elapsed)} · ${activeSession.name || activeSession.title || activeSession.url}`;
}

async function refresh() {
  try {
    await getActiveTab();
    const response = await chrome.runtime.sendMessage({ type: 'PTAR_GET_STATE', tabId: currentTabId });
    activeSession = response?.active || null;
    render();
  } catch (error) {
    errorText.textContent = error.message;
  }
}

async function runCommand(type) {
  if (busy) return;
  busy = true;
  errorText.textContent = '';
  render();
  try {
    if (type === 'PTAR_STOP') {
      const tab = await getActiveTab();
      await chrome.tabs.sendMessage(tab.id, { type: 'PTAR_FLUSH' }).catch(() => {});
    }
    const response = await sendCommand(type);
    activeSession = response?.active || null;
    if (type === 'PTAR_STOP') activeSession = null;
  } catch (error) {
    errorText.textContent = error.message;
  } finally {
    busy = false;
    render();
  }
}

startButton.addEventListener('click', () => runCommand('PTAR_START'));
pauseButton.addEventListener('click', () => runCommand('PTAR_PAUSE'));
resumeButton.addEventListener('click', () => runCommand('PTAR_RESUME'));
stopButton.addEventListener('click', () => runCommand('PTAR_STOP'));
dashboardButton.addEventListener('click', () => {
  chrome.tabs.create({ url: chrome.runtime.getURL('src/dashboard.html') });
});
languageButton.addEventListener('click', async () => {
  await PTAR_I18N.toggle();
  render();
});

PTAR_I18N.init().then(refresh).catch(refresh);
setInterval(refresh, 1000);

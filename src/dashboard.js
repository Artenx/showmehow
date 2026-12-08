const sessionList = document.getElementById('sessionList');
const sessionCount = document.getElementById('sessionCount');
const emptyState = document.getElementById('emptyState');
const detailEmpty = document.getElementById('detailEmpty');
const detailContent = document.getElementById('detailContent');
const detailTitle = document.getElementById('detailTitle');
const detailMeta = document.getElementById('detailMeta');
const renameButton = document.getElementById('renameButton');
const renameForm = document.getElementById('renameForm');
const renameInput = document.getElementById('renameInput');
const cancelRenameButton = document.getElementById('cancelRenameButton');
const markdownPreview = document.getElementById('markdownPreview');
const copyButton = document.getElementById('copyButton');
const downloadButton = document.getElementById('downloadButton');
const deleteButton = document.getElementById('deleteButton');
const clearButton = document.getElementById('clearButton');
const languageButton = document.getElementById('languageButton');
const toast = document.getElementById('toast');

let sessions = [];
let selectedId = null;
let toastTimer = null;
let renaming = false;

function t(key, variables) {
  return PTAR_I18N.t(key, variables);
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2200);
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  const locale = PTAR_I18N.getLocale() === 'zh-CN' ? 'zh-CN' : 'en-US';
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(locale);
}

function sessionTitle(session) {
  if (session.name) return session.name;
  if (session.title) return session.title;
  try {
    return new URL(session.url).hostname;
  } catch {
    return t('report.browserRecording');
  }
}

function statusLabel(status) {
  return t(`status.${status}`, status);
}

function sessionMeta(session) {
  return `${formatDate(session.startedAt)} · ${t('popup.events', { count: session.events.length })} · ${statusLabel(session.status)}`;
}

function renderList() {
  sessionList.replaceChildren();
  sessionCount.textContent = String(sessions.length);
  emptyState.hidden = sessions.length > 0;

  for (const session of sessions) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `session-item${session.id === selectedId ? ' selected' : ''}`;
    button.title = sessionTitle(session);

    const title = document.createElement('span');
    title.className = 'session-title';
    title.textContent = sessionTitle(session);

    const meta = document.createElement('span');
    meta.className = 'session-meta';
    meta.textContent = sessionMeta(session);

    button.append(title, meta);
    button.addEventListener('click', () => {
      selectedId = session.id;
      renaming = false;
      renameForm.hidden = true;
      renameButton.hidden = false;
      renderList();
      renderDetail();
    });
    sessionList.appendChild(button);
  }
}

function renderDetail() {
  const session = sessions.find((item) => item.id === selectedId);
  if (!session) {
    renaming = false;
    detailEmpty.hidden = false;
    detailContent.hidden = true;
    renameForm.hidden = true;
    renameButton.hidden = false;
    return;
  }
  detailEmpty.hidden = true;
  detailContent.hidden = false;
  detailTitle.textContent = sessionTitle(session);
  detailTitle.title = sessionTitle(session);
  renameForm.hidden = !renaming;
  renameButton.hidden = renaming;
  const duration = session.endedAt ? new Date(session.endedAt) - new Date(session.startedAt) : Date.now() - new Date(session.startedAt);
  detailMeta.textContent = `${formatDate(session.startedAt)} · ${PTAR.formatDuration(duration)} · ${t('popup.events', { count: session.events.length })} · ${statusLabel(session.status)}`;
  markdownPreview.textContent = PTAR.formatMarkdown(session);
}

async function loadSessions() {
  const stored = await chrome.storage.local.get(['ptarActiveSession', 'ptarSessions']);
  const active = stored.ptarActiveSession ? [stored.ptarActiveSession] : [];
  sessions = [...active, ...(stored.ptarSessions || [])];
  if (!sessions.some((session) => session.id === selectedId)) selectedId = sessions[0]?.id || null;
  renderList();
  renderDetail();
}

function beginRename() {
  const session = sessions.find((item) => item.id === selectedId);
  if (!session) return;
  renaming = true;
  renameInput.value = sessionTitle(session);
  renameInput.setCustomValidity('');
  renameForm.hidden = false;
  renameButton.hidden = true;
  renameInput.focus();
  renameInput.select();
}

function cancelRename() {
  renaming = false;
  renameForm.hidden = true;
  renameButton.hidden = false;
}

renameButton.addEventListener('click', beginRename);
cancelRenameButton.addEventListener('click', cancelRename);
renameInput.addEventListener('input', () => renameInput.setCustomValidity(''));
renameInput.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    event.preventDefault();
    cancelRename();
  }
});
renameForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const session = sessions.find((item) => item.id === selectedId);
  if (!session) return;
  const name = renameInput.value.trim();
  if (!name) {
    renameInput.setCustomValidity(t('errors.emptyName'));
    renameInput.reportValidity();
    return;
  }
  try {
    await chrome.runtime.sendMessage({ type: 'PTAR_RENAME_SESSION', sessionId: session.id, name });
    session.name = name;
    cancelRename();
    renderList();
    renderDetail();
    showToast(t('dashboard.renamed'));
  } catch {
    showToast(t('dashboard.renameFailed'));
  }
});

copyButton.addEventListener('click', async () => {
  const session = sessions.find((item) => item.id === selectedId);
  if (!session) return;
  try {
    await navigator.clipboard.writeText(PTAR.formatMarkdown(session));
    showToast(t('dashboard.copied'));
  } catch {
    showToast(t('dashboard.copyFailed'));
  }
});

downloadButton.addEventListener('click', () => {
  const session = sessions.find((item) => item.id === selectedId);
  if (!session) return;
  const stamp = new Date(session.startedAt).toISOString().replace(/[:.]/g, '-');
  PTAR.downloadText(`browser-recording-${stamp}.md`, PTAR.formatMarkdown(session));
  showToast(t('dashboard.downloadStarted'));
});

deleteButton.addEventListener('click', async () => {
  const session = sessions.find((item) => item.id === selectedId);
  if (!session) return;
  if (!confirm(t('dashboard.confirmDelete'))) return;
  try {
    await chrome.runtime.sendMessage({ type: 'PTAR_DELETE_SESSION', sessionId: session.id });
    selectedId = null;
    renaming = false;
    await loadSessions();
    showToast(t('dashboard.deleted'));
  } catch {
    showToast(t('dashboard.deleteFailed'));
  }
});

clearButton.addEventListener('click', async () => {
  if (!confirm(t('dashboard.confirmClear'))) return;
  await chrome.runtime.sendMessage({ type: 'PTAR_CLEAR_ALL' });
  selectedId = null;
  await loadSessions();
  showToast(t('dashboard.cleared'));
});

languageButton.addEventListener('click', async () => {
  await PTAR_I18N.toggle();
  renderList();
  renderDetail();
});

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName !== 'local') return;
  if (changes.ptarLocale) {
    PTAR_I18N.setLocale(changes.ptarLocale.newValue);
    renderList();
    renderDetail();
    return;
  }
  if (changes.ptarSessions || changes.ptarActiveSession) loadSessions();
});

PTAR_I18N.init().then(loadSessions).catch(loadSessions);
setInterval(() => {
  if (sessions.some((session) => session.status === 'recording' || session.status === 'paused')) loadSessions();
}, 1000);

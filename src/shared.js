const shared = globalThis.PTAR || {};

shared.MAX_EVENTS = 10000;
shared.MAX_SESSIONS = 50;
shared.INPUT_DEBOUNCE_MS = 500;
shared.SCROLL_DEBOUNCE_MS = 350;
shared.HOVER_DEBOUNCE_MS = 300;
shared.MESSAGE_DEDUPE_MS = 1000;
shared.MESSAGE_ASSOCIATION_MS = 3000;
shared.PAGE_MESSAGE_SELECTOR = [
  '[role="alert"]',
  '[role="status"]',
  '[aria-live]',
  '.toast',
  '.notification',
  '.alert',
  '.error',
  '.success',
  '[class*="toast"]',
  '[class*="message"]',
  '[class*="notice"]',
  '[class*="error"]',
  '[data-toast]',
  '[data-message]',
  '[data-notice]',
  '[data-error]'
].join(',');

shared.TOOLTIP_SELECTOR = [
  '[role="tooltip"]',
  '.tooltip',
  '.tooltiptext',
  '[class*="tooltip"]',
  '[id*="tooltip"]',
  '[data-tooltip]'
].join(',');

shared.nowIso = function nowIso() {
  return new Date().toISOString();
};

shared.createId = function createId(prefix = 'evt') {
  const random = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${random}`;
};

shared.safeString = function safeString(value, maxLength = 2000) {
  let text = '';
  if (value instanceof Error) {
    text = value.stack || `${value.name}: ${value.message}`;
  } else if (typeof value === 'string') {
    text = value;
  } else if (value === undefined) {
    text = '';
  } else if (value === null) {
    text = 'null';
  } else {
    try {
      text = JSON.stringify(value);
    } catch {
      text = String(value);
    }
  }
  text = text.replace(/\u0000/g, '').trim();
  return text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
};

shared.redactText = function redactText(value) {
  return shared.safeString(value, 4000)
    .replace(/Bearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED]')
    .replace(/(password|passwd|pwd|token|secret|api[_-]?key)\s*[:=]\s*("[^"]*"|'[^']*'|[^\s,;]+)/gi, '$1=[REDACTED]');
};

shared.redactUrl = function redactUrl(value) {
  const input = shared.safeString(value, 4000);
  try {
    const url = new URL(input);
    if (url.username) url.username = '[REDACTED]';
    if (url.password) url.password = '[REDACTED]';
    for (const key of [...url.searchParams.keys()]) {
      if (/(token|key|secret|password|session|auth)/i.test(key)) {
        url.searchParams.set(key, '[REDACTED]');
      }
    }
    return url.toString().replace(/%5BREDACTED%5D/g, '[REDACTED]');
  } catch {
    return input.replace(/([?&](?:token|key|secret|password|session|auth)=)[^&#]*/gi, '$1[REDACTED]');
  }
};

shared.isSensitiveElement = function isSensitiveElement(element) {
  if (!element) return false;
  const type = String(element.type || '').toLowerCase();
  if (type === 'password') return true;
  const autocomplete = String(element.autocomplete || element.getAttribute?.('autocomplete') || '').toLowerCase();
  if (/cc-|current-password|new-password|one-time-code/.test(autocomplete)) return true;
  const labels = element.labels ? [...element.labels].map((label) => label.textContent || '').join(' ') : '';
  const hint = [
    element.name,
    element.id,
    element.placeholder,
    element.getAttribute?.('aria-label'),
    element.getAttribute?.('data-testid'),
    labels
  ].filter(Boolean).join(' ').toLowerCase();
  return /(password|passwd|pwd|cardnumber|card-number|creditcard|credit-card|cvc|cvv|otp|one.?time|token|secret|api.?key)/i.test(hint);
};

shared.getElementText = function getElementText(element, maxLength = 240) {
  if (!element) return '';
  const text = element.getAttribute?.('aria-label')
    || element.innerText
    || element.textContent
    || element.value
    || element.placeholder
    || '';
  return shared.safeString(text, maxLength);
};

shared.cssEscape = function cssEscape(value) {
  return String(value).replace(/([^\w-])/g, '\\$1');
};

shared.buildSelector = function buildSelector(element) {
  if (!element) return '';
  if (element.id) return `#${shared.cssEscape(element.id)}`;
  const testId = element.getAttribute?.('data-testid');
  if (testId) return `[data-testid="${testId.replace(/"/g, '\\"')}"]`;
  if (element.name) return `${element.tagName?.toLowerCase() || '*'}[name="${element.name.replace(/"/g, '\\"')}"]`;
  const ariaLabel = element.getAttribute?.('aria-label');
  if (ariaLabel) return `[aria-label="${ariaLabel.replace(/"/g, '\\"')}"]`;
  const parts = [];
  let current = element;
  while (current && current.nodeType === 1 && parts.length < 5) {
    const tag = current.tagName.toLowerCase();
    if (current.id) {
      parts.unshift(`#${shared.cssEscape(current.id)}`);
      break;
    }
    const parent = current.parentElement;
    if (!parent) {
      parts.unshift(tag);
      break;
    }
    const siblings = [...parent.children].filter((child) => child.tagName === current.tagName);
    const index = siblings.indexOf(current) + 1;
    parts.unshift(siblings.length > 1 ? `${tag}:nth-of-type(${index})` : tag);
    current = parent;
  }
  return parts.join(' > ');
};

shared.describeElement = function describeElement(element) {
  if (!element) return {};
  const selector = shared.buildSelector(element);
  return {
    tag: element.tagName?.toLowerCase() || '',
    id: element.id || '',
    name: element.name || '',
    role: element.getAttribute?.('role') || '',
    text: shared.getElementText(element),
    placeholder: element.placeholder || '',
    selector,
    selectors: [selector, element.getAttribute?.('data-testid') ? `[data-testid="${element.getAttribute('data-testid')}"]` : '', element.id ? `#${shared.cssEscape(element.id)}` : ''].filter(Boolean)
  };
};

shared.getInputValue = function getInputValue(element) {
  if (!element) return '';
  if (element.type === 'checkbox' || element.type === 'radio') {
    return element.checked ? 'checked' : 'unchecked';
  }
  if (element.tagName?.toLowerCase() === 'select') {
    const option = element.selectedOptions?.[0];
    return option ? `${option.text} (${option.value})` : element.value || '';
  }
  const value = element.isContentEditable ? element.innerText : element.value;
  return shared.isSensitiveElement(element) ? '[REDACTED]' : shared.safeString(value, 1000);
};

shared.formatKey = function formatKey(event) {
  const modifiers = [];
  if (event.ctrlKey) modifiers.push('Ctrl');
  if (event.metaKey) modifiers.push('Meta');
  if (event.altKey) modifiers.push('Alt');
  if (event.shiftKey) modifiers.push('Shift');
  return [...modifiers, event.key].filter(Boolean).join('+');
};

shared.isVisible = function isVisible(element) {
  if (!element || !element.getClientRects?.().length) return false;
  const style = globalThis.getComputedStyle?.(element);
  return !style || (style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0');
};

shared.isRecordableUrl = function isRecordableUrl(value) {
  try {
    const url = new URL(value);
    return (url.protocol === 'http:' || url.protocol === 'https:')
      && url.hostname !== 'chromewebstore.google.com'
      && !url.hostname.endsWith('.chromewebstore.google.com');
  } catch {
    return false;
  }
};

shared.sanitizeValue = function sanitizeValue(value, key = '') {
  if (typeof value === 'string') {
    if (/(url|href)/i.test(key)) return shared.redactUrl(value);
    return shared.redactText(value);
  }
  if (Array.isArray(value)) return value.map((item) => shared.sanitizeValue(item, key));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([childKey, childValue]) => [childKey, shared.sanitizeValue(childValue, childKey)]));
  }
  return value;
};

shared.sanitizeEvent = function sanitizeEvent(event) {
  return {
    ...event,
    url: shared.redactUrl(event.url || ''),
    summary: shared.redactText(event.summary || ''),
    data: shared.sanitizeValue(event.data || {})
  };
};

shared.formatDuration = function formatDuration(milliseconds) {
  const totalSeconds = Math.max(0, Math.floor(Number(milliseconds || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  if (minutes > 0) return `${minutes}m ${seconds}s`;
  return `${seconds}s`;
};

shared.escapeMarkdown = function escapeMarkdown(value) {
  return shared.safeString(value, 4000)
    .replace(/\\/g, '\\\\')
    .replace(/([*_\[\]<>|`])/g, '\\$1')
    .replace(/\r?\n/g, ' ');
};

function translate(key, fallback, variables = {}) {
  const template = globalThis.PTAR_I18N?.dictionaries?.en?.[key] || fallback;
  return template.replace(/\{(\w+)\}/g, (match, name) => variables[name] ?? match);
}

shared.eventSummary = function eventSummary(event) {
  const data = event.data || {};
  switch (event.type) {
    case 'click': {
      const tag = data.tag || 'element';
      const label = data.text ? ` "${data.text}"` : '';
      return translate('event.click', `Clicked ${tag}${label}`, { tag, label });
    }
    case 'hover': {
      const tag = data.tag || 'element';
      const label = data.text ? ` "${data.text}"` : '';
      const tooltip = data.tooltip ? ` - ${data.tooltip}` : '';
      return translate('event.hover', `Hovered ${tag}${label}${tooltip}`, { tag, label, tooltip });
    }
    case 'input':
      return translate('event.input', `Entered ${data.value || ''} in ${data.placeholder || data.name || data.selector || data.tag}`, {
        value: data.value || '',
        field: data.placeholder || data.name || data.selector || data.tag || ''
      });
    case 'keydown':
      return translate('event.keydown', `Pressed ${data.key || event.summary}`, { key: data.key || event.summary });
    case 'change':
      return translate('event.change', `Changed ${data.selector || data.tag} to ${data.value || ''}`, {
        control: data.selector || data.tag || '',
        value: data.value || ''
      });
    case 'submit':
      return translate('event.submit', `Submitted form ${data.selector || data.tag}`, { form: data.selector || data.tag || '' });
    case 'scroll':
      return translate('event.scroll', `Scrolled to ${data.x || 0}, ${data.y || 0}`, { x: data.x || 0, y: data.y || 0 });
    case 'navigation':
      return translate('event.navigation', `Navigated to ${data.url || event.url}`, { url: data.url || event.url });
    case 'page-message':
      return translate('event.pageMessage', `Page message: ${data.text || event.summary}`, { text: data.text || event.summary });
    case 'console':
      return translate('event.console', `${String(data.level || 'error').toUpperCase()}: ${data.message || event.summary}`, {
        level: String(data.level || 'error').toUpperCase(),
        message: data.message || event.summary
      });
    case 'exception':
      return translate('event.exception', `${data.name || 'Error'}: ${data.message || event.summary}`, {
        name: data.name || 'Error',
        message: data.message || event.summary
      });
    case 'network': {
      const method = data.method || 'REQUEST';
      const url = data.url || event.url;
      if (data.status) return translate('event.networkStatus', `${method} ${url} returned ${data.status}`, { method, url, status: data.status });
      return translate('event.networkFailed', `${method} ${url} failed`, { method, url });
    }
    default:
      return event.summary || event.type;
  }
};

shared.eventDetails = function eventDetails(event) {
  const data = event.data || {};
  const unknown = translate('report.unknown', 'unknown');
  const target = data.selector || data.tag || unknown;
  switch (event.type) {
    case 'click':
      return [`${translate('report.target', 'Target')}: ${target}`, data.text ? `${translate('report.text', 'Text')}: ${data.text}` : ''].filter(Boolean).join(' · ');
    case 'hover':
      return [`${translate('report.target', 'Target')}: ${target}`, data.tooltip ? `${translate('report.tooltip', 'Tooltip')}: ${data.tooltip}` : ''].filter(Boolean).join(' · ');
    case 'input':
      return [`${translate('report.field', 'Field')}: ${target}`, `${translate('report.value', 'Value')}: ${data.value || ''}`].join(' · ');
    case 'keydown':
      return `${translate('report.key', 'Key')}: ${data.key || event.summary}`;
    case 'change':
      return [`${translate('report.control', 'Control')}: ${target}`, `${translate('report.value', 'Value')}: ${data.value || ''}`].join(' · ');
    case 'submit':
      return `${translate('report.form', 'Form')}: ${target}`;
    case 'scroll':
      return `${translate('report.offset', 'Offset')}: ${data.x || 0}, ${data.y || 0}`;
    case 'navigation':
      return `${translate('report.url', 'URL')}: ${data.url || event.url}`;
    case 'page-message':
      return `${translate('report.message', 'Message')}: ${data.text || event.summary}`;
    case 'console':
      return [data.level ? `${translate('report.level', 'Level')}: ${data.level}` : '', data.message || event.summary, data.stack ? `${translate('report.stack', 'Stack')}: ${data.stack}` : ''].filter(Boolean).join(' · ');
    case 'exception':
      return [data.name || 'Error', data.message || event.summary, data.stack ? `${translate('report.stack', 'Stack')}: ${data.stack}` : ''].filter(Boolean).join(' · ');
    case 'network':
      return [`${data.method || 'REQUEST'} ${data.url || event.url}`, data.status ? `${translate('report.status', 'Status')}: ${data.status}` : '', data.durationMs !== undefined ? `${translate('report.durationMs', 'Duration')}: ${data.durationMs}ms` : '', data.error ? `${translate('report.error', 'Error')}: ${data.error}` : ''].filter(Boolean).join(' · ');
    default:
      return event.summary || '';
  }
};

shared.formatMarkdown = function formatMarkdown(session) {
  const events = [...(session.events || [])].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
  const started = new Date(session.startedAt);
  const ended = session.endedAt ? new Date(session.endedAt) : null;
  const duration = ended ? ended.getTime() - started.getTime() : 0;
  const groups = [
    ['report.interactions', 'Interactions', ['click', 'hover', 'input', 'keydown', 'change', 'submit', 'scroll', 'navigation']],
    ['report.pageMessages', 'Page Messages', ['page-message']],
    ['report.consoleExceptions', 'Console and Exceptions', ['console', 'exception']],
    ['report.networkFailures', 'Network Failures', ['network']]
  ];
  const lines = [
    `# ${translate('report.title', 'Browser Recording')}`,
    '',
    `## ${translate('report.session', 'Session')}`,
    '',
    `- ${translate('report.started', 'Started')}: ${session.startedAt}`,
    `- ${translate('report.ended', 'Ended')}: ${session.endedAt || translate('report.inProgress', 'In progress')}`,
    `- ${translate('report.duration', 'Duration')}: ${shared.formatDuration(duration)}`,
    `- ${translate('report.status', 'Status')}: ${translate(`status.${session.status}`, session.status)}`,
    `- ${translate('report.url', 'URL')}: ${shared.escapeMarkdown(session.url || '')}`,
    `- ${translate('report.titleLabel', 'Title')}: ${shared.escapeMarkdown(session.name || session.title || '')}`,
    `- ${translate('report.events', 'Events')}: ${events.length}`,
    ''
  ];
  for (const [headingKey, headingFallback, types] of groups) {
    const grouped = events.filter((event) => types.includes(event.type));
    if (grouped.length === 0) continue;
    lines.push(`## ${translate(headingKey, headingFallback)}`, '');
    for (const event of grouped) {
      const time = new Date(event.timestamp).toISOString();
      lines.push(`- **${time}** — ${shared.escapeMarkdown(shared.eventSummary(event))}`);
      const details = shared.eventDetails(event);
      if (details) lines.push(`  - ${shared.escapeMarkdown(details)}`);
      if (event.url) lines.push(`  - ${translate('report.page', 'Page')}: ${shared.escapeMarkdown(event.url)}`);
    }
    lines.push('');
  }
  return lines.join('\n').trim();
};

shared.downloadText = function downloadText(filename, content, mimeType = 'text/markdown') {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

globalThis.PTAR = shared;

(() => {
  if (globalThis.__PTAR_CONTENT_LOADED__) return;
  globalThis.__PTAR_CONTENT_LOADED__ = true;

  let recording = false;
  let currentStatus = 'idle';
  let sessionId = null;
  let observer = null;
  let indicatorHost = null;
  let indicatorText = null;
  let scrollTimer = null;
  let hoverTimer = null;
  let hoverElement = null;
  let lastHoverAt = 0;
  let lastInteractionAt = 0;
  let lastMessage = { text: '', selector: '', at: 0 };
  let lastTooltip = { text: '', selector: '', at: 0 };
  const inputTimers = new Map();

  function isExtensionElement(element) {
    return element instanceof Element && Boolean(element.closest?.('#ptar-recorder-indicator'));
  }

  function eventElement(event) {
    const path = event.composedPath?.() || [];
    return path.find((item) => item instanceof Element) || event.target;
  }

  function sendEvent(type, summary, data = {}) {
    if (!recording) return;
    chrome.runtime.sendMessage({
      type: 'PTAR_EVENT',
      payload: {
        id: PTAR.createId('evt'),
        timestamp: PTAR.nowIso(),
        type,
        url: location.href,
        summary,
        data
      }
    }).catch(() => {});
  }

  function ensureIndicator() {
    if (indicatorHost || window.top !== window) return;
    indicatorHost = document.createElement('div');
    indicatorHost.id = 'ptar-recorder-indicator';
    indicatorHost.style.cssText = 'position:fixed;right:16px;bottom:16px;z-index:2147483647;';
    const shadow = indicatorHost.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = `
      :host { all: initial; }
      .pill { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-radius: 999px; background: #111827; color: #fff; font: 12px/1.2 system-ui, sans-serif; box-shadow: 0 6px 24px rgba(0,0,0,.28); }
      .dot { width: 8px; height: 8px; border-radius: 50%; background: #ef4444; }
      .paused .dot { background: #f59e0b; }
    `;
    const pill = document.createElement('div');
    pill.className = 'pill';
    const dot = document.createElement('span');
    dot.className = 'dot';
    indicatorText = document.createElement('span');
    pill.append(dot, indicatorText);
    shadow.append(style, pill);
    document.documentElement.appendChild(indicatorHost);
  }

  function updateIndicator() {
    ensureIndicator();
    if (!indicatorHost) return;
    const pill = indicatorHost.shadowRoot.querySelector('.pill');
    pill.classList.toggle('paused', currentStatus === 'paused');
    indicatorText.textContent = PTAR_I18N.t(currentStatus === 'paused' ? 'indicator.paused' : 'indicator.recording');
  }

  function removeIndicator() {
    indicatorHost?.remove();
    indicatorHost = null;
    indicatorText = null;
  }

  function injectPageHook() {
    if (document.documentElement.dataset.ptarHook === '1') return;
    const script = document.createElement('script');
    script.src = chrome.runtime.getURL('src/page-hook.js');
    script.async = true;
    script.onload = () => script.remove();
    script.onerror = () => {
      sendEvent('system', PTAR_I18N.t('system.hookFailed'), { reason: 'injection-failed' });
    };
    (document.head || document.documentElement).appendChild(script);
  }

  function handleClick(event) {
    if (!recording || isExtensionElement(eventElement(event))) return;
    const element = eventElement(event);
    const description = PTAR.describeElement(element);
    const label = description.text ? ` "${description.text}"` : '';
    lastInteractionAt = Date.now();
    sendEvent('click', PTAR_I18N.t('event.click', { tag: description.tag || 'element', label }), description);
  }

  function findTooltip(element) {
    const title = element.getAttribute?.('title');
    if (title) return { text: title, source: 'title' };
    const dataTooltip = element.getAttribute?.('data-tooltip');
    if (dataTooltip) {
      if (/^[#.]/.test(dataTooltip)) {
        try {
          const target = document.querySelector(dataTooltip);
          const text = target ? PTAR.getElementText(target, 1000) : '';
          if (text) return { text, source: 'data-tooltip' };
        } catch {
          return { text: dataTooltip, source: 'data-tooltip' };
        }
      }
      return { text: dataTooltip, source: 'data-tooltip' };
    }
    const describedBy = element.getAttribute?.('aria-describedby');
    if (describedBy) {
      const text = describedBy.split(/\s+/).map((id) => document.getElementById(id)?.textContent || '').join(' ').trim();
      if (text) return { text, source: 'aria-describedby' };
    }
    const tooltip = [...document.querySelectorAll(PTAR.TOOLTIP_SELECTOR)].find((candidate) => {
      return !isExtensionElement(candidate) && PTAR.isVisible(candidate) && PTAR.getElementText(candidate, 1000);
    });
    return tooltip ? { text: PTAR.getElementText(tooltip, 1000), source: 'dom' } : null;
  }

  function recordHover(element, tooltip, source) {
    if (!recording || !element || !tooltip || isExtensionElement(element)) return;
    const description = PTAR.describeElement(element);
    const now = Date.now();
    if (lastTooltip.text === tooltip && lastTooltip.selector === description.selector && now - lastTooltip.at < PTAR.MESSAGE_DEDUPE_MS) return;
    lastTooltip = { text: tooltip, selector: description.selector, at: now };
    lastInteractionAt = now;
    const label = description.text ? ` "${description.text}"` : '';
    sendEvent('hover', PTAR_I18N.t('event.hover', {
      tag: description.tag || 'element',
      label,
      tooltip: ` - ${tooltip}`
    }), {
      ...description,
      tooltip,
      source
    });
  }

  function captureHover(element) {
    const tooltip = findTooltip(element);
    if (tooltip) recordHover(element, tooltip.text, tooltip.source);
  }

  function handleMouseover(event) {
    if (!recording) return;
    const element = eventElement(event);
    if (!(element instanceof Element) || isExtensionElement(element)) return;
    if (event.relatedTarget instanceof Node && element.contains(event.relatedTarget)) return;
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverElement = element;
    lastHoverAt = Date.now();
    hoverTimer = setTimeout(() => {
      hoverTimer = null;
      captureHover(element);
    }, PTAR.HOVER_DEBOUNCE_MS);
  }

  function handleMouseout(event) {
    if (!hoverElement) return;
    if (event.relatedTarget instanceof Node && hoverElement.contains(event.relatedTarget)) return;
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = null;
    hoverElement = null;
  }

  function flushInput(element) {
    const timer = inputTimers.get(element);
    if (timer) clearTimeout(timer);
    inputTimers.delete(element);
    if (!recording || isExtensionElement(element)) return;
    const description = PTAR.describeElement(element);
    const value = PTAR.getInputValue(element);
    lastInteractionAt = Date.now();
    sendEvent('input', PTAR_I18N.t('event.input', {
      value,
      field: description.placeholder || description.name || description.selector || description.tag
    }), {
      ...description,
      value
    });
  }

  function handleInput(event) {
    if (!recording) return;
    const element = eventElement(event);
    if (!(element instanceof Element) || isExtensionElement(element)) return;
    const existing = inputTimers.get(element);
    if (existing) clearTimeout(existing);
    inputTimers.set(element, setTimeout(() => flushInput(element), PTAR.INPUT_DEBOUNCE_MS));
  }

  function handleKeydown(event) {
    if (!recording || isExtensionElement(eventElement(event))) return;
    const modifiers = event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
    const specialKeys = ['Enter', 'Tab', 'Escape', 'Backspace', 'Delete', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'];
    if (!modifiers && !specialKeys.includes(event.key)) return;
    const key = PTAR.formatKey(event);
    lastInteractionAt = Date.now();
    sendEvent('keydown', PTAR_I18N.t('event.keydown', { key }), { key, target: PTAR.describeElement(eventElement(event)) });
  }

  function handleChange(event) {
    if (!recording) return;
    const element = eventElement(event);
    if (!(element instanceof Element) || isExtensionElement(element)) return;
    if (!['SELECT', 'OPTION', 'INPUT', 'TEXTAREA'].includes(element.tagName)) return;
    if (element.type === 'text' || element.type === 'email' || element.type === 'search' || element.type === 'url' || element.type === 'tel' || element.type === 'number') return;
    const description = PTAR.describeElement(element);
    const value = PTAR.getInputValue(element);
    lastInteractionAt = Date.now();
    sendEvent('change', PTAR_I18N.t('event.change', { control: description.selector || description.tag, value }), { ...description, value });
  }

  function handleSubmit(event) {
    if (!recording) return;
    const form = event.target instanceof HTMLFormElement ? event.target : eventElement(event);
    const description = PTAR.describeElement(form);
    lastInteractionAt = Date.now();
    sendEvent('submit', PTAR_I18N.t('event.submit', { form: description.selector || description.tag }), description);
  }

  function handleScroll(event) {
    if (!recording) return;
    if (scrollTimer) clearTimeout(scrollTimer);
    scrollTimer = setTimeout(() => {
      if (!recording) return;
      const target = event.target === document ? document.scrollingElement : event.target;
      const x = target?.scrollLeft ?? window.scrollX;
      const y = target?.scrollTop ?? window.scrollY;
      const description = target instanceof Element ? PTAR.describeElement(target) : { selector: 'document' };
      lastInteractionAt = Date.now();
      sendEvent('scroll', PTAR_I18N.t('event.scroll', { x: Math.round(x), y: Math.round(y) }), { ...description, x: Math.round(x), y: Math.round(y) });
    }, PTAR.SCROLL_DEBOUNCE_MS);
  }

  function collectCandidates(node, selector) {
    if (!(node instanceof Element)) return [];
    const candidates = [];
    if (node.matches(selector)) candidates.push(node);
    candidates.push(...node.querySelectorAll(selector));
    return candidates;
  }

  function handleMutations(mutations) {
    if (!recording) return;
    const messageCandidates = new Set();
    const tooltipCandidates = new Set();
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        for (const node of mutation.addedNodes) {
          for (const candidate of collectCandidates(node, PTAR.PAGE_MESSAGE_SELECTOR)) messageCandidates.add(candidate);
          for (const candidate of collectCandidates(node, PTAR.TOOLTIP_SELECTOR)) tooltipCandidates.add(candidate);
        }
      } else if (mutation.type === 'attributes') {
        if (mutation.target instanceof Element && mutation.target.matches(PTAR.PAGE_MESSAGE_SELECTOR)) {
          messageCandidates.add(mutation.target);
        }
        if (mutation.target instanceof Element && mutation.target.matches(PTAR.TOOLTIP_SELECTOR)) {
          tooltipCandidates.add(mutation.target);
        }
      } else if (mutation.type === 'characterData' && mutation.target.parentElement) {
        if (mutation.target.parentElement.matches(PTAR.PAGE_MESSAGE_SELECTOR)) {
          messageCandidates.add(mutation.target.parentElement);
        }
        if (mutation.target.parentElement.matches(PTAR.TOOLTIP_SELECTOR)) {
          tooltipCandidates.add(mutation.target.parentElement);
        }
      }
    }
    for (const candidate of messageCandidates) {
      if (candidate.matches(PTAR.TOOLTIP_SELECTOR)) continue;
      if (isExtensionElement(candidate) || !PTAR.isVisible(candidate)) continue;
      const text = PTAR.getElementText(candidate, 1000);
      if (!text) continue;
      const selector = PTAR.buildSelector(candidate);
      const now = Date.now();
      if (lastMessage.text === text && lastMessage.selector === selector && now - lastMessage.at < PTAR.MESSAGE_DEDUPE_MS) continue;
      lastMessage = { text, selector, at: now };
      sendEvent('page-message', PTAR_I18N.t('event.pageMessage', { text }), {
        text,
        selector,
        tag: candidate.tagName.toLowerCase(),
        associatedWithRecentInteraction: now - lastInteractionAt <= PTAR.MESSAGE_ASSOCIATION_MS
      });
    }
    for (const candidate of tooltipCandidates) {
      if (!hoverElement || Date.now() - lastHoverAt > PTAR.MESSAGE_ASSOCIATION_MS) continue;
      if (isExtensionElement(candidate) || !PTAR.isVisible(candidate)) continue;
      const text = PTAR.getElementText(candidate, 1000);
      if (text) recordHover(hoverElement, text, 'dom');
    }
  }

  function startCapture() {
    if (recording) return;
    recording = true;
    currentStatus = 'recording';
    document.addEventListener('click', handleClick, true);
    document.addEventListener('mouseover', handleMouseover, true);
    document.addEventListener('mouseout', handleMouseout, true);
    document.addEventListener('input', handleInput, true);
    document.addEventListener('keydown', handleKeydown, true);
    document.addEventListener('change', handleChange, true);
    document.addEventListener('submit', handleSubmit, true);
    document.addEventListener('scroll', handleScroll, true);
    observer = new MutationObserver(handleMutations);
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['role', 'aria-live', 'class', 'data-toast', 'data-message', 'data-notice', 'data-error', 'title', 'data-tooltip', 'aria-describedby']
    });
    injectPageHook();
    updateIndicator();
  }

  function pauseCapture() {
    recording = false;
    currentStatus = 'paused';
    observer?.disconnect();
    observer = null;
    if (scrollTimer) clearTimeout(scrollTimer);
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = null;
    hoverElement = null;
    for (const [element, timer] of inputTimers) clearTimeout(timer);
    inputTimers.clear();
    updateIndicator();
  }

  function stopCapture() {
    recording = false;
    currentStatus = 'idle';
    observer?.disconnect();
    observer = null;
    document.removeEventListener('click', handleClick, true);
    document.removeEventListener('mouseover', handleMouseover, true);
    document.removeEventListener('mouseout', handleMouseout, true);
    document.removeEventListener('input', handleInput, true);
    document.removeEventListener('keydown', handleKeydown, true);
    document.removeEventListener('change', handleChange, true);
    document.removeEventListener('submit', handleSubmit, true);
    document.removeEventListener('scroll', handleScroll, true);
    if (scrollTimer) clearTimeout(scrollTimer);
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = null;
    hoverElement = null;
    for (const [element, timer] of inputTimers) clearTimeout(timer);
    inputTimers.clear();
    removeIndicator();
  }

  function applyState(payload) {
    const active = payload?.active;
    if (!active) {
      sessionId = null;
      stopCapture();
      return;
    }
    if (sessionId !== active.id) {
      sessionId = active.id;
      lastMessage = { text: '', selector: '', at: 0 };
      lastTooltip = { text: '', selector: '', at: 0 };
      lastInteractionAt = 0;
    }
    if (active.status === 'recording') startCapture();
    if (active.status === 'paused') pauseCapture();
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'PTAR_STATE') {
      applyState(message.payload);
      sendResponse({ ok: true });
    }
    if (message.type === 'PTAR_FLUSH') {
      for (const element of [...inputTimers.keys()]) flushInput(element);
      if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
        if (hoverElement) captureHover(hoverElement);
      }
      sendResponse({ ok: true });
    }
    return false;
  });

  window.addEventListener('message', (event) => {
    if (event.source !== window || event.data?.source !== 'ptar-page-hook') return;
    const { type, payload } = event.data;
    if (type === 'console') {
      sendEvent('console', PTAR_I18N.t('event.console', {
        level: String(payload.level || 'error').toUpperCase(),
        message: payload.message
      }), payload);
    }
    if (type === 'exception') {
      sendEvent('exception', PTAR_I18N.t('event.exception', {
        name: payload.name || 'Error',
        message: payload.message
      }), payload);
    }
    if (type === 'navigation') {
      lastInteractionAt = Date.now();
      sendEvent('navigation', PTAR_I18N.t('event.navigation', { url: PTAR.redactUrl(payload.url) }), payload);
    }
  });

  PTAR_I18N.init(false).then(() => {
    if (currentStatus !== 'idle') updateIndicator();
  });

  chrome.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes.ptarLocale) return;
    PTAR_I18N.setLocale(changes.ptarLocale.newValue, false);
    if (currentStatus !== 'idle') updateIndicator();
  });

  chrome.runtime.sendMessage({ type: 'PTAR_CONTENT_READY' }).then(applyState).catch(() => {});
})();

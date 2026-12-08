(() => {
  if (document.documentElement.dataset.ptarHook === '1') return;
  document.documentElement.dataset.ptarHook = '1';

  function serialize(value) {
    if (value instanceof Error) return value.stack || `${value.name}: ${value.message}`;
    if (typeof value === 'string') return value;
    if (value === undefined) return 'undefined';
    if (value === null) return 'null';
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }

  function post(type, payload) {
    window.postMessage({ source: 'ptar-page-hook', type, payload }, '*');
  }

  for (const level of ['error', 'warn']) {
    const original = console[level];
    console[level] = function wrappedConsole(...args) {
      original.apply(console, args);
      post('console', {
        level,
        message: args.map(serialize).join(' '),
        stack: new Error().stack || ''
      });
    };
  }

  window.addEventListener('error', (event) => {
    post('exception', {
      name: event.error?.name || 'Error',
      message: event.message || 'Uncaught error',
      stack: event.error?.stack || `${event.filename}:${event.lineno}:${event.colno}`
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    post('exception', {
      name: reason?.name || 'UnhandledRejection',
      message: serialize(reason),
      stack: reason?.stack || ''
    });
  });

  for (const method of ['pushState', 'replaceState']) {
    const original = history[method];
    history[method] = function wrappedHistory(...args) {
      const result = original.apply(this, args);
      post('navigation', { url: location.href, navigationType: method });
      return result;
    };
  }
})();

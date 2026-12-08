import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';
import '../src/shared.js';

const PTAR = globalThis.PTAR;

test('shared.js can be injected more than once in the same context', () => {
  const source = readFileSync(new URL('../src/shared.js', import.meta.url), 'utf8');
  const context = createContext({});
  runInContext(source, context);
  assert.doesNotThrow(() => runInContext(source, context));
  assert.equal(context.PTAR.MAX_EVENTS, 10000);
});

test('redactUrl masks credentials and sensitive query parameters', () => {
  const redacted = PTAR.redactUrl('https://user:pass@example.com/path?token=abc&safe=1&session=xyz');
  assert.match(redacted, /\[REDACTED\]/);
  assert.doesNotMatch(redacted, /user:pass/);
  assert.match(redacted, /safe=1/);
});

test('redactText masks bearer tokens and password assignments', () => {
  const redacted = PTAR.redactText('Authorization: Bearer abc.def.ghi password="hunter2"');
  assert.match(redacted, /Bearer \[REDACTED\]/);
  assert.match(redacted, /password=\[REDACTED\]/);
  assert.doesNotMatch(redacted, /hunter2/);
});

test('isSensitiveElement detects password and payment fields', () => {
  assert.equal(PTAR.isSensitiveElement({ type: 'password' }), true);
  assert.equal(PTAR.isSensitiveElement({ type: 'text', autocomplete: 'cc-number' }), true);
  assert.equal(PTAR.isSensitiveElement({ type: 'text', name: 'otp' }), true);
  assert.equal(PTAR.isSensitiveElement({ type: 'text', name: 'email' }), false);
});

test('getInputValue masks sensitive values and reports checkbox state', () => {
  assert.equal(PTAR.getInputValue({ type: 'password', value: 'secret' }), '[REDACTED]');
  assert.equal(PTAR.getInputValue({ type: 'checkbox', checked: true }), 'checked');
  assert.equal(PTAR.getInputValue({ type: 'text', value: 'hello' }), 'hello');
});

test('buildSelector prefers stable identifiers', () => {
  assert.equal(PTAR.buildSelector({ id: 'save', tagName: 'BUTTON' }), '#save');
  assert.equal(PTAR.buildSelector({ tagName: 'BUTTON', getAttribute: () => 'save-order' }), '[data-testid="save-order"]');
  assert.equal(PTAR.buildSelector({ tagName: 'INPUT', name: 'email', getAttribute: () => null }), 'input[name="email"]');
});

test('sanitizeEvent redacts URLs and nested strings', () => {
  const event = PTAR.sanitizeEvent({
    timestamp: '2026-12-08T00:00:00.000Z',
    type: 'network',
    url: 'https://example.com?token=abc',
    summary: 'token=abc failed',
    data: { message: 'password=secret', nested: { url: 'https://example.com?key=xyz' } }
  });
  assert.doesNotMatch(event.url, /abc/);
  assert.doesNotMatch(event.summary, /abc/);
  assert.doesNotMatch(JSON.stringify(event.data), /secret|xyz/);
});

test('formatMarkdown groups events and escapes user text', () => {
  const markdown = PTAR.formatMarkdown({
    startedAt: '2026-12-08T00:00:00.000Z',
    endedAt: '2026-12-08T00:00:02.000Z',
    status: 'completed',
    url: 'https://example.com',
    title: 'Demo',
    events: [
      {
        timestamp: '2026-12-08T00:00:01.000Z',
        type: 'page-message',
        url: 'https://example.com',
        summary: 'Page message: failed | retry',
        data: { text: 'failed | retry', selector: '.toast' }
      },
      {
        timestamp: '2026-12-08T00:00:02.000Z',
        type: 'console',
        url: 'https://example.com',
        summary: 'ERROR: TypeError',
        data: { level: 'error', message: 'TypeError', stack: 'at demo.js:1:1' }
      }
    ]
  });
  assert.match(markdown, /# Browser Recording/);
  assert.match(markdown, /## Page Messages/);
  assert.match(markdown, /## Console and Exceptions/);
  assert.match(markdown, /failed \\\| retry/);
});

test('hover events include tooltip content in Markdown', () => {
  const event = {
    timestamp: '2026-12-08T00:00:01.000Z',
    type: 'hover',
    url: 'https://example.com',
    summary: 'Hovered button',
    data: { tag: 'button', text: 'Help', selector: '#help', tooltip: 'Open help center' }
  };
  assert.match(PTAR.eventSummary(event), /Hovered button "Help" - Open help center/);
  const markdown = PTAR.formatMarkdown({
    startedAt: '2026-12-08T00:00:00.000Z',
    endedAt: '2026-12-08T00:00:02.000Z',
    status: 'completed',
    url: 'https://example.com',
    title: 'Hover demo',
    events: [event]
  });
  assert.match(markdown, /## Interactions/);
  assert.match(markdown, /Tooltip: Open help center/);
});

test('formatMarkdown prefers a custom recording name', () => {
  const markdown = PTAR.formatMarkdown({
    startedAt: '2026-12-08T00:00:00.000Z',
    endedAt: '2026-12-08T00:00:01.000Z',
    status: 'completed',
    url: 'https://example.com',
    title: 'Page title',
    name: 'Checkout regression',
    events: []
  });
  assert.match(markdown, /Title: Checkout regression/);
  assert.doesNotMatch(markdown, /Title: Page title/);
});

test('isRecordableUrl allows normal websites and blocks browser pages', () => {
  assert.equal(PTAR.isRecordableUrl('https://example.com/path'), true);
  assert.equal(PTAR.isRecordableUrl('http://localhost:3000'), true);
  assert.equal(PTAR.isRecordableUrl('chrome://extensions'), false);
  assert.equal(PTAR.isRecordableUrl('https://chromewebstore.google.com/detail/test'), false);
});

test('formatDuration formats seconds, minutes, and hours', () => {
  assert.equal(PTAR.formatDuration(5000), '5s');
  assert.equal(PTAR.formatDuration(65000), '1m 5s');
  assert.equal(PTAR.formatDuration(3665000), '1h 1m 5s');
});

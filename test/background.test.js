import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createContext, runInContext } from 'node:vm';

const sharedSource = readFileSync(new URL('../src/shared.js', import.meta.url), 'utf8');
const i18nSource = readFileSync(new URL('../src/i18n.js', import.meta.url), 'utf8');
const backgroundSource = readFileSync(new URL('../src/background.js', import.meta.url), 'utf8');

async function createHarness() {
  const storage = {};
  const listeners = {};
  const context = createContext({
    console,
    URL,
    URLSearchParams,
    Date,
    Math,
    JSON,
    Error,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Promise,
    Map,
    Set,
    setTimeout,
    clearTimeout,
    chrome: {
      storage: {
        onChanged: { addListener() {} },
        local: {
          async get(keys) {
            if (typeof keys === 'string') return { [keys]: storage[keys] };
            return Object.fromEntries(keys.map((key) => [key, storage[key]]));
          },
          async set(values) {
            Object.assign(storage, values);
          },
          async remove(keys) {
            for (const key of Array.isArray(keys) ? keys : [keys]) delete storage[key];
          }
        }
      },
      action: {
        async setBadgeText() {},
        async setBadgeBackgroundColor() {},
        async setTitle() {}
      },
      tabs: {
        async sendMessage() {},
        async get() {
          return { id: 1, url: 'https://example.com/app', title: 'Example App' };
        },
        onRemoved: { addListener(callback) { listeners.tabRemoved = callback; } },
        onUpdated: { addListener(callback) { listeners.tabUpdated = callback; } }
      },
      runtime: {
        onMessage: { addListener(callback) { listeners.message = callback; } },
        onInstalled: { addListener() {} },
        onStartup: { addListener() {} }
      },
      scripting: {
        async executeScript() {}
      },
      webRequest: {
        onBeforeRequest: { addListener(callback) { listeners.beforeRequest = callback; } },
        onCompleted: { addListener(callback) { listeners.completed = callback; } },
        onErrorOccurred: { addListener(callback) { listeners.errorOccurred = callback; } }
      }
    }
  });
  context.importScripts = () => {
    runInContext(sharedSource, context);
    runInContext(i18nSource, context);
  };
  runInContext(backgroundSource, context);
  await new Promise((resolve) => setImmediate(resolve));

  function send(message) {
    return new Promise((resolve) => {
      listeners.message(message, { tab: { id: 1 } }, resolve);
    });
  }

  return { storage, listeners, send };
}

test('background recording lifecycle persists a completed session', async () => {
  const { storage, send } = await createHarness();
  const started = await send({ type: 'PTAR_START', tabId: 1 });
  assert.equal(started.active.status, 'recording');

  await send({
    type: 'PTAR_EVENT',
    payload: {
      timestamp: '2026-12-08T00:00:01.000Z',
      type: 'click',
      url: 'https://example.com/app',
      summary: 'Clicked Save',
      data: { selector: '#save' }
    }
  });

  const paused = await send({ type: 'PTAR_PAUSE', tabId: 1 });
  assert.equal(paused.active.status, 'paused');
  const resumed = await send({ type: 'PTAR_RESUME', tabId: 1 });
  assert.equal(resumed.active.status, 'recording');
  const stopped = await send({ type: 'PTAR_STOP', tabId: 1 });
  assert.equal(stopped.ok, true);
  assert.equal(stopped.session.status, 'completed');
  assert.equal(stopped.session.events.length, 1);
  assert.equal(storage.ptarSessions.length, 1);
  assert.equal(storage.ptarActiveSession, null);
});

test('background captures failed HTTP responses for the active tab', async () => {
  const { listeners, send } = await createHarness();
  await send({ type: 'PTAR_START', tabId: 1 });
  listeners.beforeRequest({
    requestId: 'request-1',
    tabId: 1,
    method: 'POST',
    url: 'https://example.com/api/orders?token=abc',
    timeStamp: 100
  });
  listeners.completed({
    requestId: 'request-1',
    tabId: 1,
    method: 'POST',
    url: 'https://example.com/api/orders?token=abc',
    statusCode: 500,
    timeStamp: 180
  });
  const stopped = await send({ type: 'PTAR_STOP', tabId: 1 });
  const network = stopped.session.events.find((event) => event.type === 'network');
  assert.equal(network.data.status, 500);
  assert.equal(network.data.durationMs, 80);
  assert.doesNotMatch(network.data.url, /abc/);
});

test('background renames active and completed sessions', async () => {
  const { storage, send } = await createHarness();
  const started = await send({ type: 'PTAR_START', tabId: 1 });
  const sessionId = started.active.id;
  const activeRename = await send({ type: 'PTAR_RENAME_SESSION', sessionId, name: 'QA Flow' });
  assert.equal(activeRename.ok, true);
  assert.equal(activeRename.session.name, 'QA Flow');
  assert.equal(storage.ptarActiveSession.name, 'QA Flow');

  await send({ type: 'PTAR_STOP', tabId: 1 });
  const completedRename = await send({ type: 'PTAR_RENAME_SESSION', sessionId, name: 'Final QA' });
  assert.equal(completedRename.ok, true);
  assert.equal(storage.ptarSessions[0].name, 'Final QA');
});

test('background deletes active and completed sessions', async () => {
  const { storage, send } = await createHarness();
  const started = await send({ type: 'PTAR_START', tabId: 1 });
  const activeId = started.active.id;
  const activeDelete = await send({ type: 'PTAR_DELETE_SESSION', sessionId: activeId });
  assert.equal(activeDelete.ok, true);
  assert.equal(storage.ptarActiveSession, undefined);

  const second = await send({ type: 'PTAR_START', tabId: 1 });
  await send({ type: 'PTAR_STOP', tabId: 1 });
  const completedDelete = await send({ type: 'PTAR_DELETE_SESSION', sessionId: second.active.id });
  assert.equal(completedDelete.ok, true);
  assert.equal(storage.ptarSessions.length, 0);
});

test('background clear all removes active and completed sessions', async () => {
  const { storage, send } = await createHarness();
  await send({ type: 'PTAR_START', tabId: 1 });
  await send({ type: 'PTAR_STOP', tabId: 1 });
  await send({ type: 'PTAR_START', tabId: 1 });
  const response = await send({ type: 'PTAR_CLEAR_ALL' });
  assert.equal(response.ok, true);
  assert.equal(storage.ptarActiveSession, undefined);
  assert.equal(storage.ptarSessions, undefined);
});

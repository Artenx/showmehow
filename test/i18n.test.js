import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/shared.js';
import '../src/i18n.js';

const PTAR = globalThis.PTAR;
const I18N = globalThis.PTAR_I18N;

test('i18n switches between Simplified Chinese and English', () => {
  I18N.setLocale('zh-CN', false);
  assert.equal(I18N.t('popup.start'), '开始录制');
  assert.equal(I18N.t('dashboard.copy'), '复制 Markdown');
  I18N.setLocale('en', false);
  assert.equal(I18N.t('popup.start'), 'Start recording');
  assert.equal(I18N.t('dashboard.copy'), 'Copy Markdown');
});

test('Markdown report remains English when the interface uses Chinese', () => {
  I18N.setLocale('zh-CN', false);
  const markdown = PTAR.formatMarkdown({
    startedAt: '2026-12-08T00:00:00.000Z',
    endedAt: '2026-12-08T00:00:01.000Z',
    status: 'completed',
    url: 'https://example.com',
    title: '示例',
    events: [
      {
        timestamp: '2026-12-08T00:00:01.000Z',
        type: 'click',
        url: 'https://example.com',
        summary: 'Clicked button Save',
        data: { tag: 'button', text: '保存', selector: '#save' }
      }
    ]
  });
  assert.match(markdown, /# Browser Recording/);
  assert.match(markdown, /## Interactions/);
  assert.match(markdown, /Clicked button "保存"/);
  assert.match(markdown, /Status: Completed/);
  I18N.setLocale('en', false);
});

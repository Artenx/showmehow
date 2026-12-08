# showmeHow

Feature Name: pure-text-action-recorder
Updated: 2026-12-08

## Description

A Chrome Manifest V3 extension that records user interactions, visible page messages, console errors, JavaScript exceptions, and failed HTTP requests. The extension stores sessions locally and exports a single Markdown report. The implementation uses vanilla JavaScript and the Node.js built-in test runner, with no runtime or build dependencies.

## Architecture

```mermaid
graph TD
    A["Popup UI"] -->|"start pause resume stop"| B["Background Service Worker"]
    C["Content Script"] -->|"interaction and page-message events"| B
    D["Main World Page Hook"] -->|"console exception navigation events"| C
    B -->|"session state"| C
    B -->|"local persistence"| E["chrome.storage.local"]
    F["Dashboard UI"] -->|"load sessions"| E
    F -->|"Markdown copy download"| G["User"]
    H["chrome.webRequest"] -->|"failed HTTP events"| B
```

The background service worker owns recording state and persists sessions. Content scripts capture DOM interactions and visible messages. A small main-world hook captures console output, uncaught exceptions, unhandled rejections, and SPA navigation. The popup controls recording, and the dashboard reviews and exports completed sessions.

## Components and Interfaces

### Manifest

- Manifest V3 with `background`, `action`, `content_scripts`, and `web_accessible_resources`.
- Permissions: `activeTab`, `storage`, `scripting`, `webRequest`, `clipboardWrite`, and `tabs`.
- Host access: `http://*/*` and `https://*/*`.
- Toolbar and extension icons: `assets/icon-16.png`, `assets/icon-32.png`, `assets/icon-48.png`, and `assets/icon-128.png`.
- Canonical vector source: `assets/icon.svg`.

### Background Service Worker

Message commands:

- `PTAR_GET_STATE`: returns the active recording state for a tab.
- `PTAR_START`: creates a recording for a tab.
- `PTAR_PAUSE`: pauses the active recording.
- `PTAR_RESUME`: resumes the active recording.
- `PTAR_STOP`: finalizes and persists the active recording.
- `PTAR_EVENT`: appends a sanitized event to the active recording.
- `PTAR_CONTENT_READY`: returns the current state to a newly injected content script.
- `PTAR_RENAME_SESSION`: updates the custom name of an active or completed recording.
- `PTAR_DELETE_SESSION`: deletes an active or completed recording.
- `PTAR_CLEAR_ALL`: clears locally stored sessions after user confirmation.

The service worker listens to `chrome.webRequest` completion and error events and records HTTP failures for the active tab.

### Content Script

- Captures `click`, `hover`, `input`, `keydown`, `change`, `submit`, and `scroll`.
- Captures native `title`, `data-tooltip`, `aria-describedby`, and custom DOM tooltip text after a hover debounce.
- Captures SPA navigation through the main-world hook.
- Observes DOM mutations for alert, toast, status, inline error, and success messages.
- Uses a Shadow DOM recording indicator.
- Sends sanitized events to the background service worker.
- Injects `page-hook.js` as a web-accessible resource.

### Main World Hook

- Wraps `console.error` and `console.warn`.
- Listens for `error` and `unhandledrejection`.
- Wraps `history.pushState` and `history.replaceState`.
- Posts events to the content script through `window.postMessage`.

### Shared Utilities

- Sensitive-field detection.
- Text and URL redaction.
- Element description and selector generation.
- Event identifiers and timestamps.
- Markdown report generation.

### Localization

`src/i18n.js` provides Simplified Chinese and English dictionaries, browser-language detection, a manual language toggle, and persisted locale selection through `ptarLocale`. Popup controls, dashboard actions, status labels, and the recording indicator use the selected locale. Markdown headings, event summaries, and report details use fixed English labels.

### Popup and Dashboard

- Popup shows recording state, event count, duration, language control, and recording controls.
- Dashboard lists completed sessions with ellipsis truncation and full-title hover text, displays chronological events, previews localized Markdown, and supports copy, download, language switching, and clear-all actions.
- Dashboard layout stacks the session list above the detail at viewport widths of 860 px or smaller.

## Data Models

### Recording Session

```json
{
  "id": "string",
  "tabId": 1,
  "status": "recording | paused | completed | truncated",
  "startedAt": "ISO-8601 string",
  "endedAt": "ISO-8601 string",
  "url": "string",
  "title": "string",
  "name": "string",
  "events": []
}
```

### Event

```json
{
  "id": "string",
  "timestamp": "ISO-8601 string",
  "type": "click | hover | input | keydown | change | submit | scroll | navigation | page-message | console | exception | network",
  "url": "string",
  "summary": "string",
  "data": {}
}
```

### Storage Keys

- `ptarActiveSession`: active or paused session.
- `ptarSessions`: completed sessions, capped at 50.
- `ptarSettings`: reserved for future preferences.
- `ptarLocale`: selected interface locale, `en` or `zh-CN`.

## Correctness Properties

1. Events are appended in timestamp order and retain their original tab association.
2. Input events are debounced for 500 ms and scroll events for 350 ms.
3. Duplicate page messages with identical text and target are suppressed for 1000 ms.
4. Sensitive values are masked before events reach persistent storage.
5. A session stops accepting events after 10000 events and is marked truncated.
6. Only the active tab can append events to a recording.
7. Completed sessions are exported as valid Markdown with escaped user content.

## Error Handling

- If content-script injection is unavailable, the popup reports the limitation.
- If the main-world hook fails to load, interaction recording continues and a system event notes the missing runtime-error capture.
- If local storage writes fail, the background service worker keeps the session in memory and reports a persistence warning.
- If clipboard access fails, the dashboard keeps the Markdown visible for manual copying.
- If a page navigates during recording, the content script reconnects through `PTAR_CONTENT_READY`.

## Test Strategy

- Node.js built-in tests cover redaction, sensitive-field classification, selector generation, event formatting, and Markdown escaping.
- `node --check` validates every JavaScript source file.
- A dependency-free build script validates `manifest.json` and copies extension resources into `dist/`.
- Manual Chrome verification covers start/pause/resume/stop, form input masking, visible toast capture, console exceptions, HTTP failures, session persistence, and Markdown export.

## References

- Chrome Manifest V3: https://developer.chrome.com/docs/extensions/develop/concepts/manifest
- Chrome Web Request API: https://developer.chrome.com/docs/extensions/reference/api/webRequest
- Chrome Storage API: https://developer.chrome.com/docs/extensions/reference/api/storage

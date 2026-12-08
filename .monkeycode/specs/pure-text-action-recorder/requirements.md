# Requirements Document

## Introduction

Build a Chrome Manifest V3 extension that records browser interactions and runtime problems as structured text. The extension stores recordings locally and exports Markdown without capturing video or screenshots.

## Glossary

- **System**: The showmeHow Chrome extension.
- **Recording**: A user-started session containing ordered interaction, page-message, console, exception, and network events.
- **Sensitive Field**: A password, payment card, OTP, token, or other field identified by type, autocomplete, name, id, label, or placeholder.
- **Page Message**: Visible text inserted or updated in an alert, toast, inline error, or status region.
- **Export**: A Markdown representation of a Recording.

## Requirements

### Requirement 1: Recording Lifecycle

**User Story:** As a user, I want to start, pause, resume, and stop recording, so that I control which browser activity is captured.

#### Acceptance Criteria

1. WHEN the user clicks Start in the extension popup, the System SHALL create a Recording for the active tab.
2. WHILE a Recording is active, the System SHALL display a visible recording indicator in the tab.
3. WHEN the user clicks Pause, the System SHALL retain captured events and stop capturing new events.
4. WHEN the user clicks Resume, the System SHALL append new events to the same Recording.
5. WHEN the user clicks Stop, the System SHALL finalize the Recording and make it available for review and export.

### Requirement 2: Interaction Capture

**User Story:** As a tester, I want clicks, input values, keyboard shortcuts, form changes, submissions, navigation, and scrolling recorded as text, so that I can reproduce a workflow.

#### Acceptance Criteria

1. WHEN the user clicks an element during a Recording, the System SHALL record the timestamp, page URL, element tag, accessible name or text, and stable selector candidates.
2. WHEN the user types in a non-sensitive field during a Recording, the System SHALL record the field label or selector and the final input value after a 500 ms debounce.
3. WHEN the user types in a Sensitive Field, the System SHALL record the field identity and a masked value.
4. WHEN the user presses a key combination during a Recording, the System SHALL record the key names and modifier keys.
5. WHEN the user changes a select, checkbox, radio button, or form submission during a Recording, the System SHALL record the control identity and resulting value or state.
6. WHEN the page navigates or changes its SPA route during a Recording, the System SHALL record the new URL and navigation type.
7. WHEN the user scrolls during a Recording, the System SHALL record the scroll target and offset after a 350 ms debounce.

### Requirement 3: Page Message Capture

**User Story:** As a tester, I want visible error and status messages captured, so that I can understand what the page displayed after an action.

#### Acceptance Criteria

1. WHEN a DOM mutation inserts or updates an element matching `[role="alert"]`, `[role="status"]`, `[aria-live]`, `.toast`, `.notification`, `.alert`, `.error`, `.success`, or a data attribute containing `toast`, `message`, `notice`, or `error`, the System SHALL record the visible text as a Page Message.
2. WHEN a Page Message duplicates the most recent message with identical text and target, the System SHALL suppress the duplicate for 1000 ms.
3. WHEN a Page Message contains Sensitive Field data, the System SHALL mask the sensitive value before storage.
4. WHEN a Page Message appears within 3000 ms after an interaction, the System SHALL associate the message with the most recent interaction.

### Requirement 4: Runtime Error Capture

**User Story:** As a developer, I want console errors, uncaught exceptions, and unhandled promise rejections captured, so that I can diagnose failures from the text report.

#### Acceptance Criteria

1. WHEN `console.error` or `console.warn` is called during a Recording, the System SHALL record the level, message, timestamp, and available stack trace.
2. WHEN an uncaught JavaScript error occurs during a Recording, the System SHALL record the error name, message, and stack trace.
3. WHEN an unhandled promise rejection occurs during a Recording, the System SHALL record the rejection reason and available stack trace.
4. WHEN an error event contains a token, password, or credential-like string, the System SHALL redact the sensitive substring before storage.

### Requirement 5: Network Failure Capture

**User Story:** As a developer, I want failed or unsuccessful HTTP requests captured, so that I can correlate UI behavior with backend failures.

#### Acceptance Criteria

1. WHEN an HTTP request completes with status 400 or greater during a Recording, the System SHALL record the method, URL, status, and duration.
2. WHEN an HTTP request fails before a response is received during a Recording, the System SHALL record the method, URL, and failure text.
3. WHEN a request URL contains a sensitive query parameter, the System SHALL redact the parameter value before storage.
4. WHEN a request includes authentication headers or a request body, the System SHALL omit the headers and body from storage.

### Requirement 6: Markdown Export

**User Story:** As a user, I want to review and export a Recording as Markdown, so that I can share it or use it in documentation and bug reports.

#### Acceptance Criteria

1. WHEN the user opens a completed Recording, the System SHALL display the events in chronological order.
2. WHEN the user opens a completed Recording, the System SHALL generate a Markdown report with session metadata, interactions, page messages, console errors, exceptions, and network failures.
3. WHEN the user clicks Copy, the System SHALL copy the Markdown report to the clipboard.
4. WHEN the user clicks Download, the System SHALL download the Markdown report with a timestamped filename.

### Requirement 7: Local Storage and Privacy

**User Story:** As a privacy-conscious user, I want recordings stored locally and sensitive data masked, so that the extension protects my information.

#### Acceptance Criteria

1. WHILE the System is idle, the System SHALL store Recording data only in `chrome.storage.local`.
2. WHEN the user clicks Clear, the System SHALL remove all stored Recording data after confirmation.
3. WHEN the System captures a password field, the System SHALL store `[REDACTED]` in place of the value.
4. WHEN the System captures a URL containing `token`, `key`, `secret`, `password`, or `session`, the System SHALL redact the corresponding query value.
5. WHEN the active page uses `chrome://`, `chrome-extension://`, or the Chrome Web Store, the System SHALL decline to start a Recording and explain the restriction.
6. WHEN the user pauses a Recording, the System SHALL continue to show the paused state until the user resumes or stops.

### Requirement 8: Capacity and Performance

**User Story:** As a user, I want the extension to remain responsive during long sessions, so that recording does not disrupt browsing.

#### Acceptance Criteria

1. WHEN a Recording reaches 10000 events, the System SHALL stop adding new events and mark the Recording as truncated.
2. WHEN the System stores more than 50 completed Recordings, the System SHALL remove the oldest completed Recording.
3. WHILE a Recording is active, the System SHALL debounce input events for 500 ms and scroll events for 350 ms.
4. WHEN the page prevents content-script injection, the System SHALL report that interaction capture is unavailable for that page.

### Requirement 9: Interface Layout and Localization

**User Story:** As a user, I want a responsive interface and Simplified Chinese support, so that I can review long session titles and use the extension in my preferred language.

#### Acceptance Criteria

1. WHEN a session title exceeds the sidebar width, the System SHALL truncate the title with an ellipsis and expose the full title on hover.
2. WHEN the dashboard width is 860 px or smaller, the System SHALL stack the session list above the recording detail.
3. WHEN the browser UI language is Simplified Chinese, the System SHALL display Simplified Chinese interface text.
4. WHEN the user activates the language control, the System SHALL switch between Simplified Chinese and English and persist the selection locally.
5. WHILE a recording indicator is visible, the System SHALL display the indicator text in the selected language.
6. WHEN the System generates a Markdown report, the System SHALL use English report labels and event summaries.

### Requirement 10: Extension Icon

**User Story:** As a user, I want a recognizable extension icon, so that I can identify showmeHow quickly in the browser toolbar.

#### Acceptance Criteria

1. WHEN the extension is installed, the System SHALL display a cursor-and-text-lines icon in the browser toolbar.
2. WHEN Chrome requests an extension icon, the System SHALL provide 16, 32, 48, and 128 pixel PNG assets.
3. WHEN the popup or dashboard opens, the System SHALL display the same brand icon in the interface header.

### Requirement 11: Recording Rename

**User Story:** As a user, I want to rename a recording session, so that I can identify it later without relying on the page title.

#### Acceptance Criteria

1. WHEN the user selects a recording and activates Rename, the System SHALL display an editable name field containing the current display name.
2. WHEN the user saves a non-empty name of 120 characters or fewer, the System SHALL persist the custom name on the recording.
3. WHEN the user cancels the rename action or presses Escape, the System SHALL close the editor and preserve the previous name.
4. WHEN a recording has a custom name, the System SHALL display that name in the session list, recording detail, popup status, and Markdown report.
5. WHEN the user renames an active recording, the System SHALL preserve the custom name when the recording completes.

### Requirement 12: Hover and Tooltip Capture

**User Story:** As a tester, I want hover targets and tooltip text recorded, so that I can understand interactions that reveal additional information.

#### Acceptance Criteria

1. WHEN the user hovers over an element with a native `title`, `data-tooltip`, `aria-describedby`, or visible custom tooltip, the System SHALL record a hover event after a 300 ms debounce.
2. WHEN a custom tooltip is inserted or updated within 3000 ms after a hover, the System SHALL record the visible tooltip text with the hovered target.
3. WHEN identical tooltip text for the same target appears within 1000 ms, the System SHALL suppress the duplicate.
4. WHEN a hover event is exported, the System SHALL include the target descriptor and tooltip text in the Markdown report.

### Requirement 13: Recording Deletion

**User Story:** As a user, I want to delete a recording session, so that I can remove unwanted local records.

#### Acceptance Criteria

1. WHEN the user activates Delete on a selected recording and confirms, the System SHALL remove that recording from local storage.
2. WHEN the user deletes an active recording, the System SHALL stop capture, clear the recording indicator, and remove the active session.
3. WHEN deletion completes, the System SHALL refresh the session list and select the next available recording.
4. WHEN the user cancels the confirmation, the System SHALL preserve the recording.

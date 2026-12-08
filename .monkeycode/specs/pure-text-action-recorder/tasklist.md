# Implementation Task List

- [x] Implement the complete showmeHow MVP.
  - [x] Create the dependency-free Chrome extension scaffold and build scripts.
  - [x] Implement shared redaction, selector, and Markdown utilities with unit tests.
  - [x] Implement background recording state, persistence, and network failure capture.
  - [x] Implement content-script interaction and visible page-message capture.
  - [x] Implement main-world console, exception, rejection, and SPA navigation capture.
  - [x] Implement popup controls and dashboard review/export UI.
  - [x] Run syntax checks, unit tests, and the extension build.
- [x] Optimize dashboard overflow and add Simplified Chinese localization.
  - [x] Constrain long session titles and add responsive layout.
  - [x] Add English and Simplified Chinese dictionaries with a persisted language toggle.
  - [x] Localize popup, dashboard, and recording indicator while keeping Markdown reports in English.
- [x] Add the showmeHow brand icon and toolbar assets.
  - [x] Create SVG source and 16/32/48/128 PNG icons.
  - [x] Register manifest icons and display the brand icon in popup and dashboard headers.
- [x] Add manual recording session rename.
  - [x] Support inline rename for active and completed sessions.
  - [x] Persist custom names and synchronize popup, dashboard, and Markdown titles.

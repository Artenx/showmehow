# 架构

## 概述

showmeHow 是一个 Chrome Manifest V3 扩展。用户在普通 HTTP 或 HTTPS 页面启动录制后，扩展按时间顺序记录点击、输入、键盘快捷键、表单变化、滚动、页面跳转、可见提示、Console、JavaScript 异常和失败请求。录制数据保存在 `chrome.storage.local`，用户通过仪表板复制或下载 Markdown 报告。

扩展使用 vanilla JavaScript、Node.js 内置测试运行器和依赖自由的构建脚本。它不包含后端服务、数据库、视频或截图采集。

## 技术栈

- 语言：JavaScript、HTML、CSS、JSON。
- 扩展平台：Chrome Manifest V3，最低 Chrome 116。
- 图标：SVG 源文件与 16/32/48/128 PNG 工具栏资源。
- 测试：`node:test`。
- 构建：Node.js 文件复制脚本。
- 存储：`chrome.storage.local`。
- 国际化：自定义中英文词典与本地语言偏好。

## 项目结构

```text
.
├── manifest.json
├── package.json
├── assets/
│   ├── icon.svg
│   └── icon-16.png / icon-32.png / icon-48.png / icon-128.png
├── scripts/
│   ├── build.mjs
│   ├── check.mjs
│   └── generate-icons.mjs
├── src/
│   ├── background.js
│   ├── content.js
│   ├── page-hook.js
│   ├── shared.js
│   ├── i18n.js
│   ├── popup.html
│   ├── popup.css
│   ├── popup.js
│   ├── dashboard.html
│   ├── dashboard.css
│   └── dashboard.js
└── test/
    ├── background.test.js
    └── shared.test.js
```

## 子系统

### 后台服务 worker

`src/background.js` 管理当前录制会话、暂停与恢复、完成入库、50 个会话上限、10000 个事件上限和 `chrome.webRequest` 网络失败采集。它负责向内容脚本广播状态，并更新扩展徽章。

### 内容脚本

`src/content.js` 捕获 DOM 交互和可见页面消息。输入事件防抖 500 ms，滚动事件防抖 350 ms。脚本通过 Shadow DOM 显示录制状态，并使用 `MutationObserver` 捕获 Toast、Alert、状态区和常见错误类名。

### 主世界钩子

`src/page-hook.js` 在页面主世界运行，包装 `console.error`、`console.warn`、`window.error`、`unhandledrejection`、`history.pushState` 和 `history.replaceState`。事件通过 `window.postMessage` 发给内容脚本。

### 共享工具

`src/shared.js` 提供敏感字段识别、文本与 URL 脱敏、元素描述、选择器生成、事件清理和 Markdown 报告生成。后台、内容脚本、弹窗和仪表板共享这些工具。

### 国际化

`src/i18n.js` 提供简体中文和英文词典、浏览器语言检测、手动切换及 `ptarLocale` 本地偏好。弹窗、仪表板和录制指示器使用当前语言，Markdown 报告固定使用英文标签和事件摘要。

### 用户界面

`src/popup.html` 提供开始、暂停、恢复、停止和语言控制。`src/dashboard.html` 列出本地会话，长标题使用省略号并在悬停时显示完整文本；窄屏下会话列表堆叠在详情上方。仪表板支持复制、下载、语言切换和清空。

## 数据流

```mermaid
sequenceDiagram
    participant U as User
    participant P as Popup
    participant B as Background
    participant C as Content Script
    participant H as Page Hook
    participant S as chrome.storage.local
    participant D as Dashboard

    U->>P: Start recording
    P->>B: PTAR_START
    B->>C: PTAR_STATE(recording)
    C->>H: Ensure main-world hook
    U->>C: Click, type, scroll
    C->>B: PTAR_EVENT
    H->>C: Console, exception, navigation
    C->>B: PTAR_EVENT
    B->>S: Persist active session
    U->>P: Stop recording
    P->>B: PTAR_STOP
    B->>S: Save completed session
    U->>D: Open dashboard
    D->>S: Load sessions
    D->>U: Markdown preview and export
```

## 存储与限制

- `ptarActiveSession`：当前录制或暂停的会话。
- `ptarSessions`：已完成会话，最多保留 50 个。
- `ptarLocale`：界面语言，`en` 或 `zh-CN`。
- 单会话最多记录 10000 个事件，达到上限后标记为 `truncated`。
- 密码、支付、OTP、Token 等字段在写入前遮蔽。
- URL 中的 `token`、`key`、`secret`、`password`、`session` 和 `auth` 查询参数会被遮蔽。

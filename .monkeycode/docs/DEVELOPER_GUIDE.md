# 开发者指南

## 项目目的

showmeHow 将浏览器操作和运行错误转换为结构化 Markdown，帮助测试人员、开发者和 AI 编程助手复现问题。项目保持本地存储，不依赖后端服务。

## 环境要求

- Node.js 20 或更高版本。
- Chrome 116 或更高版本。
- 无需安装 npm 依赖。

## 命令

```bash
npm run check
npm test
npm run icons
npm run build
```

- `npm run check`：对所有 JavaScript 文件执行 `node --check`，并校验 JSON。
- `npm test`：运行共享工具和后台状态机测试。
- `npm run icons`：从脚本生成 16/32/48/128 PNG 图标。
- `npm run build`：自动重建图标、校验 manifest 引用文件并生成 `dist/`。

## 加载扩展

1. 在项目根目录执行 `npm run build`。
2. 打开 `chrome://extensions`。
3. 开启“开发者模式”。
4. 点击“加载已解压的扩展程序”。
5. 选择 `/workspace/dist`。
6. 打开任意普通 HTTP 或 HTTPS 页面。
7. 点击扩展图标，开始录制并执行操作。
8. 停止录制后，打开仪表板复制或下载 Markdown。

## 手动验证清单

- 开始、暂停、恢复和停止录制。
- 点击按钮并确认文本步骤包含元素标签、文本和选择器。
- 输入普通文本并确认值被记录。
- 输入密码并确认值显示为 `[REDACTED]`。
- 触发 Toast 或 `[role="alert"]`，确认页面消息被记录。
- 在页面 Console 执行 `console.error`，确认错误被记录。
- 触发未捕获异常或 Promise 拒绝，确认堆栈被记录。
- 请求返回 500 的接口，确认网络失败被记录。
- 停止录制并在仪表板复制、下载 Markdown。
- 点击语言按钮，确认界面在中英文之间切换，Markdown 报告保持英文。
- 使用长 URL 标题确认会话列表显示省略号，悬停可见完整标题。
- 点击重命名，修改活动会话和已完成会话的名称，确认列表、弹窗和 Markdown 标题同步更新。
- 悬停带有 `title` 或自定义 Tooltip 的元素，确认悬浮文本被记录。
- 删除活动会话和已完成会话，确认列表刷新且活动录制停止。

## 代码约定

- 使用 vanilla JavaScript，不引入运行时框架。
- 共享逻辑放在 `src/shared.js`。
- 后台消息统一使用 `PTAR_` 前缀。
- 用户内容在写入存储前经过脱敏。
- 仪表板使用 `textContent` 展示用户内容。
- 界面与 Markdown 文案统一放在 `src/i18n.js`。
- 长会话标题使用 CSS 省略号，并通过 `title` 属性展示完整文本。
- 测试使用 Node.js 内置 `node:test`。

## 常见修改

### 新增页面消息选择器

修改 `src/shared.js` 中的 `PAGE_MESSAGE_SELECTOR`，并在 `test/shared.test.js` 或手动验证中覆盖新选择器。

### 新增事件类型

1. 在内容脚本、主世界钩子或后台中产生事件。
2. 在 `src/shared.js` 的 `eventDetails` 和 `formatMarkdown` 中增加展示逻辑。
3. 更新 `.monkeycode/docs/INTERFACES.md`。
4. 添加对应测试。

### 调整隐私规则

修改 `src/shared.js` 中的 `isSensitiveElement`、`redactText` 和 `redactUrl`，并补充单元测试。

# showmeHow

![showmeHow icon](assets/icon-128.png)

`showmeHow` 是一个 Chrome Manifest V3 扩展，用于将浏览器操作和运行错误记录为结构化文本，并导出为 Markdown 报告。扩展不录制视频、不生成截图，所有数据默认保存在本地。

## 功能

- 记录点击、Hover/Tooltip、输入、键盘快捷键、表单变化、提交、滚动和页面跳转。
- 捕获页面可见的 Toast、Alert、状态区和内联错误提示。
- 捕获 `console.error`、`console.warn`、未捕获异常和未处理的 Promise 拒绝。
- 捕获 HTTP 4xx/5xx 和失败请求的 method、URL、状态码与耗时。
- 支持开始、暂停、继续和停止录制。
- 支持手动修改录制会话名称。
- 支持删除单条录制记录。
- 支持简体中文和英文界面切换。
- Markdown 报告固定使用英文，便于分享给开发团队或 AI 编程助手。
- 密码、支付卡、OTP、Token 等敏感字段自动脱敏。

## 安装

### 从源码安装

要求：Chrome 116+、Node.js 20+。

```bash
git clone https://github.com/Artenx/showmehow.git
cd showmehow
npm run build
```

1. 打开 `chrome://extensions`。
2. 开启“开发者模式”。
3. 点击“加载已解压的扩展程序”。
4. 选择项目中的 `dist` 目录。

### 更新扩展

重新构建后，在 `chrome://extensions` 中点击 `showmeHow` 卡片上的“重新加载”。如果之前加载的是其他目录副本，需要移除旧扩展并重新选择最新的 `dist` 目录。

## 使用

1. 打开任意普通 HTTP 或 HTTPS 网站。
2. 点击浏览器工具栏中的 `showmeHow` 图标。
3. 点击“开始录制”。
4. 执行需要记录的操作或复现问题。
5. 点击“停止”。
6. 打开“录制面板”，选择会话后即可复制或下载 Markdown。

录制详情标题旁提供“重命名”入口。自定义名称会同步显示在会话列表、弹窗状态和 Markdown 报告中。

## 隐私

- 录制数据保存在 `chrome.storage.local`。
- 扩展不保存请求体、响应体、认证头或 Cookie。
- URL 中的 `token`、`key`、`secret`、`password`、`session` 和 `auth` 查询参数会自动遮蔽。
- 密码、支付卡、OTP、Token 等敏感输入会记录为 `[REDACTED]`。
- 用户可以在录制面板中清空全部本地记录。

## 开发

项目使用 vanilla JavaScript 和 Node.js 内置测试运行器，无第三方运行时依赖。

```bash
npm run check
npm test
npm run icons
npm run build
```

- `npm run check`：JavaScript 语法和 JSON 配置检查。
- `npm test`：共享工具、后台状态机和国际化测试。
- `npm run icons`：生成 16/32/48/128 PNG 图标。
- `npm run build`：重建图标并生成 `dist/`。

## 项目结构

```text
.
├── assets/          # SVG 源文件与 PNG 图标
├── scripts/         # 检查、图标生成和构建脚本
├── src/             # 扩展源码
│   ├── background.js
│   ├── content.js
│   ├── page-hook.js
│   ├── shared.js
│   ├── i18n.js
│   ├── popup.*
│   └── dashboard.*
├── test/            # Node.js 单元测试
├── manifest.json
└── package.json
```

## 已知限制

- 仅支持普通 HTTP 和 HTTPS 页面，不支持 `chrome://`、扩展页面和 Chrome Web Store。
- 页面提示采集基于常见选择器和 DOM 变化检测，特殊页面可能需要补充规则。
- 单会话最多记录 10000 个事件，本地最多保留 50 个已完成会话。
- Markdown 报告语言固定为英文。

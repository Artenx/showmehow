# Event

Event 是录制会话中的原子记录。每个事件包含时间、类型、页面 URL、摘要和结构化数据。

## 结构

```json
{
  "id": "evt-...",
  "timestamp": "2026-12-08T00:00:01.000Z",
  "type": "click",
  "url": "https://example.com",
  "summary": "Clicked button \"Save\"",
  "data": {
    "tag": "button",
    "selector": "#save",
    "text": "Save"
  }
}
```

## 分类

- 交互：`click`、`input`、`keydown`、`change`、`submit`、`scroll`、`navigation`。
- 页面消息：`page-message`。
- 运行错误：`console`、`exception`。
- 网络：`network`。
- 系统：`system`。

## 不变量

- 时间戳使用 ISO-8601。
- URL 和文本在持久化前脱敏。
- 敏感输入值存储为 `[REDACTED]`。
- 页面消息在 1000 ms 内按文本和选择器去重。

## 代码位置

- 事件产生：`src/content.js`、`src/page-hook.js`、`src/background.js`
- 事件清理：`src/shared.js`
- 事件展示：`src/shared.js`、`src/dashboard.js`

# Recording

Recording 表示一次用户控制的浏览器录制会话。它包含会话元数据和一个有序事件列表。

## 结构

```json
{
  "id": "session-...",
  "tabId": 1,
  "status": "recording",
  "startedAt": "2026-12-08T00:00:00.000Z",
  "endedAt": null,
  "url": "https://example.com",
  "title": "Example",
  "events": []
}
```

## 状态

| 状态 | 说明 |
|---|---|
| `recording` | 正在采集事件 |
| `paused` | 暂停采集，保留已有事件 |
| `completed` | 用户停止，会话已保存 |
| `truncated` | 达到 10000 个事件上限 |

## 不变量

- 同一时间最多存在一个活动会话。
- 事件只能追加到匹配的活动标签页。
- 暂停期间不接收新事件。
- 完成会话写入 `ptarSessions`，最多保留 50 个。

## 代码位置

- 生命周期：`src/background.js`
- 内容脚本状态同步：`src/content.js`
- Markdown 生成：`src/shared.js`
- 仪表板展示：`src/dashboard.js`

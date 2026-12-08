# 接口

## 扩展消息

| 类型 | 发送方 | 参数 | 行为 |
|---|---|---|---|
| `PTAR_GET_STATE` | Popup | `tabId` | 返回当前活动会话状态 |
| `PTAR_START` | Popup | `tabId` | 为标签页创建录制会话 |
| `PTAR_PAUSE` | Popup | `tabId` | 暂停当前会话 |
| `PTAR_RESUME` | Popup | `tabId` | 恢复当前会话 |
| `PTAR_STOP` | Popup | `tabId` | 完成并保存当前会话 |
| `PTAR_FLUSH` | Popup | 无 | 刷新内容脚本中待防抖的输入事件 |
| `PTAR_EVENT` | Content Script | `payload` | 向后端追加一个已清理的事件 |
| `PTAR_CONTENT_READY` | Content Script | 无 | 请求当前录制状态 |
| `PTAR_STATE` | Background | `payload` | 将活动会话状态广播到内容脚本 |
| `PTAR_RENAME_SESSION` | Dashboard | `sessionId`、`name` | 更新活动或已完成录制的自定义名称 |
| `PTAR_DELETE_SESSION` | Dashboard | `sessionId` | 删除活动或已完成录制 |
| `PTAR_CLEAR_ALL` | Dashboard | 无 | 清空本地活动会话和已完成会话 |

## 存储键

| 键 | 类型 | 说明 |
|---|---|---|
| `ptarActiveSession` | Session | 当前录制或暂停的会话 |
| `ptarSessions` | Session[] | 已完成会话，最多 50 个 |
| `ptarSettings` | Object | 保留键，当前版本未使用 |
| `ptarLocale` | String | 界面语言，`en` 或 `zh-CN` |

录制会话的 `name` 字段保存用户自定义名称。界面与 Markdown 优先显示 `name`，未设置时回退到页面 `title`。

## 事件类型

| 类型 | 来源 | 主要数据 |
|---|---|---|
| `click` | Content Script | 标签、文本、选择器 |
| `hover` | Content Script | 悬停目标、Tooltip 文本、来源 |
| `input` | Content Script | 字段身份、值或遮蔽值 |
| `keydown` | Content Script | 按键、修饰键、目标 |
| `change` | Content Script | 控件身份、值或状态 |
| `submit` | Content Script | 表单选择器 |
| `scroll` | Content Script | 目标、横纵偏移 |
| `navigation` | Background / Page Hook | URL、导航方式 |
| `page-message` | Content Script | 可见文本、选择器、关联状态 |
| `console` | Page Hook | 级别、消息、堆栈 |
| `exception` | Page Hook | 名称、消息、堆栈 |
| `network` | Background | 方法、URL、状态、耗时、错误 |
| `system` | Content Script | 扩展系统提示 |

## 页面消息选择器

扩展观察以下元素及其文本变化：

- `[role="alert"]`
- `[role="status"]`
- `[aria-live]`
- `.toast`、`.notification`、`.alert`、`.error`、`.success`
- 类名包含 `toast`、`message`、`notice`、`error`
- `data-toast`、`data-message`、`data-notice`、`data-error`

## 权限

- `activeTab`、`tabs`：识别当前标签页。
- `storage`：本地保存会话。
- `scripting`：注入内容脚本和主世界钩子。
- `webRequest`：采集失败请求元数据。
- `clipboardWrite`：复制 Markdown。

扩展不保存请求体、响应体、认证头或 Cookie。

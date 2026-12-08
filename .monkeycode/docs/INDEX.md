# showmeHow 文档

本文档介绍 showmeHow 的架构、扩展接口、数据概念和开发流程。项目是一个无第三方依赖的 Chrome Manifest V3 扩展，将浏览器操作与运行错误记录为本地 Markdown 报告。

## 核心文档

- [架构](./ARCHITECTURE.md)：组件、数据流和存储设计。
- [接口](./INTERFACES.md)：扩展消息、事件类型和存储键。
- [开发者指南](./DEVELOPER_GUIDE.md)：构建、测试和加载扩展。

## 核心概念

- [Recording](./专有概念/Recording.md)：一次录制会话的生命周期。
- [Event](./专有概念/Event.md)：录制中的原子事件及分类。

## 模块

- [扩展运行时](./模块/扩展运行时.md)：后台、内容脚本和主世界钩子。
- [共享与导出](./模块/共享与导出.md)：脱敏、选择器和 Markdown 生成。

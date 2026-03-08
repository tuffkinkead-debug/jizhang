# FAMFINANCE 系统架构设计 (V8 重构版)

## 📌 技术栈
- **核心框架**: Vanilla JavaScript (ES6+ 模块化模拟或 IIFE 闭包注入)
- **UI 风格**: Vercel Design Guidelines 规范要求下的 CSS
- **存储机制**: LocalStorage 浏览器本地化数据落盘

## 📁 目标目录树 (Directory Tree)
将单体脚本拆分，使其严格遵循不超过 600 行长度的熔断限制。

```text
js/
├── store/                 # Redux 风格核心存储区 (< 500行/文件)
│   ├── index.js           # 统一抛出 window.store，管理 Subscribe
│   ├── state.js           # state 初始模板及 LocalStorage 持久化加载
│   ├── enums.js           # 字典与元数据增删改 (Members, Accounts, Types)
│   ├── transactions.js    # 账单记录 CRUD
│   └── selectors.js       # 查询衍生数据计算 (统计、总资产、预算查算)
├── controllers/           # 页面级视图控制器 (< 500行/文件)
│   ├── main.js            # App Boot (初始化)、页面路由导航、公共事件委托
│   ├── dashboard.js       # 仪表盘及图表逻辑
│   ├── transactions.js    # 账单明显渲染与表格查询
│   ├── calendar.js        # 互动日历呈现
│   ├── assets.js          # 负债与资产网格
│   ├── budget.js          # V7+ 预算向导业务
│   ├── settings.js        # 复杂的配置页与批量管理
│   └── renqing.js         # 人情账本
└── utils/
    ├── formatters.js      # 金额、日期、Badge计算
    └── dom.js             # 公共 DOM 生成辅助
```

## 📜 API 契约协议
1. **单一事实来源**：UI 控制器内 **禁止** 维护自有业务状态变量，所有视图数据应均通过调用 `window.store.getXXX()` 获取。
2. **单向数据流**：视图层的变更只能通过触发 `window.store.method()` 进行，而后 `store` 将触发全局 `subscribe` 更新视图层。

## 🎯 施工微拆解任务清单 (Phases)
拆解原则：所有重构脚本修改不得高于 500 行，分阶段循序渐进。

- **[Phase 1] 抽取 Utility (Utils)**：将共享的格式化代码提取。
- **[Phase 2] 重构 Store (基础与枚举)**：完成 `state.js` 和 `enums.js`，保证兼容读写旧字典。
- **[Phase 3] 重构 Store (记录与计算)**：完成 `transactions.js` 及其余衍生查算统计算法 `selectors.js`。
- **[Phase 4] 重构 Controllers (第一梯队)**：重写 `main.js`, `dashboard.js`, `transactions.js` 事件绑定边界。
- **[Phase 5] 重构 Controllers (第二梯队)**：重写 `calendar.js`, `assets.js`, `budget.js` 逻辑对接。
- **[Phase 6] 重构 Controllers (外围梯队)**：处理庞大的配置选项页 `settings.js` 与新版 `renqing.js`。
- **[Phase 7] 联调装配**：更改 HTML `<script>` 注入列表，联调测试。

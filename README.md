<p align="center">
  <img src="public/icon.png" width="64" alt="今天吃什么" />
</p>

<h1 align="center">今天吃什么 🍳</h1>

<p align="center">家庭美食管理工具 — 菜谱、菜价、冰箱、今日菜单，一个家庭的数据空间。</p>

## 功能

- 🍽️ **菜谱管理** — 按分类增删改菜品，支持图片、食材、做法
- 💰 **菜价记录** — 按食材记录市场价格，走势图追踪
- 🧊 **冰箱管理** — 双门/单门/冰柜可视化，分区存放物品
- 📋 **今日菜单** — 选菜加入菜单，确认提交，按日期管理
- 🏠 **家庭隔离** — 通过家庭码进入独立数据空间
- 🔐 **管理 PIN** — 编辑操作需要 PIN 保护

## 技术栈

- **框架**: Nuxt 3 + Vue 3
- **UI**: Vant 4
- **图表**: ECharts 6
- **数据库**: SQLite (node:sqlite)
- **运行时**: Node.js 22+

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev
# 访问 http://localhost:3000

# 构建
npm run build
```

初次启动会自动创建数据库，并插入默认家庭 `HOME2026` 和种子数据。

## 使用步骤

1. 打开首页 → 输入家庭码 `HOME2026` → 进入家庭
2. 在「我的」页面设置**管理 PIN**（默认 `2468`）
3. 在「菜谱」浏览菜品，购物车方式点菜
4. 在「菜价」查看/管理食材价格
5. 在「冰箱」可视化管理食材库存

## 页面路由

> Nuxt 使用文件约定路由：`pages/` 下的文件路径直接映射为 URL，`[xx]` 是动态参数，没有 `router/index.ts`。

| pages/ 下的文件 | URL | 功能 |
|---|---|---|
| `index.vue` | `/` | 首页（仪表盘、随机推荐、快捷入口） |
| `join.vue` | `/join` | 加入/创建家庭 |
| `admin/index.vue` | `/admin` | 我的（统计、管理入口、PIN 设置、退出） |
| `dishes/index.vue` | `/dishes` | 菜品浏览（点菜、购物车、提交菜单） |
| `dishes/manage.vue` | `/dishes/manage` | 菜品编辑（左侧分类、右侧增删改） |
| `prices/index.vue` | `/prices` | 菜价浏览（分类筛选、跳转详情/编辑） |
| `prices/manage.vue` | `/prices/manage` | 菜价编辑（按食材记录价格、走势图） |
| `prices/ingredients/[name].vue` | `/prices/ingredients/番茄` | 单个食材详情（动态路由） |
| `daily-menus/index.vue` | `/daily-menus` | 今日菜单入口 |
| `daily-menus/manage.vue` | `/daily-menus/manage` | 今日菜单编辑（增减数量、切换日期） |
| `fridge/index.vue` | `/fridge` | 冰箱管理（双门/单门/冰柜可视化） |

## API 端点

> 同样使用文件约定：`[id].get.ts` = `GET /api/xxx/:id`，`.post/.put/.delete` 对应 HTTP 方法。

| server/api/ 下的文件 | 方法 | 端点 | 说明 |
|---|---|---|---|
| `summary.get.ts` | GET | `/api/summary` | 首页统计数据 |
| `family/[code].get.ts` | GET | `/api/family/:code` | 查询家庭 |
| `family/index.post.ts` | POST | `/api/family` | 创建家庭 |
| `categories/index.get.ts` | GET | `/api/categories` | 分类列表 |
| `categories/index.post.ts` | POST | `/api/categories` | 新增分类（需 PIN） |
| `categories/[id].put.ts` | PUT | `/api/categories/:id` | 编辑分类（需 PIN） |
| `categories/[id].delete.ts` | DELETE | `/api/categories/:id` | 删除分类（需 PIN） |
| `dishes/index.get.ts` | GET | `/api/dishes` | 菜品列表 |
| `dishes/index.post.ts` | POST | `/api/dishes` | 新增菜品（需 PIN） |
| `dishes/[id].put.ts` | PUT | `/api/dishes/:id` | 编辑菜品（需 PIN） |
| `dishes/[id].delete.ts` | DELETE | `/api/dishes/:id` | 删除菜品（需 PIN） |
| `prices/index.get.ts` | GET | `/api/prices` | 菜价列表 |
| `prices/index.post.ts` | POST | `/api/prices` | 新增菜价（需 PIN） |
| `prices/[id].put.ts` | PUT | `/api/prices/:id` | 编辑菜价（需 PIN） |
| `prices/[id].delete.ts` | DELETE | `/api/prices/:id` | 删除菜价（需 PIN） |
| `daily-menus/index.get.ts` | GET | `/api/daily-menus` | 菜单列表 |
| `daily-menus/index.post.ts` | POST | `/api/daily-menus` | 增减菜品 |
| `daily-menus/[id].delete.ts` | DELETE | `/api/daily-menus/:id` | 移除菜品 |
| `daily-menus/confirm.post.ts` | POST | `/api/daily-menus/confirm` | 确认提交菜单 |
| `fridge/index.get.ts` | GET | `/api/fridge` | 冰箱列表 |
| `fridge/index.post.ts` | POST | `/api/fridge` | 创建冰箱（需 PIN） |
| `fridge/[id].put.ts` | PUT | `/api/fridge/:id` | 编辑冰箱（需 PIN） |
| `fridge/[id].delete.ts` | DELETE | `/api/fridge/:id` | 删除冰箱（需 PIN） |
| `fridge/zones/index.get.ts` | GET | `/api/fridge/zones` | 分区列表 |
| `fridge/zones/index.post.ts` | POST | `/api/fridge/zones` | 创建分区（需 PIN） |
| `fridge/zones/[id].put.ts` | PUT | `/api/fridge/zones/:id` | 编辑分区（需 PIN） |
| `fridge/zones/[id].delete.ts` | DELETE | `/api/fridge/zones/:id` | 删除分区（需 PIN） |
| `fridge/items/index.get.ts` | GET | `/api/fridge/items` | 物品列表 |
| `fridge/items/index.post.ts` | POST | `/api/fridge/items` | 物品入库（需 PIN） |
| `fridge/items/[id].put.ts` | PUT | `/api/fridge/items/:id` | 调整物品（需 PIN） |
| `fridge/items/[id].delete.ts` | DELETE | `/api/fridge/items/:id` | 移除物品（需 PIN） |

> 写操作（POST/PUT/DELETE）需要 `adminPin` 参数，默认 PIN 为 `2468`。

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `ADMIN_PIN` | `2468` | 管理员 PIN 码 |

## License

MIT

# 小兔鲜商城（xiaotuxian）

基于 **Vue 3 + Vite** 的 B2C 电商前端项目，覆盖「首页 → 分类 → 商品详情 → 购物车 → 结算 → 支付 → 支付回调 → 会员中心」完整交易链路。项目以清晰的分层架构、健壮的购物车状态模型与工程化实践为设计目标，适合作为中大型 Vue 3 项目的目录范式参考。

---

## 一、技术栈

| 分类 | 选型 | 说明 |
| --- | --- | --- |
| 框架 | Vue 3.5（Composition API + `<script setup>`） | 全部组件采用组合式 API 编写 |
| 构建工具 | Vite 8 | 极速冷启动与 HMR |
| 语言 | JavaScript（ESM） | `type: module`，配合 `jsconfig.json` 路径提示 |
| 路由 | Vue Router 5 | History 模式 + 嵌套路由 + 滚动行为定制 |
| 状态管理 | Pinia 4 | Setup Store 语法，与 Composition API 风格统一 |
| HTTP | Axios 1.x | 实例化封装 + 拦截器统一鉴权与错误处理，超时 15s 适配慢接口 |
| UI 组件库 | Element Plus 2.x | `unplugin-vue-components` 按需自动导入 |
| 工具库 | @vueuse/core、dayjs | 交叉观察器（图片懒加载）、倒计时格式化 |
| 样式 | SCSS（Dart Sass） | 全局变量自动注入，主题覆盖 EP；使用 `sass:color` 模块（无弃用函数） |
| 工程插件 | unplugin-auto-import、unplugin-vue-components、vite-plugin-vue-devtools | 自动导入 API 与组件，开发期调试增强 |
| 代码规范 | Prettier | `npm run format` 一键格式化 |

---

## 二、架构设计思路

### 2.1 分层原则：关注点分离（Separation of Concerns）

项目严格遵循「**视图层 / 数据访问层 / 状态层 / 基础能力层**」四层解耦：

```
┌─────────────────────────────────────────────┐
│  views       页面级业务编排（页面 + 页面私有组件） │
├─────────────────────────────────────────────┤
│  stores      全局共享状态（Pinia，含持久化策略）  │
│  apis        后端接口声明（按业务域拆文件）        │
├─────────────────────────────────────────────┤
│  components  跨页面复用组件（全局注册）           │
│  composables 可复用逻辑（无 UI 副作用）          │
│  directives  自定义指令（DOM 行为增强）          │
├─────────────────────────────────────────────┤
│  utils       基础设施（Axios 封装）              │
│  styles      设计令牌（变量/主题覆盖）            │
│  assets      静态资源                            │
└─────────────────────────────────────────────┘
```

**核心约束：组件内不直接调用 Axios。** 视图组件只消费 `stores` 或调用 `apis` 声明的语义化接口函数，接口地址、鉴权、错误处理全部下沉到 `utils/http.js`，保证：

- 接口变更只改一处（`apis/*`），视图零感知；
- Token 注入、401 跳登录、错误提示为全局默认行为；
- 组件可脱离网络层进行单元测试。

### 2.2 路由设计：布局与页面解耦

采用「**布局路由 + 子页面路由**」模式：

- `/`（`Layout`）承载首页、分类、详情、购物车、结算、支付、支付回调等页面；
- `/login` 为独立登录页（无公共头尾）；
- `/member`（`Member`）为会员中心布局，内部二级路由切换「个人信息 / 我的订单」。

滚动行为统一配置 `scrollBehavior` 返回顶部，避免路由切换后滚动位置残留。

### 2.3 状态管理设计：登录态与购物车

- **user store**：`userInfo`（含 token）持久化到 `localStorage`，初始化时同步读取，**刷新不丢失登录态**；
- **cart store**：本地/服务端双态购物车，核心策略如下（详见 4.2）——
  - **仅游客态写本地缓存**（`xtx-cart-v2`），登录后以服务端为唯一数据源，杜绝「合并 → 写回 → 再合并」造成的数量翻倍；
  - **合并只在登录成功那一刻执行一次**（Login 页调用），页面挂载只做列表刷新；
  - 缓存键版本化（`xtx-cart-v2`），旧键 `xtx-cart` 在初始化时主动作废，历史脏数据永不参与合并；
  - 失效商品（`isEffective: false`）强制取消勾选、不参与全选与金额统计。

### 2.4 全局能力：插件化注册

`main.js` 仅做装配，不写业务：

```js
app.use(componentPlugin) // 全局组件（XtxImageView / XtxSku）
app.use(createPinia())    // 状态管理
app.use(router)           // 路由
app.use(lazyPlugin)       // v-img-lazy 图片懒加载指令
```

自定义指令与全局组件均以插件形式收敛到各自入口文件，新增全局能力只需在插件内注册，符合「开闭原则」。

---

## 三、目录结构报告

```
xiaotuxian
├── public/                      # 静态资源（原样拷贝，不参与构建）
├── src/
│   ├── apis/                    # 接口层：按业务域拆分
│   │   ├── home.js              #   首页数据接口
│   │   ├── category.js          #   分类数据接口
│   │   ├── detail.js            #   商品详情 + 热销榜接口
│   │   ├── cart.js              #   购物车接口（加购/删除/最新列表）
│   │   ├── order.js             #   订单接口（结算/创建/地址增删/列表）
│   │   ├── pay.js               #   支付接口（订单信息查询）
│   │   ├── user.js              #   用户接口（登录）
│   │   └── layout.js            #   布局接口（头部全部分类）
│   ├── assets/                  # 静态资源（图片）
│   │   └── images/              #   logo/登录背景/二维码/占位图等
│   ├── components/              # 跨页面复用组件（全局注册）
│   │   ├── index.js             #   组件插件：统一 app.component 注册
│   │   ├── ImageView/           #   大图预览组件（XtxImageView，放大镜跟随）
│   │   └── XtxSku/              #   SKU 规格选择组件（XtxSku）
│   │       └── power-set.js     #   幂集算法：SKU 规格组合子集枚举
│   ├── composables/             # 无 UI 副作用的可复用逻辑
│   │   └── useCountDown.js      #   支付倒计时（dayjs 格式化，卸载自动清理）
│   ├── directives/
│   │   └── index.js             #   v-img-lazy：IntersectionObserver 图片懒加载
│   ├── router/
│   │   └── index.js             #   路由表（布局路由 + 会员中心二级路由）
│   ├── stores/                  # Pinia 状态仓库
│   │   ├── user.js              #   用户信息（登录态持久化）
│   │   ├── cartStore.js         #   购物车（双态 + 单次合并 + 失效防护）
│   │   └── category.js          #   头部分类导航数据
│   ├── styles/                  # 设计令牌与主题定制
│   │   ├── var.scss             #   SCSS 变量（主色 #27ba9b 等）
│   │   ├── common.scss          #   全局基础样式重置与工具类
│   │   └── element/index.scss   #   Element Plus 主题变量覆盖
│   ├── utils/
│   │   └── http.js              # Axios 实例（拦截器 + Bearer 鉴权 + 401 兜底）
│   ├── views/                   # 页面层：按路由组织，页面私有组件就近存放
│   │   ├── Layout/              # 公共布局（导航/头部/吸顶栏/页脚/购物车弹层）
│   │   ├── Home/                # 首页（轮播/分类侧栏/新品/人气/商品板块）
│   │   ├── Category/            # 一级分类页（composables 收敛数据逻辑）
│   │   ├── SubCategory/         #   二级分类页（筛选 + 无限加载）
│   │   ├── Detail/              #   商品详情（SKU 选择/数量/加购/失效拦截）
│   │   ├── CartList/            #   购物车列表（勾选/步进/失效商品禁用）
│   │   ├── Checkout/            #   结算页（地址切换弹层/三级联动/提交订单）
│   │   ├── Pay/                 #   支付页（倒计时 + 支付宝跳转）
│   │   ├── PayBack/             #   支付回调结果页（查看订单跳转）
│   │   ├── Login/               #   登录页（校验 + 登录后合并购物车）
│   │   └── Member/              #   会员中心（个人信息 / 我的订单）
│   ├── App.vue                  # 根组件（一级路由出口）
│   └── main.js                  # 应用装配入口
├── vite.config.js               # 构建配置（别名/自动导入/SCSS 全局注入）
├── jsconfig.json                # 编辑器路径别名提示
├── .prettierrc.json             # 代码格式规范
└── index.html                   # HTML 入口（标题「小兔鲜 - 生鲜电商」）
```

### 目录设计要点

1. **页面私有组件就近存放**：`views/Home/components/*`、`views/Detail/components/*`，只有跨页面复用的组件才提升到全局 `components/`，避免全局目录膨胀；
2. **接口按业务域而非页面拆分**：`apis/cart.js` 聚合购物车全部接口，供多个视图复用；
3. **复杂页面的逻辑用 composables 收敛**：`views/Category/composables/` 将轮播、分类数据的获取逻辑从组件中剥离，模板只做渲染。

---

## 四、核心业务链路解析

```mermaid
flowchart LR
    A[首页/分类] --> B[商品详情]
    B --> C{是否登录}
    C -- 未登录 --> D[本地购物车 xtx-cart-v2]
    C -- 已登录 --> E[服务端购物车]
    D -- 登录时单次合并 --> E
    E --> F[结算页 Checkout]
    F --> G[提交订单]
    G --> H[支付页 Pay]
    H -- 支付宝沙箱 --> I[支付回调 PayBack]
    I -->|查看订单| J[会员中心 我的订单]
```

### 4.1 鉴权链路（`utils/http.js`）

- **请求拦截**：从 Pinia 读取 token，按后端约定拼装 `Authorization: Bearer <token>`；
- **响应拦截**：直接解包 `res.data`；非 2xx 统一 `ElMessage` 提示后端 message；
- **401 兜底**：清除本地用户信息并跳转登录页，保证 token 失效时全站行为一致；
- **超时 15s**：后端订单类接口响应可达 5~10s，5s 超时会造成「待付款订单列表/支付金额」加载失败。

### 4.2 购物车双态模型（`stores/cartStore.js`）

| 状态 | 数据源 | 行为 |
| --- | --- | --- |
| 游客态 | `localStorage`（`xtx-cart-v2`） | 加购/删除/勾选均操作本地，深度监听自动持久化 |
| 登录态 | 服务端接口 | 增删改查走后端，操作后重拉最新列表（本地不再写缓存） |
| 状态切换 | — | **仅登录成功时**将本地数据逐条合并到服务端，随后清空本地 |

**失效商品防线**（`isEffective: false` 的商品四道拦截）：

1. **详情页拦截**：加购失效商品 → 自动从购物车移除并弹出警告，失效商品进不了购物车；
2. **列表页禁用**：勾选框禁用 + 「失效」标签 + 点击拦截提示；
3. **头部弹层标识**：浮层失效商品叠加标签，件数/金额只统计有效商品；
4. **store 强制取消勾选**：拉取列表时失效商品 `selected` 置 false，不参与全选与合计。

**历史脏数据隔离**：缓存键版本化为 `xtx-cart-v2`，store 初始化时主动 `removeItem('xtx-cart')`，旧版本数据（存在数量翻倍缺陷）永不参与合并。

### 4.3 订单与支付

- `Checkout` 提交订单 → `Pay` 获取订单信息并启动倒计时（`useCountDown`，dayjs 格式化），超时订单由后端关闭；
- 支付宝跳转链接的 `redirect` 参数使用 **`location.origin + '/paycallback'` 动态拼接**，规避开发期 `localhost` 与 `127.0.0.1` 解析不一致导致回调页空白的问题；
- `PayBack` 按 `payResult` 渲染成功/失败，「查看订单」直达 `/member/order`；
- `UserOrder` 订单列表（`views/Member/components/UserOrder.vue`）针对慢接口的三重优化：
  - **loading 可视化**：请求期间 `v-loading` 遮罩，空态仅在「非加载且无数据」时渲染，杜绝「暂无订单数据」的误报；
  - **竞态防护**：请求序号机制，快速切换 tab/翻页时丢弃过期响应，旧请求迟到不会覆盖新数据；
  - **状态映射**：`orderState` → 中文状态标签（待付款/待发货/…/已取消）。

---

## 五、工程化实践

### 5.1 Element Plus 按需自动导入

通过 `unplugin-auto-import` + `unplugin-vue-components` 的 `ElementPlusResolver` 实现组件与 API 的按需引入，模板中直接书写 `<el-button>`、脚本中直接调用 `ElMessage` 而无需显式 import，产物体积可控。

### 5.2 SCSS 全局注入

`vite.config.js` 通过 `css.preprocessorOptions.scss.additionalData` 向每个 SCSS 文件自动注入：

- `@/styles/element/index.scss`：Element Plus 主题变量覆盖（`@forward` 五色板定制）；
- `@/styles/var.scss`：项目设计令牌（主色 `#27ba9b`、价格色等）。

组件内可直接使用全局变量，无需重复引入。

### 5.3 现代 SASS 用法

样式使用 `@use "sass:color"` + `color.adjust()` 替代已弃用的全局 `lighten()` 函数，构建输出零 DEPRECATION 警告，兼容 Dart Sass 3.0。

### 5.4 图片懒加载指令

`v-img-lazy` 基于 `@vueuse/core` 的 `useIntersectionObserver` 实现：图片进入视口才赋值 `src`，加载后立即 `stop()` 停止监听，避免重复触发与内存泄漏。注意轮播图组件因位移特性不适用，需直接绑定 `src`。

### 5.5 SKU 幂集算法

`XtxSku` 组件内 `power-set.js` 使用二进制位运算枚举规格组合的所有子集，构建「路径字典」计算每个规格按钮的禁用状态，是规格选择组件的核心算法。

---

## 六、快速开始

### 环境要求

- Node.js `^22.18.0` 或 `>=24.12.0`
- 包管理器：npm

### 安装依赖

```sh
npm install
```

### 启动开发服务器

```sh
npm run dev
```

> 推荐使用 `localhost` 访问（而非 `127.0.0.1`），支付回调地址基于当前 origin 动态生成；支付宝沙箱支付需在沙箱控制台为买家账号准备余额。

### 生产构建

```sh
npm run build
```

### 本地预览构建产物

```sh
npm run preview
```

### 代码格式化

```sh
npm run format
```

---

## 七、已知限制与后续演进

**已知限制**（测试后端环境所致）：

- 订单列表接口响应约 5s，页面已做 loading 反馈但无法根治慢的问题；
- 后端未提供「删除订单」接口，历史订单仅支持取消待付款单；
- 主 chunk 超 500KB 提示，源于页面组件全量静态导入。

**演进方向**：

1. **TypeScript 迁移**：接口层与 store 具备明确的领域模型（商品/SKU/订单），迁移 TS 收益最大，建议从 `apis/` 与 `stores/` 开始；
2. **路由懒加载**：页面组件改为 `() => import(...)` 按需分包，削减首屏 chunk 体积；
3. **请求层健壮性**：补充请求取消（AbortController）、防抖去重与统一错误码映射；
4. **状态持久化收敛**：`localStorage` 读写可引入持久化中间件统一管理；
5. **测试体系**：为 `power-set.js`、购物车双态合并策略等纯逻辑补充单元测试（Vitest）。

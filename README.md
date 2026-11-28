# 小兔鲜商城（xiaotuxian）

基于 **Vue 3 + Vite** 的 B2C 电商前端项目，覆盖「首页 → 分类 → 商品详情 → 购物车 → 结算 → 支付 → 支付回调 → 会员中心」完整交易链路。项目以清晰的分层架构与工程化实践为设计目标，适合作为中大型 Vue 3 项目的目录范式参考。

---

## 一、技术栈

| 分类 | 选型 | 说明 |
| --- | --- | --- |
| 框架 | Vue 3.5（Composition API + `<script setup>`） | 全部组件采用组合式 API 编写 |
| 构建工具 | Vite 8 | 极速冷启动与 HMR |
| 语言 | JavaScript（ESM） | `type: module`，配合 `jsconfig.json` 路径提示 |
| 路由 | Vue Router 5 | History 模式 + 嵌套路由 + 滚动行为定制 |
| 状态管理 | Pinia 4 | Setup Store 语法，与 Composition API 风格统一 |
| HTTP | Axios 1.x | 实例化封装 + 拦截器统一鉴权与错误处理 |
| UI 组件库 | Element Plus 2.x | `unplugin-vue-components` 按需自动导入 |
| 工具库 | @vueuse/core、dayjs | 交叉观察器（图片懒加载）、倒计时格式化 |
| 样式 | SCSS | 全局变量/混入自动注入，主题定制覆盖 EP |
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
│  styles      设计令牌（变量/混入/主题覆盖）        │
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
- **cart store**：购物车列表深度监听自动持久化；登录后执行「**本地购物车合并到服务端**」策略 —— 逐条提交本地数据 → 清空本地 → 拉取服务端最新列表，实现游客态与登录态的无缝衔接；
- 失效商品（`isEffective: false`）在合并拉取时强制取消勾选，避免结算金额异常。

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
│   │   ├── detail.js            #   商品详情接口
│   │   ├── cart.js              #   购物车接口（增删改查/合并）
│   │   ├── order.js             #   订单接口（结算/提交/收货地址）
│   │   ├── pay.js               #   支付接口（订单信息查询）
│   │   ├── user.js              #   用户接口（登录）
│   │   └── layout.js            #   布局接口（全部分类等）
│   ├── assets/                  # 静态资源：图片 / logo / 全局样式
│   │   ├── images/
│   │   ├── base.css
│   │   └── main.css
│   ├── components/              # 跨页面复用组件（全局注册）
│   │   ├── index.js             #   组件插件：统一 app.component 注册
│   │   ├── ImageView/           #   大图预览组件（XtxImageView）
│   │   └── XtxSku/              #   SKU 规格选择组件（XtxSku）
│   │       └── power-set.js     #   笛卡尔积算法：SKU 规格幂集生成
│   ├── composables/             # 无 UI 副作用的可复用逻辑
│   │   └── useCountDown.js      #   支付倒计时逻辑（dayjs 格式化）
│   ├── directives/              # 自定义指令
│   │   └── index.js             #   v-img-lazy：基于 IntersectionObserver 的图片懒加载
│   ├── router/
│   │   └── index.js             # 路由表（布局路由 + 二级路由）
│   ├── stores/                  # Pinia 状态仓库
│   │   ├── user.js              #   用户信息（登录态持久化）
│   │   ├── cartStore.js         #   购物车（本地/服务端双态 + 合并策略）
│   │   └── category.js          #   分类数据
│   ├── styles/                  # 设计令牌与主题定制
│   │   ├── var.scss             #   SCSS 变量（主色 #27ba9b 等）
│   │   ├── common.scss          #   全局基础样式重置
│   │   └── element/index.scss   #   Element Plus 主题变量覆盖
│   ├── utils/
│   │   └── http.js              # Axios 实例封装 + 请求/响应拦截器
│   ├── views/                   # 页面层：按路由组织，页面私有组件就近存放
│   │   ├── Layout/              # 公共布局（导航/头部/页脚/吸顶栏/购物车弹层）
│   │   ├── Home/                # 首页（轮播/分类/热销/新品/商品面板）
│   │   ├── Category/            # 一级分类页（含 useBanner / useCategory 逻辑组合）
│   │   ├── SubCategory/         # 二级分类页
│   │   ├── Detail/              # 商品详情（含 DetailHot 推荐组件）
│   │   ├── CartList/            # 购物车列表
│   │   ├── Checkout/            # 结算页（收货地址 + 商品清单 + 提交订单）
│   │   ├── Pay/                 # 支付页（订单信息 + 倒计时 + 支付宝跳转）
│   │   ├── PayBack/             # 支付回调结果页
│   │   ├── Login/               # 登录页
│   │   └── Member/              # 会员中心（个人信息 / 我的订单）
│   ├── App.vue                  # 根组件
│   └── main.js                  # 应用装配入口
├── vite.config.js               # 构建配置（别名/自动导入/SCSS 注入）
├── jsconfig.json                # 编辑器路径别名与类型提示
├── .prettierrc.json             # 代码格式规范
└── index.html                   # HTML 入口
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
    C -- 未登录 --> D[本地购物车 localStorage]
    C -- 已登录 --> E[服务端购物车]
    D -- 登录后合并 --> E
    E --> F[结算页 Checkout]
    F --> G[提交订单]
    G --> H[支付页 Pay]
    H -- 支付宝跳转 --> I[支付回调 PayBack]
    I --> J[会员中心我的订单]
```

### 4.1 鉴权链路（`utils/http.js`）

- **请求拦截**：从 Pinia 读取 token，按后端约定拼装 `Authorization: Bearer <token>`；
- **响应拦截**：直接解包 `res.data`；非 2xx 统一 `ElMessage` 提示后端 message；
- **401 兜底**：清除本地用户信息并跳转登录页，保证 token 失效时全站行为一致。

### 4.2 购物车双态与合并策略（`stores/cartStore.js`）

| 状态 | 数据源 | 行为 |
| --- | --- | --- |
| 游客态 | `localStorage`（`xtx-cart`） | 加购/删除/勾选均操作本地，深度监听自动持久化 |
| 登录态 | 服务端接口 | 增删改查走后端，操作后重拉最新列表 |
| 状态切换 | — | 登录成功后逐条将本地数据合并到服务端，再清空本地 |

### 4.3 支付与回调

- `Pay` 页获取订单信息并启动倒计时（`useCountDown`，`dayjs` 格式化），超时订单由后端取消；
- 支付宝跳转链接的 `redirect` 参数使用 **`location.origin + /paycallback` 动态拼接**，规避开发期 `localhost` 与 `127.0.0.1` 解析不一致导致回调页空白的问题；
- `PayBack` 页按 `payResult` 渲染成功/失败状态。

---

## 五、工程化实践

### 5.1 Element Plus 按需自动导入

通过 `unplugin-auto-import` + `unplugin-vue-components` 的 `ElementPlusResolver` 实现组件与 API 的按需引入，模板中直接书写 `<el-button>`、脚本中直接调用 `ElMessage` 而无需显式 import，产物体积可控。

### 5.2 SCSS 全局注入

`vite.config.js` 通过 `css.preprocessorOptions.scss.additionalData` 向每个 SCSS 文件自动注入：

- `@/styles/element/index.scss`：Element Plus 主题变量覆盖（主色定制）；
- `@/styles/var.scss`：项目设计令牌（主色 `#27ba9b`、字号、间距等）。

组件内可直接使用全局变量，无需重复引入。

### 5.3 图片懒加载指令

`v-img-lazy` 基于 `@vueuse/core` 的 `useIntersectionObserver` 实现：图片进入视口才赋值 `src`，加载后立即 `stop()` 停止监听，避免重复触发与内存泄漏。

### 5.4 SKU 幂集算法

`XtxSku` 组件内 `power-set.js` 使用笛卡尔积生成 SKU 规格组合的幂集，用于计算每个规格按钮的禁用状态，是规格选择组件的核心算法。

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

> 默认通过 Vite 启动，浏览器访问终端输出的本地地址（推荐使用 `localhost` 访问，支付回调地址基于当前 origin 动态生成）。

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

## 七、后续演进方向（技术债与优化思路）

1. **TypeScript 迁移**：接口层与 store 具备明确的领域模型（商品/SKU/订单），迁移 TS 收益最大，建议从 `apis/` 与 `stores/` 开始；
2. **路由懒加载**：当前全量静态导入页面组件，首屏可改为 `() => import(...)` 按需分包；
3. **请求层健壮性**：补充请求取消、防抖去重与统一错误码映射；
4. **状态持久化收敛**：`localStorage` 读写散落在 store 内部，可引入持久化中间件统一管理；
5. **测试体系**：为 `power-set.js`、购物车合并策略等纯逻辑补充单元测试（Vitest）。

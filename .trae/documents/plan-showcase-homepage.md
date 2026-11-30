# 规划：项目作品展示首页（站点根 /）+ 后台系统介绍页

## 一、需求与决策

**需求**：重新规划一个项目首页，用来展示**静态 HTML 作品**；使用后台接口的**系统不上首页直链**，改为为每个系统创建**介绍 HTML 页面**（含页面截图 + 说明，形式美观）。

**已确认决策**（用户选择）：
1. 新首页做成**站点根 `/`**（替换现有登录注册页的位置）；登录注册页移到子路径 `/auth.html`
2. 截图用**浏览器自动化真实截图**
3. Supabase 云端两页（news-supabase / chat-supabase）**算后台系统 → 做介绍页**

## 二、现状分析（已探查）

**服务方式**（backend/app.js）：`express.static(frontend)` 托管 `/`；`express.static(项目根)` 托管 `/works`。

**页面清单与归类**：
- **纯静态作品（上首页直链展示）**：
  - 根目录 44 个课堂练习页（2-1.html ~ 18-8.html、yuan_index.html、page2.html，经 /works/ 访问）
  - `frontend/resume-zhaowantong.html`（HTML 版个人简历）
  - `gugong/index.html`（故宫文旅宣传站，内容静态，内置登录守卫）
  - 根目录 `index.html`（现有「高级网页设计课堂实践」列表页，可经 /works/index.html 访问）
- **使用后台接口的系统（→ 介绍页，共 15 个）**：
  | key | 系统 | 文件 |
  |---|---|---|
  | auth | 登录/注册系统 | index.html(现) + login/register.html |
  | db | 数据库看板 | db.html |
  | profile | 个人中心 | profile.html |
  | chat | AI 聊天 | chat.html |
  | kb | 知识库问答 | kb.html |
  | service | 智能客服 | service.html |
  | review | 评论分析 | review.html |
  | vision | 识图分析 | vision.html |
  | voice | 语音识别 | voice.html |
  | news | 新闻列表 | news.html |
  | gallery | 景点图文 | gallery.html |
  | database | 数据库连接测试 | database.html |
  | admin | 管理员后台 | admin.html + admin-login.html |
  | news-supabase | Supabase 新闻列表（云端） | news-supabase.html |
  | chat-supabase | Supabase AI 聊天（云端） | chat-supabase.html |

**重定向引用点**（改造时需全部从 `/` 改为 `/auth.html`）：
- `frontend/js/zhao_auth_guard.js`（9 个功能页公共守卫）
- `frontend/profile.html`、`frontend/db.html`（内联守卫）
- `gugong/index.html`（页面守卫 + `#zwt_loginEntry` 链接 + 退出登录跳转）
- admin 页、login.html / register.html 的成功跳转（逐个核对）

## 三、改动方案

### 1. 入口改造：登录页搬家
- `frontend/index.html` **重命名** → `frontend/auth.html`（内容不动，保留粒子背景登录注册页）
- 全局把未登录重定向目标 `/` → `/auth.html`（涉及上面列出的守卫文件，逐个 grep `replace('/')` / `location='/'` 核改）
- `gugong/index.html` 中 `#zwt_loginEntry` 的 href `/` → `/auth.html`

### 2. 新首页 `frontend/index.html`（作品展示首页，公开无需登录）
- 金蓝配色 + **canvas 粒子网络背景动画**（复用既有风格：粒子漂移+连线+鼠标吸引）
- 区块 A「精选作品」：大卡片 + 真实截图——故宫文旅宣传站、HTML 版个人简历、2~3 个代表性课堂练习（如 10-1-animation、15-x 轮播）
- 区块 B「课堂实践全列表」：44 个静态页按章节分组为小芯片（/works/ 绝对路径），并附「完整列表页」入口（/works/index.html）
- 区块 C「后台系统介绍」：15 张系统卡片（截图缩略图 + 名称 + 一句话简介），点击跳转 `intro.html?sys=<key>`；卡片上注明「使用后台接口 · 点看介绍」
- 命名 `zhao_` 前缀；文件头注释块；数据/错误 console.log

### 3. 介绍页模板 `frontend/intro.html`（单文件 + URL 参数驱动）
- `?sys=<key>` 从内置数据字典（15 条）渲染：系统名称、**大截图**、系统简介、核心功能点（3-5 条）、技术栈标签、涉及接口（路径+方法简表）、「登录后体验」按钮（跳真实页面，需登录）
- 截图缺失时优雅降级（styled 占位块 + 图片 onerror 隐藏）
- 每个系统有独立可分享 URL（intro.html?sys=chat 等）

### 4. 真实截图采集（浏览器自动化）
- 截至尺寸 1280×800，存 `frontend/images/showcase/zhao_shot_<key>.png`
- 流程：登录一次（token 入 localStorage）→ 逐页导航截图（受保护页需先注入 token）；公开页直接截
- 浏览器桥接偶发超时 → 小步执行（一次一页），失败重试
- 截图对象：15 个系统页 + 精选静态页（gugong、resume、10-1-animation 等 3-5 张）

### 5. 记录
- `zwt_prompt.md` 追加本次指令
- 无接口/建表变更 → zwt_interface.md、zwt_database.md 不追加

## 四、假设与说明
- 新首页公开访问（展示静态作品不需要登录）；点「体验」后台系统时由各页守卫跳 `/auth.html`，登录后回跳逻辑保持现有行为（登录成功 → 故宫站）
- 根目录 44 个练习页文件名不改，全部经 `/works/` 引用
- 旧 `login.html` / `register.html` 保留（仅把其中指向 index.html 的跳转改为 auth.html，避免指向新首页）

## 五、验证步骤
1. `/` → 新展示首页渲染（canvas、三个区块、15 张系统卡）
2. `/auth.html` → 登录注册页正常；验证码登录 → 跳故宫站
3. 未登录访问 `/chat.html` → 被弹回 `/auth.html`（不再是 `/`）
4. `/intro.html?sys=chat` → 截图 + 说明渲染；15 个 key 全部可渲染
5. 故宫站导航「登录」入口 → `/auth.html`；退出登录 → `/auth.html`
6. 截图文件齐全（frontend/images/showcase/ 共 ≥18 张）

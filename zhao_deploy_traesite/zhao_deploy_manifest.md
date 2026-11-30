# Trae Site 部署清单（zhao_deploy_traesite）

生成时间：2026-11-26 ｜ 生成规则：仅包含**零后台接口依赖**的纯静态页面

## 一、包含的静态页面（11 组，共 60 个 HTML）

| 内容 | 包内路径 | 说明 |
|---|---|---|
| 作品集首页 | `index.html` | canvas 粒子背景 + 精选作品 / 课堂实践列表 / 后台系统介绍卡 |
| 后台系统介绍页 | `intro.html` | `?sys=key` 数据驱动：截图 + 简介 + 功能 + 接口说明（纯静态字典） |
| HTML 版个人简历 | `resume-zhaowantong.html` | 自足单文件（内联样式/脚本） |
| 课堂实践页 | `works/`（46 个 HTML） | 第 2–18 章全部练习 + 课堂列表页，含本地 `works/img/`、`works/cdn/`（echarts/three/mermaid/fontawesome/lucide 等）、`works/font/`、`works/css.css` |
| 截图资源 | `images/showcase/`（22 张 PNG） | 首页与介绍页引用 |

> 注：works 内 17-2 / 17-3 / 17-3-detail / 17-4 四页会请求**公共第三方测试 API**（jsonplaceholder.typicode.com / dummyjson.com），不属于本项目后台，联网环境下可正常演示。

## 二、排除的后台依赖模块（严禁上传，共 20 项）

| 模块 | 原因 |
|---|---|
| `frontend/auth.html`、`login.html`、`register.html` | 调用 `/api/zhao/auth/*`（验证码/注册/登录） |
| `frontend/admin-login.html`、`admin.html` | 调用 `/api/zhao/admin/*` 管理接口 |
| `frontend/db.html`、`database.html` | 调用 `/api/zhao/db/*` 数据库接口 |
| `frontend/profile.html` | 调用 `/api/zhao/auth/me` |
| `frontend/chat.html`、`service.html`、`kb.html` | 调用大模型/知识库后端接口 |
| `frontend/review.html`、`vision.html`、`voice.html` | 调用分析类后端接口 |
| `frontend/news.html`、`gallery.html` | 调用 `/api/zhao/news`、`/api/zhao/spots` |
| `frontend/news-supabase.html`、`chat-supabase.html` | 依赖 Supabase 云端 Data API / Edge Function |
| `gugong/index.html` | 内置登录守卫，依赖后端校验登录态 |
| `frontend/js/zhao_auth_guard.js` | 登录守卫脚本（仅被上述排除页引用） |
| `backend/`（整个目录） | Node.js + Express 服务端，含 .env 数据库凭据 |
| `supabase/`、`cdn/supabase.js`、`kb_docs/` 等运行数据 | 云端函数源码与业务数据，不属于静态站 |

## 三、模糊模块说明（已按保守规则处理）

1. **`frontend/index.html` 与 `intro.html`**：文本中出现「Supabase」字样仅为卡片标题介绍，**无任何网络请求**，已确认纯静态并包含。
2. **17-x 系列**：fetch 目标为第三方公共 API，非本项目后台，已包含（断网时这 4 页数据区为空，页面框架正常）。
3. **17-4 接口测试工具**：由用户输入任意 URL 发起请求，页面本身静态，已包含。

## 四、部署副本与源站的差异（链接处理）

- 所有页面引用已从绝对路径改为**相对路径**（`works/…`、`images/…`、`intro.html?sys=…`）。
- 指向被排除页面的入口已中性化：首页「登录 / 注册」「故宫文旅宣传站」按钮与 intro 各「登录后体验」按钮指向 `#`，并在文案标注「需本地后端」。线上展示静态内容不受影响；完整交互体验请在本地运行 `backend`（端口 524）。

## 五、终检结论

- 包内 HTML 零 `/api/zhao`、零 `localhost:524` 调用（脚本扫描通过）
- 副本页面零绝对路径残留（脚本扫描通过）
- 包内无 server 代码、无 node_modules、无 .env 等敏感文件
- 包体：约 14.1 MB，共 60 个 HTML + 22 张截图 + 静态库资源

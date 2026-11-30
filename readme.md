# 故宫文旅宣传网站

- 学号：24001010524
- 姓名：赵婉彤
- 项目类别：自选
- 课程：高级网页设计（vibe coding 全栈项目）

## 技术栈

- 前端：原生 HTML / CSS / JavaScript（无第三方库、无 CDN），位于 `frontend/`
- 后端：Node.js + Express（RESTful + MVC），位于 `backend/`，接口统一 `/api/` 前缀，端口 **524**，支持所有跨域，并托管 `frontend/` 静态目录
- 数据库：MySQL（凭据配置在 `backend/.env`，已加入 `.gitignore`）

## 快速开始

1. 配置数据库：编辑 `backend/.env`（DB_USER / DB_PASSWORD / DB_HOST / DB_NAME）
2. 安装依赖：在 `backend/` 目录执行 `cnpm i`（或 `npm i`）
3. 启动后端：双击根目录 `启动后台.bat`，或在 `backend/` 执行 `node app.js`
4. 访问项目：浏览器打开 http://localhost:524

## 页面导航

| 页面 | 说明 |
| --- | --- |
| frontend/index.html | 项目首页（canvas 背景动画 + 页面导航） |
| frontend/database.html | 数据库连接测试（成功/错误均有提示） |

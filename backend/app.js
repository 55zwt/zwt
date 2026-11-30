/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-09 | 大模型：GLM-5.3-Flash
 * 功能：后端入口 —— Express 应用，托管前端静态资源并挂载 /api/ 路由
 */
require('dotenv').config();

const zhao_express = require('express');
const zhao_cors = require('cors');
const zhao_path = require('path');

const zhao_app = zhao_express();

// 支持所有跨域访问
zhao_app.use(zhao_cors({ origin: '*' }));

// 解析 JSON 请求体
zhao_app.use(zhao_express.json());

// 以 express.static 托管 frontend/ 目录
zhao_app.use(zhao_express.static(zhao_path.join(__dirname, '..', 'frontend')));

// 挂载往期课程作品（项目根目录的旧练习页面），访问前缀 /works
zhao_app.use('/works', zhao_express.static(zhao_path.join(__dirname, '..')));

// 挂载 API 路由（统一 /api/ 前缀）
const zhao_apiRouter = require('./routes/zhao_index');
zhao_app.use('/api', zhao_apiRouter);

// 统一 404（JSON 格式）
zhao_app.use(function (zhao_req, zhao_res) {
    zhao_res.status(404).json({ code: 404, msg: '接口不存在：' + zhao_req.originalUrl, data: null });
});

// 统一错误处理
zhao_app.use(function (zhao_err, zhao_req, zhao_res, zhao_next) {
    console.error('[zhao_服务器错误]', zhao_err.message);
    zhao_res.status(500).json({ code: 500, msg: '服务器内部错误：' + zhao_err.message, data: null });
});

// 端口固定为 524
const zhao_port = 524;
zhao_app.listen(zhao_port, function () {
    console.log('[zhao_启动成功] 故宫文旅宣传网站后端已启动：http://localhost:' + zhao_port);
});

/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-09 | 大模型：GLM-5.3-Flash
 * 功能：API 路由汇总（RESTful，统一 /api/ 前缀）
 */
const zhao_express = require('express');
const zhao_router = zhao_express.Router();

// 数据库连接测试
const zhao_dbController = require('../controllers/zhao_db_controller');
zhao_router.post('/zhao/db-test', zhao_dbController.zhao_testConnection);

module.exports = zhao_router;

/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-09 | 大模型：GLM-5.3-Flash
 * 功能：API 路由汇总（RESTful，统一 /api/ 前缀）
 */
const zhao_express = require('express');
const zhao_router = zhao_express.Router();

// 数据库连接测试
const zhao_dbController = require('../controllers/zhao_db_controller');
zhao_router.post('/zhao/db-test', zhao_dbController.zhao_testConnection);

// 科技新闻列表
const zhao_newsController = require('../controllers/zhao_news_controller');
zhao_router.get('/zhao/news', zhao_newsController.zhao_list);

// 景点图文列表
const zhao_spotsController = require('../controllers/zhao_spots_controller');
zhao_router.get('/zhao/spots', zhao_spotsController.zhao_list);

// 知识库（RAG）：文件上传/列表/删除 + 基于知识库的客服问答
const zhao_kbController = require('../controllers/zhao_kb_controller');
zhao_router.post('/zhao/kb/upload', zhao_kbController.zhao_uploadFile);
zhao_router.get('/zhao/kb/files', zhao_kbController.zhao_listFiles);
zhao_router.delete('/zhao/kb/files/:zhao_id', zhao_kbController.zhao_deleteFile);
zhao_router.post('/zhao/kb/chat', zhao_kbController.zhao_chat);

// 商业评论分析：模板下载 / Excel 上传 LLM 评价 / 批次列表 / 批次详情
const zhao_reviewController = require('../controllers/zhao_review_controller');
zhao_router.get('/zhao/review/template', zhao_reviewController.zhao_template);
zhao_router.post('/zhao/review/upload', zhao_reviewController.zhao_uploadReviews);
zhao_router.get('/zhao/review/batches', zhao_reviewController.zhao_listBatches);
zhao_router.get('/zhao/review/batches/:zhao_id', zhao_reviewController.zhao_batchDetail);

// 识图功能（自选题目）：图片上传 LLM 识图 / 记录列表 / 删除记录
const zhao_visionController = require('../controllers/zhao_vision_controller');
zhao_router.post('/zhao/vision/upload', zhao_visionController.zhao_uploadImage);
zhao_router.get('/zhao/vision/records', zhao_visionController.zhao_listRecords);
zhao_router.delete('/zhao/vision/records/:zhao_id', zhao_visionController.zhao_deleteRecord);

// 语音识别功能（自选题目）：音频上传 LLM 识别 / 记录列表 / 删除记录
const zhao_voiceController = require('../controllers/zhao_voice_controller');
zhao_router.post('/zhao/voice/upload', zhao_voiceController.zhao_uploadVoice);
zhao_router.get('/zhao/voice/records', zhao_voiceController.zhao_listRecords);
zhao_router.delete('/zhao/voice/records/:zhao_id', zhao_voiceController.zhao_deleteRecord);

// 用户鉴权：图形验证码 / 注册 / 登录 / 当前用户 / 退出登录
const zhao_authController = require('../controllers/zhao_auth_controller');
const zhao_authMiddleware = require('../middleware/zhao_auth');
zhao_router.get('/zhao/auth/captcha', zhao_authController.zhao_captcha);
zhao_router.post('/zhao/auth/register', zhao_authController.zhao_register);
zhao_router.post('/zhao/auth/login', zhao_authController.zhao_login);
zhao_router.get('/zhao/auth/me', zhao_authMiddleware, zhao_authController.zhao_me);
zhao_router.post('/zhao/auth/logout', zhao_authController.zhao_logout);

// 数据库看板（受 JWT 保护）：当前库表清单 / 指定表分页数据
zhao_router.get('/zhao/db/tables', zhao_authMiddleware, zhao_dbController.zhao_listTables);
zhao_router.get('/zhao/db/data', zhao_authMiddleware, zhao_dbController.zhao_getTableData);

// 后台管理（仅管理员）：仪表盘统计 + 三大实体（景点/新闻/用户）增删改查
const zhao_adminController = require('../controllers/zhao_admin_controller');
const zhao_adminMiddleware = require('../middleware/zhao_admin');
zhao_router.get('/zhao/admin/stats', zhao_adminMiddleware, zhao_adminController.zhao_stats);
zhao_router.get('/zhao/admin/:zhao_entity', zhao_adminMiddleware, zhao_adminController.zhao_list);
zhao_router.get('/zhao/admin/:zhao_entity/:zhao_id', zhao_adminMiddleware, zhao_adminController.zhao_detail);
zhao_router.post('/zhao/admin/:zhao_entity', zhao_adminMiddleware, zhao_adminController.zhao_create);
zhao_router.put('/zhao/admin/:zhao_entity/:zhao_id', zhao_adminMiddleware, zhao_adminController.zhao_update);
zhao_router.delete('/zhao/admin/:zhao_entity/:zhao_id', zhao_adminMiddleware, zhao_adminController.zhao_delete);

module.exports = zhao_router;

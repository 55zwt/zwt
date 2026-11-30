/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-19 | 大模型：Kimi-K3.1-Pro
 * 功能：JWT 登录态校验中间件 —— 解析 Authorization: Bearer <token>，
 *       验证通过则把用户信息挂载到 req.zhao_user，否则返回 401
 */
const zhao_jwt = require('jsonwebtoken');

const zhao_secret = process.env.JWT_SECRET || 'zhao_gugong_travel_dev_secret';

module.exports = function zhao_authMiddleware(zhao_req, zhao_res, zhao_next) {
    try {
        const zhao_authHeader = zhao_req.headers['authorization'] || '';
        const zhao_token = zhao_authHeader.startsWith('Bearer ')
            ? zhao_authHeader.slice(7)
            : (zhao_req.headers['x-zhao-token'] || zhao_req.query.token || '');

        if (!zhao_token) {
            return zhao_res.status(401).json({ code: 401, msg: '未登录或登录已过期，请先登录', data: null });
        }

        const zhao_decoded = zhao_jwt.verify(zhao_token, zhao_secret);
        // 服务器返回的数据输出到后端控制台
        console.log('[zhao_鉴权] token 验证通过：', zhao_decoded.zhao_username);
        zhao_req.zhao_user = zhao_decoded;
        zhao_next();
    } catch (zhao_err) {
        console.error('[zhao_鉴权] token 无效：', zhao_err.message);
        return zhao_res.status(401).json({ code: 401, msg: '登录态无效或已过期，请重新登录', data: null });
    }
};

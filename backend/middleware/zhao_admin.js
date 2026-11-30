/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-23 | 大模型：GLM-5.3-Flash
 * 功能：管理员权限中间件 —— 先复用 JWT 登录校验，再校验角色是否为"管理员"，
 *       未登录返回 401，已登录但非管理员返回 403，用于后台管理接口的整体防护
 */
const zhao_authMiddleware = require('./zhao_auth');

module.exports = function zhao_adminMiddleware(zhao_req, zhao_res, zhao_next) {
    zhao_authMiddleware(zhao_req, zhao_res, function () {
        const zhao_role = zhao_req.zhao_user && zhao_req.zhao_user.zhao_role;
        if (zhao_role !== '管理员') {
            console.error('[zhao_后台鉴权] 非管理员访问被拒绝：', (zhao_req.zhao_user || {}).zhao_username, '角色=', zhao_role);
            return zhao_res.status(403).json({ code: 403, msg: '需要管理员权限，禁止访问后台管理接口', data: null });
        }
        zhao_next();
    });
};

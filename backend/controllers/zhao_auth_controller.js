/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-19 | 大模型：Kimi-K3.1-Pro
 * 功能：用户鉴权控制器 —— 图形验证码 / 注册 / 登录 / 获取当前用户 / 退出登录
 *       高阶功能：① 密码 bcrypt 加密存储；② 图形验证码（svg-captcha，服务端内存存文本）
 *       登录态保持：登录成功返回 JWT，前端存入 localStorage，受保护接口通过
 *       middleware/zhao_auth.js 校验 Authorization: Bearer <token>
 */
require('dotenv').config();
const zhao_pool = require('../config/zhao_db');
const zhao_bcrypt = require('bcryptjs');
const zhao_jwt = require('jsonwebtoken');
const zhao_crypto = require('crypto');
const zhao_svgCaptcha = require('svg-captcha');

const zhao_secret = process.env.JWT_SECRET || 'zhao_gugong_travel_dev_secret';

// 图形验证码服务端内存存储：captchaId -> { text, expires }（进程重启即清空，演示足够）
const zhao_captchaStore = new Map();

// 清理过期验证码（避免内存无限增长）
function zhao_cleanExpiredCaptcha() {
    const zhao_now = Date.now();
    for (const [zhao_key, zhao_val] of zhao_captchaStore.entries()) {
        if (zhao_val.expires < zhao_now) {
            zhao_captchaStore.delete(zhao_key);
        }
    }
}

// 生成图形验证码，后端不返回文本，只返回 svg 与 captchaId
exports.zhao_captcha = function (zhao_req, zhao_res) {
    try {
        zhao_cleanExpiredCaptcha();
        const zhao_cap = zhao_svgCaptcha.create({
            size: 4,            // 4 位字符
            noise: 3,           // 干扰线
            color: true,        // 字符彩色
            background: '#f6f0e4',
            width: 130,
            height: 44,
            fontSize: 38
        });
        const zhao_id = zhao_crypto.randomBytes(12).toString('hex');
        zhao_captchaStore.set(zhao_id, { text: zhao_cap.text, expires: Date.now() + 5 * 60 * 1000 });

        console.log('[zhao_验证码] 生成成功 captchaId=', zhao_id, 'text=', zhao_cap.text);
        zhao_res.json({
            code: 0,
            msg: '验证码生成成功（5 分钟内有效）',
            data: { captchaId: zhao_id, svg: zhao_cap.data }
        });
    } catch (zhao_err) {
        console.error('[zhao_验证码] 生成失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '验证码生成失败：' + zhao_err.message, data: null });
    }
};

// 校验验证码（内部辅助：正确后删除，一次性使用）
function zhao_checkCaptcha(zhao_captchaId, zhao_input) {
    if (!zhao_captchaId || !zhao_input) return { ok: false, msg: '请填写图形验证码' };
    const zhao_record = zhao_captchaStore.get(zhao_captchaId);
    if (!zhao_record) return { ok: false, msg: '验证码已过期或不存在，请刷新' };
    if (zhao_record.expires < Date.now()) {
        zhao_captchaStore.delete(zhao_captchaId);
        return { ok: false, msg: '验证码已过期，请刷新' };
    }
    if (zhao_record.text.toLowerCase() !== String(zhao_input).toLowerCase()) {
        return { ok: false, msg: '验证码不正确' };
    }
    zhao_captchaStore.delete(zhao_captchaId); // 一次性
    return { ok: true };
}

// 字段级校验（注册与登录共用，返回 {ok, msg}）
function zhao_validateRegister(zhao_body) {
    const zhao_u = String(zhao_body.username || '').trim();
    const zhao_p = String(zhao_body.password || '');
    const zhao_p2 = String(zhao_body.confirmPassword || '');
    if (!zhao_u) return { ok: false, msg: '用户名不能为空' };
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(zhao_u)) return { ok: false, msg: '用户名需为 3-20 位字母、数字或下划线' };
    if (zhao_p.length < 6 || zhao_p.length > 20) return { ok: false, msg: '密码长度需为 6-20 位' };
    if (zhao_p !== zhao_p2) return { ok: false, msg: '两次输入的密码不一致' };
    if (zhao_body.phone && !/^1[3-9]\d{9}$/.test(String(zhao_body.phone).trim())) {
        return { ok: false, msg: '手机号格式不正确' };
    }
    return { ok: true };
}

// POST /api/zhao/auth/register
exports.zhao_register = async function (zhao_req, zhao_res) {
    try {
        const zhao_body = zhao_req.body || {};
        const zhao_capCheck = zhao_checkCaptcha(zhao_body.captchaId, zhao_body.captcha);
        if (!zhao_capCheck.ok) {
            return zhao_res.json({ code: 1, msg: zhao_capCheck.msg, data: null });
        }
        const zhao_valid = zhao_validateRegister(zhao_body);
        if (!zhao_valid.ok) {
            return zhao_res.json({ code: 1, msg: zhao_valid.msg, data: null });
        }

        const zhao_username = String(zhao_body.username).trim();
        const [zhao_exist] = await zhao_pool.query(
            'SELECT zhao_id FROM zhao_users WHERE zhao_username = ? LIMIT 1',
            [zhao_username]
        );
        if (zhao_exist.length > 0) {
            return zhao_res.json({ code: 1, msg: '该用户名已被注册', data: null });
        }

        const zhao_hash = await zhao_bcrypt.hash(String(zhao_body.password), 10);
        const zhao_nickname = String(zhao_body.nickname || zhao_username).trim().slice(0, 50);
        const zhao_phone = String(zhao_body.phone || '').trim();
        const [zhao_result] = await zhao_pool.query(
            'INSERT INTO zhao_users (zhao_username, zhao_password, zhao_nickname, zhao_phone) VALUES (?, ?, ?, ?)',
            [zhao_username, zhao_hash, zhao_nickname, zhao_phone]
        );

        console.log('[zhao_注册] 成功：', zhao_username, 'id=', zhao_result.insertId);
        zhao_res.json({
            code: 0,
            msg: '注册成功，请使用新账号登录',
            data: { zhao_id: zhao_result.insertId, zhao_username: zhao_username }
        });
    } catch (zhao_err) {
        console.error('[zhao_注册] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({ code: 1, msg: '注册失败：' + zhao_err.message, data: null });
    }
};

// POST /api/zhao/auth/login
exports.zhao_login = async function (zhao_req, zhao_res) {
    try {
        const zhao_body = zhao_req.body || {};
        const zhao_capCheck = zhao_checkCaptcha(zhao_body.captchaId, zhao_body.captcha);
        if (!zhao_capCheck.ok) {
            return zhao_res.json({ code: 1, msg: zhao_capCheck.msg, data: null });
        }

        const zhao_username = String(zhao_body.username || '').trim();
        const zhao_password = String(zhao_body.password || '');
        if (!zhao_username || !zhao_password) {
            return zhao_res.json({ code: 1, msg: '用户名与密码不能为空', data: null });
        }

        const [zhao_rows] = await zhao_pool.query(
            'SELECT zhao_id, zhao_username, zhao_password, zhao_nickname, zhao_role, zhao_phone FROM zhao_users WHERE zhao_username = ? LIMIT 1',
            [zhao_username]
        );
        if (zhao_rows.length === 0) {
            return zhao_res.json({ code: 1, msg: '用户名或密码错误', data: null });
        }
        const zhao_user = zhao_rows[0];
        const zhao_ok = await zhao_bcrypt.compare(zhao_password, zhao_user.zhao_password);
        if (!zhao_ok) {
            return zhao_res.json({ code: 1, msg: '用户名或密码错误', data: null });
        }

        // 签发 JWT（7 天有效），前端存入 localStorage 实现登录态保持
        const zhao_token = zhao_jwt.sign(
            {
                zhao_id: zhao_user.zhao_id,
                zhao_username: zhao_user.zhao_username,
                zhao_nickname: zhao_user.zhao_nickname,
                zhao_role: zhao_user.zhao_role
            },
            zhao_secret,
            { expiresIn: '7d' }
        );

        console.log('[zhao_登录] 成功：', zhao_user.zhao_username);
        zhao_res.json({
            code: 0,
            msg: '登录成功',
            data: {
                token: zhao_token,
                tokenType: 'Bearer',
                expiresIn: 7 * 24 * 3600,
                user: {
                    zhao_id: zhao_user.zhao_id,
                    zhao_username: zhao_user.zhao_username,
                    zhao_nickname: zhao_user.zhao_nickname,
                    zhao_role: zhao_user.zhao_role
                }
            }
        });
    } catch (zhao_err) {
        console.error('[zhao_登录] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({ code: 1, msg: '登录失败：' + zhao_err.message, data: null });
    }
};

// GET /api/zhao/auth/me （需携带 token，证明登录态保持）
exports.zhao_me = async function (zhao_req, zhao_res) {
    try {
        const zhao_u = zhao_req.zhao_user;
        if (!zhao_u || !zhao_u.zhao_id) {
            return zhao_res.status(401).json({ code: 401, msg: '未登录', data: null });
        }
        const [zhao_rows] = await zhao_pool.query(
            'SELECT zhao_id, zhao_username, zhao_nickname, zhao_phone, zhao_role, zhao_created_at FROM zhao_users WHERE zhao_id = ? LIMIT 1',
            [zhao_u.zhao_id]
        );
        if (zhao_rows.length === 0) {
            return zhao_res.json({ code: 1, msg: '用户不存在', data: null });
        }
        console.log('[zhao_当前用户] 查询成功：', zhao_rows[0].zhao_username);
        zhao_res.json({ code: 0, msg: '当前登录用户信息获取成功', data: zhao_rows[0] });
    } catch (zhao_err) {
        console.error('[zhao_当前用户] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({ code: 1, msg: '获取用户信息失败：' + zhao_err.message, data: null });
    }
};

// POST /api/zhao/auth/logout（JWT 无状态，前端清除 localStorage 即可；此处仅做成功响应）
exports.zhao_logout = function (zhao_req, zhao_res) {
    console.log('[zhao_退出] 用户请求退出登录');
    zhao_res.json({ code: 0, msg: '已退出登录', data: null });
};

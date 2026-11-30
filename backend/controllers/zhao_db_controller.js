/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-19 | 大模型：Kimi-K3.1-Pro
 * 功能：数据库控制器 —— ① 数据库连接测试；② 数据库看板（受 JWT 保护）：表清单 + 表数据分页查询
 * 说明：数据库凭据默认读取 backend/.env（DB_USER / DB_PASSWORD / DB_HOST / DB_NAME），
 *       看板接口对表名做"正则校验 + information_schema 白名单"双重防护，杜绝 SQL 注入与越库读取。
 */
require('dotenv').config();
const zhao_mysql = require('mysql2/promise');
const zhao_pool = require('../config/zhao_db');

// 数据库名仅允许字母数字下划线，防止拼接风险
function zhao_safeDbName(zhao_name) {
    return /^[\w]+$/.test(zhao_name) ? zhao_name : '';
}

// 统一 JSON 响应：{ code, msg, data }
exports.zhao_testConnection = async function (zhao_req, zhao_res) {
    const zhao_body = zhao_req.body || {};
    const zhao_user = zhao_body.username || process.env.DB_USER;
    const zhao_pass = zhao_body.password || process.env.DB_PASSWORD;
    const zhao_host = process.env.DB_HOST || '127.0.0.1';
    const zhao_dbName = zhao_safeDbName(process.env.DB_NAME || 'zhao_gugong_shop');

    let zhao_conn = null;
    try {
        // 第一步：连接 MySQL 服务器（不指定库）
        zhao_conn = await zhao_mysql.createConnection({
            host: zhao_host,
            user: zhao_user,
            password: zhao_pass,
            connectTimeout: 5000
        });

        // 第二步：确保目标数据库存在
        await zhao_conn.query('CREATE DATABASE IF NOT EXISTS `' + zhao_dbName + '` DEFAULT CHARSET utf8mb4');

        // 第三步：切换数据库并读取版本号作为连接成功的证据
        await zhao_conn.query('USE `' + zhao_dbName + '`');
        const [zhao_rows] = await zhao_conn.query('SELECT VERSION() AS zhao_version');
        const [zhao_tables] = await zhao_conn.query('SHOW TABLES');

        console.log('[zhao_数据库] 连接成功：' + zhao_user + '@' + zhao_host + '/' + zhao_dbName);
        zhao_res.json({
            code: 0,
            msg: '数据库连接成功',
            data: {
                host: zhao_host,
                database: zhao_dbName,
                user: zhao_user,
                version: zhao_rows[0].zhao_version,
                tableCount: zhao_tables.length
            }
        });
    } catch (zhao_err) {
        // 错误提示（含错误码），不泄露密码
        console.error('[zhao_数据库] 连接失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({
            code: 1,
            msg: '数据库连接失败：' + (zhao_err.code || 'UNKNOWN') + ' - ' + zhao_err.message,
            data: null
        });
    } finally {
        if (zhao_conn) {
            try { await zhao_conn.end(); } catch (zhao_e) { /* 忽略关闭异常 */ }
        }
    }
};

// ===================== 数据库看板（受 JWT 保护） =====================

// GET /api/zhao/db/tables —— 返回当前库所有数据表及精确行数（供看板左侧列表）
exports.zhao_listTables = async function (zhao_req, zhao_res) {
    try {
        const [zhao_tables] = await zhao_pool.query(
            `SELECT table_name AS name, table_comment AS comment
             FROM information_schema.tables
             WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'
             ORDER BY table_name`
        );
        const zhao_list = [];
        for (const zhao_t of zhao_tables) {
            // 表名来自 information_schema 可信，仍做正则兜底
            if (!/^[a-zA-Z0-9_]+$/.test(zhao_t.name)) continue;
            const [zhao_cnt] = await zhao_pool.query('SELECT COUNT(*) AS total FROM `' + zhao_t.name + '`');
            zhao_list.push({ name: zhao_t.name, comment: zhao_t.comment || '', rows: zhao_cnt[0].total });
        }
        console.log('[zhao_数据库看板] 表列表获取成功，共', zhao_list.length, '张');
        zhao_res.json({
            code: 0,
            msg: '数据表列表获取成功',
            data: { database: process.env.DB_NAME, total: zhao_list.length, tables: zhao_list }
        });
    } catch (zhao_err) {
        console.error('[zhao_数据库看板] 表列表失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({ code: 1, msg: '获取数据表列表失败：' + zhao_err.message, data: null });
    }
};

// GET /api/zhao/db/data?table=zhao_users&page=1&size=10 —— 分页查询某表数据（表白名单防注入）
exports.zhao_getTableData = async function (zhao_req, zhao_res) {
    try {
        const zhao_table = String(zhao_req.query.table || '').trim();
        // 1) 表名格式校验：仅允许字母数字下划线
        if (!/^[a-zA-Z0-9_]+$/.test(zhao_table)) {
            return zhao_res.json({ code: 1, msg: '表名不合法', data: null });
        }
        // 2) 白名单校验：必须是当前库真实存在的表，杜绝任意表读取 / SQL 注入
        const [zhao_exist] = await zhao_pool.query(
            'SELECT table_name FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = ? LIMIT 1',
            [zhao_table]
        );
        if (zhao_exist.length === 0) {
            return zhao_res.json({ code: 1, msg: '表不存在：' + zhao_table, data: null });
        }
        // 3) 分页参数（整数化 + 边界限制）
        let zhao_page = parseInt(zhao_req.query.page, 10);
        let zhao_size = parseInt(zhao_req.query.size, 10);
        if (!zhao_page || zhao_page < 1) zhao_page = 1;
        if (!zhao_size || zhao_size < 1) zhao_size = 10;
        if (zhao_size > 100) zhao_size = 100;
        const zhao_offset = (zhao_page - 1) * zhao_size;

        // 4) 读取列信息（字段名 / 类型 / 注释），用于前端表头渲染
        const [zhao_cols] = await zhao_pool.query(
            `SELECT column_name AS name, data_type AS type, column_comment AS comment, is_nullable AS nullable
             FROM information_schema.columns
             WHERE table_schema = DATABASE() AND table_name = ?
             ORDER BY ordinal_position`,
            [zhao_table]
        );

        // 5) 总数 + 分页数据（表名已白名单校验，反引号包裹安全；LIMIT/OFFSET 参数化）
        const [zhao_cntRows] = await zhao_pool.query('SELECT COUNT(*) AS total FROM `' + zhao_table + '`');
        const zhao_total = zhao_cntRows[0].total;
        const [zhao_rows] = await zhao_pool.query(
            'SELECT * FROM `' + zhao_table + '` LIMIT ? OFFSET ?',
            [zhao_size, zhao_offset]
        );
        const zhao_totalPages = Math.max(1, Math.ceil(zhao_total / zhao_size));

        console.log('[zhao_数据库看板] 查询表', zhao_table, '第', zhao_page, '页，本页', zhao_rows.length, '行');
        zhao_res.json({
            code: 0,
            msg: '数据获取成功',
            data: {
                table: zhao_table,
                columns: zhao_cols,
                rows: zhao_rows,
                total: zhao_total,
                page: zhao_page,
                size: zhao_size,
                totalPages: zhao_totalPages
            }
        });
    } catch (zhao_err) {
        console.error('[zhao_数据库看板] 数据查询失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({ code: 1, msg: '查询失败：' + zhao_err.message, data: null });
    }
};

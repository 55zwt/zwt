/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-09 | 大模型：GLM-5.3-Flash
 * 功能：数据库连接测试控制器
 * 说明：数据库凭据默认读取 backend/.env（DB_USER / DB_PASSWORD / DB_HOST / DB_NAME），
 *       前端传入的用户名密码仅作为运行时覆盖值，不在代码中出现任何真实凭据。
 */
const zhao_mysql = require('mysql2/promise');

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

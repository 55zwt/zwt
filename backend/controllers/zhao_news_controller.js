/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-09 | 大模型：GLM-5.3-Flash
 * 功能：科技新闻控制器 —— 从 zhao_tech_news 表查询新闻列表
 */
const zhao_pool = require('../config/zhao_db');

// GET /api/zhao/news —— 科技新闻列表（按发布时间倒序）
exports.zhao_list = async function (zhao_req, zhao_res) {
    try {
        // 可选参数 limit，默认返回全部
        const zhao_limit = parseInt(zhao_req.query.limit, 10);
        const zhao_sql = 'SELECT zhao_id, zhao_title, zhao_category, zhao_source, zhao_summary, zhao_views, zhao_published_at FROM zhao_tech_news ORDER BY zhao_published_at DESC' +
            (Number.isInteger(zhao_limit) && zhao_limit > 0 ? ' LIMIT ' + zhao_limit : '');

        const [zhao_rows] = await zhao_pool.query(zhao_sql);

        console.log('[zhao_新闻] 查询成功，共 ' + zhao_rows.length + ' 条');
        zhao_res.json({
            code: 0,
            msg: '科技新闻获取成功，共 ' + zhao_rows.length + ' 条',
            data: {
                total: zhao_rows.length,
                api: zhao_req.protocol + '://' + zhao_req.get('host') + '/api/zhao/news',
                list: zhao_rows
            }
        });
    } catch (zhao_err) {
        console.error('[zhao_新闻] 查询失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({ code: 1, msg: '科技新闻获取失败：' + zhao_err.message, data: null });
    }
};

/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-09 | 大模型：GLM-5.3-Flash
 * 功能：故宫景点图文控制器 —— 从 zhao_spots 表查询景点图文列表
 */
const zhao_pool = require('../config/zhao_db');

// GET /api/zhao/spots —— 景点图文列表（按 ID 升序）
exports.zhao_list = async function (zhao_req, zhao_res) {
    try {
        const zhao_limit = parseInt(zhao_req.query.limit, 10);
        const zhao_sql = 'SELECT zhao_id, zhao_name, zhao_image, zhao_desc, zhao_area, zhao_open_time, zhao_tag FROM zhao_spots ORDER BY zhao_id ASC' +
            (Number.isInteger(zhao_limit) && zhao_limit > 0 ? ' LIMIT ' + zhao_limit : '');

        const [zhao_rows] = await zhao_pool.query(zhao_sql);

        console.log('[zhao_景点] 查询成功，共 ' + zhao_rows.length + ' 条');
        zhao_res.json({
            code: 0,
            msg: '景点图文获取成功，共 ' + zhao_rows.length + ' 条',
            data: {
                total: zhao_rows.length,
                api: zhao_req.protocol + '://' + zhao_req.get('host') + '/api/zhao/spots',
                list: zhao_rows
            }
        });
    } catch (zhao_err) {
        console.error('[zhao_景点] 查询失败：', zhao_err.code || '', zhao_err.message);
        zhao_res.json({ code: 1, msg: '景点图文获取失败：' + zhao_err.message, data: null });
    }
};

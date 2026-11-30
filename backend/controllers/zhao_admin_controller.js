/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-23 | 大模型：GLM-5.3-Flash
 * 功能：后台管理控制器（仅管理员可用）——
 *       ① 仪表盘统计：各数据表行数（柱状图）、评论情感分布（饼图）、新闻浏览量 TOP（折线图）、用户角色分布
 *       ② 三大实体增删改查：景点(zhao_spots) / 新闻(zhao_tech_news) / 用户(zhao_users)，
 *          每个实体支持 列表(搜索+分页) / 详情 / 新增 / 修改 / 删除
 *       安全：实体名白名单 + 字段白名单双重校验，全部参数化查询防注入；
 *             用户实体密码 bcrypt 加密存储，任何响应不返回密码字段
 */
require('dotenv').config();
const zhao_pool = require('../config/zhao_db');
const zhao_bcrypt = require('bcryptjs');

// ===================== 实体白名单配置 =====================
// zhao_searchFields：允许搜索的列；zhao_fields：允许新增/修改的列（含校验）
const zhao_entities = {
    spots: {
        table: 'zhao_spots',
        label: '景点',
        searchFields: ['zhao_name', 'zhao_area', 'zhao_tag'],
        fields: [
            { name: 'zhao_name', label: '景点名称', required: true, max: 60 },
            { name: 'zhao_image', label: '图片路径', required: true, max: 200 },
            { name: 'zhao_desc', label: '景点简介', required: true, max: 500 },
            { name: 'zhao_area', label: '所属区域', required: true, max: 30 },
            { name: 'zhao_open_time', label: '开放时间', required: true, max: 60 },
            { name: 'zhao_tag', label: '推荐标签', required: true, max: 30 }
        ],
        order: 'zhao_id ASC',
        select: 'zhao_id, zhao_name, zhao_image, zhao_desc, zhao_area, zhao_open_time, zhao_tag'
    },
    news: {
        table: 'zhao_tech_news',
        label: '新闻',
        searchFields: ['zhao_title', 'zhao_category', 'zhao_source'],
        fields: [
            { name: 'zhao_title', label: '新闻标题', required: true, max: 200 },
            { name: 'zhao_category', label: '分类', required: true, max: 30 },
            { name: 'zhao_source', label: '来源', required: true, max: 60 },
            { name: 'zhao_summary', label: '摘要', required: true, max: 500 },
            { name: 'zhao_views', label: '浏览量', required: false, type: 'int', min: 0 },
            { name: 'zhao_published_at', label: '发布时间', required: true, type: 'datetime' }
        ],
        order: 'zhao_published_at DESC',
        select: 'zhao_id, zhao_title, zhao_category, zhao_source, zhao_summary, zhao_views, zhao_published_at'
    },
    users: {
        table: 'zhao_users',
        label: '用户',
        searchFields: ['zhao_username', 'zhao_nickname', 'zhao_role'],
        fields: [
            { name: 'zhao_username', label: '用户名', required: true, max: 50, pattern: /^[a-zA-Z0-9_]{3,20}$/, patternMsg: '用户名需为 3-20 位字母、数字或下划线' },
            { name: 'zhao_password', label: '密码', required: 'create', max: 20, minLen: 6, isPassword: true,
              pattern: /^.{6,20}$/, patternMsg: '密码长度需为 6-20 位' },
            { name: 'zhao_nickname', label: '昵称', required: true, max: 50 },
            { name: 'zhao_phone', label: '手机号', required: false, max: 20, pattern: /^1[3-9]\d{9}$/, patternMsg: '手机号格式不正确', allowEmpty: true },
            { name: 'zhao_role', label: '角色', required: true, max: 20, enum: ['管理员', '讲解员', '游客'] }
        ],
        order: 'zhao_id ASC',
        select: 'zhao_id, zhao_username, zhao_nickname, zhao_phone, zhao_role, zhao_created_at'
    }
};

// 统一错误响应
function zhao_fail(zhao_res, zhao_msg) {
    zhao_res.json({ code: 1, msg: zhao_msg, data: null });
}

// 字段显示名（校验提示用）
function zhao_fLabel(zhao_f) {
    return zhao_f.label || zhao_f.name.replace('zhao_', '');
}

// 字段校验与提取（zhao_mode: 'create' | 'update'）
function zhao_pickFields(zhao_entity, zhao_body, zhao_mode) {
    const zhao_out = {};
    for (const zhao_f of zhao_entity.fields) {
        let zhao_val = zhao_body[zhao_f.name];
        const zhao_empty = (zhao_val === undefined || zhao_val === null || String(zhao_val).trim() === '');
        // 更新模式：留空字段全部跳过（密码留空 = 不修改；其他留空 = 不修改该字段）
        if (zhao_empty) {
            if (zhao_mode === 'update') continue;
            if (zhao_f.required === true || zhao_f.required === zhao_mode) {
                return { ok: false, msg: zhao_fLabel(zhao_f) + ' 不能为空' };
            }
            if (zhao_f.allowEmpty) { zhao_out[zhao_f.name] = ''; continue; }
            if (zhao_f.type === 'int') { zhao_out[zhao_f.name] = 0; continue; }
            continue;
        }
        zhao_val = String(zhao_val).trim();
        if (zhao_f.max && zhao_val.length > zhao_f.max) {
            return { ok: false, msg: zhao_fLabel(zhao_f) + ' 长度不能超过 ' + zhao_f.max + ' 位' };
        }
        if (zhao_f.minLen && zhao_val.length < zhao_f.minLen) {
            return { ok: false, msg: zhao_f.patternMsg || (zhao_fLabel(zhao_f) + ' 长度不足') };
        }
        if (zhao_f.pattern && !zhao_f.pattern.test(zhao_val)) {
            return { ok: false, msg: zhao_f.patternMsg || (zhao_fLabel(zhao_f) + ' 格式不正确') };
        }
        if (zhao_f.enum && zhao_f.enum.indexOf(zhao_val) < 0) {
            return { ok: false, msg: zhao_fLabel(zhao_f) + ' 仅允许：' + zhao_f.enum.join('/') };
        }
        if (zhao_f.type === 'int') {
            zhao_val = parseInt(zhao_val, 10);
            if (isNaN(zhao_val) || zhao_val < (zhao_f.min || 0)) {
                return { ok: false, msg: zhao_fLabel(zhao_f) + ' 需为不小于 ' + (zhao_f.min || 0) + ' 的整数' };
            }
        }
        if (zhao_f.type === 'datetime' && isNaN(Date.parse(zhao_val))) {
            return { ok: false, msg: zhao_fLabel(zhao_f) + '格式不正确（示例：2026-11-19 10:30:00）' };
        }
        zhao_out[zhao_f.name] = zhao_val;
    }
    return { ok: true, data: zhao_out };
}

// 取实体配置（白名单外返回 null）
function zhao_getEntity(zhao_key) {
    return zhao_entities[zhao_key] || null;
}

// ===================== 仪表盘统计 =====================
// GET /api/zhao/admin/stats —— 图表全部由数据库真实数据驱动
exports.zhao_stats = async function (zhao_req, zhao_res) {
    try {
        // ① 各数据表行数（柱状图数据）
        const [zhao_tables] = await zhao_pool.query(
            `SELECT table_name AS name, table_comment AS comment
             FROM information_schema.tables
             WHERE table_schema = DATABASE() AND table_type = 'BASE TABLE'
             ORDER BY table_name`
        );
        const zhao_tableNames = [];
        const zhao_tableCounts = [];
        const zhao_tableComments = [];
        for (const zhao_t of zhao_tables) {
            if (!/^[a-zA-Z0-9_]+$/.test(zhao_t.name)) continue;
            const [zhao_cnt] = await zhao_pool.query('SELECT COUNT(*) AS total FROM `' + zhao_t.name + '`');
            zhao_tableNames.push(zhao_t.name);
            zhao_tableComments.push(zhao_t.comment || zhao_t.name);
            zhao_tableCounts.push(zhao_cnt[0].total);
        }

        // ② 评论情感分布（饼图数据）
        const [zhao_senti] = await zhao_pool.query(
            'SELECT zhao_level AS level, COUNT(*) AS total FROM zhao_review_items GROUP BY zhao_level'
        );

        // ③ 新闻浏览量 TOP8（折线图数据）
        const [zhao_topNews] = await zhao_pool.query(
            'SELECT zhao_title AS title, zhao_views AS views FROM zhao_tech_news ORDER BY zhao_views DESC LIMIT 8'
        );

        // ④ 用户角色分布（柱状图数据）
        const [zhao_roles] = await zhao_pool.query(
            'SELECT zhao_role AS role, COUNT(*) AS total FROM zhao_users GROUP BY zhao_role'
        );

        // ⑤ 汇总卡片数字
        const [zhao_sumUser] = await zhao_pool.query('SELECT COUNT(*) AS n FROM zhao_users');
        const [zhao_sumSpot] = await zhao_pool.query('SELECT COUNT(*) AS n FROM zhao_spots');
        const [zhao_sumNews] = await zhao_pool.query('SELECT COUNT(*) AS n FROM zhao_tech_news');
        const [zhao_sumReview] = await zhao_pool.query('SELECT COUNT(*) AS n FROM zhao_review_items');

        console.log('[zhao_后台统计] 获取成功：表', zhao_tableNames.length, '张，情感', zhao_senti.length, '类');
        zhao_res.json({
            code: 0,
            msg: '仪表盘统计获取成功',
            data: {
                tableNames: zhao_tableNames,
                tableComments: zhao_tableComments,
                tableCounts: zhao_tableCounts,
                sentiment: zhao_senti,
                topNews: zhao_topNews,
                roles: zhao_roles,
                cards: {
                    users: zhao_sumUser[0].n,
                    spots: zhao_sumSpot[0].n,
                    news: zhao_sumNews[0].n,
                    reviews: zhao_sumReview[0].n
                }
            }
        });
    } catch (zhao_err) {
        console.error('[zhao_后台统计] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_fail(zhao_res, '统计获取失败：' + zhao_err.message);
    }
};

// ===================== 实体列表（搜索 + 分页） =====================
// GET /api/zhao/admin/:entity?keyword=xxx&page=1&size=8
exports.zhao_list = async function (zhao_req, zhao_res) {
    try {
        const zhao_entity = zhao_getEntity(zhao_req.params.zhao_entity);
        if (!zhao_entity) return zhao_fail(zhao_res, '管理实体不存在（仅支持 spots / news / users）');

        let zhao_page = parseInt(zhao_req.query.page, 10);
        let zhao_size = parseInt(zhao_req.query.size, 10);
        if (!zhao_page || zhao_page < 1) zhao_page = 1;
        if (!zhao_size || zhao_size < 1) zhao_size = 8;
        if (zhao_size > 50) zhao_size = 50;
        const zhao_offset = (zhao_page - 1) * zhao_size;

        // 搜索：keyword 在白名单字段上做模糊匹配（OR）
        const zhao_keyword = String(zhao_req.query.keyword || '').trim();
        const zhao_whereSql = [];
        const zhao_params = [];
        if (zhao_keyword) {
            for (const zhao_col of zhao_entity.searchFields) {
                zhao_whereSql.push(zhao_col + ' LIKE ?');
                zhao_params.push('%' + zhao_keyword + '%');
            }
        }
        const zhao_where = zhao_whereSql.length ? ' WHERE (' + zhao_whereSql.join(' OR ') + ')' : '';

        const [zhao_cntRows] = await zhao_pool.query(
            'SELECT COUNT(*) AS total FROM ' + zhao_entity.table + zhao_where,
            zhao_params
        );
        const zhao_total = zhao_cntRows[0].total;
        const [zhao_rows] = await zhao_pool.query(
            'SELECT ' + zhao_entity.select + ' FROM ' + zhao_entity.table + zhao_where +
            ' ORDER BY ' + zhao_entity.order + ' LIMIT ? OFFSET ?',
            zhao_params.concat([zhao_size, zhao_offset])
        );
        const zhao_totalPages = Math.max(1, Math.ceil(zhao_total / zhao_size));

        console.log('[zhao_后台列表]', zhao_entity.label, '第', zhao_page, '页，keyword=', zhao_keyword || '(无)', '，本页', zhao_rows.length, '条/共', zhao_total, '条');
        zhao_res.json({
            code: 0,
            msg: zhao_entity.label + '列表获取成功',
            data: { rows: zhao_rows, total: zhao_total, page: zhao_page, size: zhao_size, totalPages: zhao_totalPages, keyword: zhao_keyword }
        });
    } catch (zhao_err) {
        console.error('[zhao_后台列表] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_fail(zhao_res, '列表获取失败：' + zhao_err.message);
    }
};

// ===================== 实体详情 =====================
// GET /api/zhao/admin/:entity/:id
exports.zhao_detail = async function (zhao_req, zhao_res) {
    try {
        const zhao_entity = zhao_getEntity(zhao_req.params.zhao_entity);
        if (!zhao_entity) return zhao_fail(zhao_res, '管理实体不存在');
        const zhao_id = parseInt(zhao_req.params.zhao_id, 10);
        if (!zhao_id || zhao_id < 1) return zhao_fail(zhao_res, 'ID 不合法');

        const [zhao_rows] = await zhao_pool.query(
            'SELECT ' + zhao_entity.select + ' FROM ' + zhao_entity.table + ' WHERE zhao_id = ? LIMIT 1',
            [zhao_id]
        );
        if (zhao_rows.length === 0) return zhao_fail(zhao_res, zhao_entity.label + '不存在（id=' + zhao_id + '）');
        console.log('[zhao_后台详情]', zhao_entity.label, 'id=', zhao_id);
        zhao_res.json({ code: 0, msg: zhao_entity.label + '详情获取成功', data: zhao_rows[0] });
    } catch (zhao_err) {
        console.error('[zhao_后台详情] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_fail(zhao_res, '详情获取失败：' + zhao_err.message);
    }
};

// ===================== 新增实体 =====================
// POST /api/zhao/admin/:entity  body 为字段对象
exports.zhao_create = async function (zhao_req, zhao_res) {
    try {
        const zhao_entity = zhao_getEntity(zhao_req.params.zhao_entity);
        if (!zhao_entity) return zhao_fail(zhao_res, '管理实体不存在');
        const zhao_body = zhao_req.body || {};
        const zhao_check = zhao_pickFields(zhao_entity, zhao_body, 'create');
        if (!zhao_check.ok) return zhao_fail(zhao_res, zhao_check.msg);
        const zhao_data = zhao_check.data;

        // 用户实体：用户名唯一 + 密码 bcrypt 加密
        if (zhao_req.params.zhao_entity === 'users') {
            const [zhao_exist] = await zhao_pool.query(
                'SELECT zhao_id FROM zhao_users WHERE zhao_username = ? LIMIT 1', [zhao_data.zhao_username]
            );
            if (zhao_exist.length > 0) return zhao_fail(zhao_res, '该用户名已存在');
            zhao_data.zhao_password = await zhao_bcrypt.hash(zhao_data.zhao_password, 10);
        }

        const zhao_cols = Object.keys(zhao_data);
        const zhao_vals = zhao_cols.map(function (zhao_c) { return zhao_data[zhao_c]; });
        const [zhao_result] = await zhao_pool.query(
            'INSERT INTO ' + zhao_entity.table + ' (' + zhao_cols.join(', ') + ') VALUES (' +
            zhao_cols.map(function () { return '?'; }).join(', ') + ')',
            zhao_vals
        );
        console.log('[zhao_后台新增]', zhao_entity.label, '成功 id=', zhao_result.insertId);
        zhao_res.json({ code: 0, msg: zhao_entity.label + '新增成功', data: { zhao_id: zhao_result.insertId } });
    } catch (zhao_err) {
        console.error('[zhao_后台新增] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_fail(zhao_res, '新增失败：' + zhao_err.message);
    }
};

// ===================== 修改实体 =====================
// PUT /api/zhao/admin/:entity/:id
exports.zhao_update = async function (zhao_req, zhao_res) {
    try {
        const zhao_entity = zhao_getEntity(zhao_req.params.zhao_entity);
        if (!zhao_entity) return zhao_fail(zhao_res, '管理实体不存在');
        const zhao_id = parseInt(zhao_req.params.zhao_id, 10);
        if (!zhao_id || zhao_id < 1) return zhao_fail(zhao_res, 'ID 不合法');
        const zhao_body = zhao_req.body || {};
        const zhao_check = zhao_pickFields(zhao_entity, zhao_body, 'update');
        if (!zhao_check.ok) return zhao_fail(zhao_res, zhao_check.msg);
        const zhao_data = zhao_check.data;
        if (Object.keys(zhao_data).length === 0) return zhao_fail(zhao_res, '没有需要修改的字段');

        // 用户实体：改用户名时查重；改密码时 bcrypt 加密
        if (zhao_req.params.zhao_entity === 'users') {
            if (zhao_data.zhao_username) {
                const [zhao_exist] = await zhao_pool.query(
                    'SELECT zhao_id FROM zhao_users WHERE zhao_username = ? AND zhao_id <> ? LIMIT 1',
                    [zhao_data.zhao_username, zhao_id]
                );
                if (zhao_exist.length > 0) return zhao_fail(zhao_res, '该用户名已被其他账号使用');
            }
            if (zhao_data.zhao_password) {
                zhao_data.zhao_password = await zhao_bcrypt.hash(zhao_data.zhao_password, 10);
            }
            // 不允许把唯一的自己降级导致无管理员（简单保护：管理员至少保留一名）
            if (zhao_data.zhao_role && zhao_data.zhao_role !== '管理员') {
                const [zhao_adminCnt] = await zhao_pool.query(
                    "SELECT COUNT(*) AS n FROM zhao_users WHERE zhao_role = '管理员' AND zhao_id <> ?", [zhao_id]
                );
                if (zhao_adminCnt[0].n === 0) return zhao_fail(zhao_res, '系统至少需要保留一名管理员');
            }
        }

        const zhao_sets = Object.keys(zhao_data).map(function (zhao_c) { return zhao_c + ' = ?'; });
        const zhao_vals = Object.keys(zhao_data).map(function (zhao_c) { return zhao_data[zhao_c]; });
        const [zhao_result] = await zhao_pool.query(
            'UPDATE ' + zhao_entity.table + ' SET ' + zhao_sets.join(', ') + ' WHERE zhao_id = ?',
            zhao_vals.concat([zhao_id])
        );
        if (zhao_result.affectedRows === 0) return zhao_fail(zhao_res, zhao_entity.label + '不存在（id=' + zhao_id + '）');
        console.log('[zhao_后台修改]', zhao_entity.label, 'id=', zhao_id, '字段=', Object.keys(zhao_data).join(','));
        zhao_res.json({ code: 0, msg: zhao_entity.label + '修改成功', data: { zhao_id: zhao_id } });
    } catch (zhao_err) {
        console.error('[zhao_后台修改] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_fail(zhao_res, '修改失败：' + zhao_err.message);
    }
};

// ===================== 删除实体 =====================
// DELETE /api/zhao/admin/:entity/:id
exports.zhao_delete = async function (zhao_req, zhao_res) {
    try {
        const zhao_entity = zhao_getEntity(zhao_req.params.zhao_entity);
        if (!zhao_entity) return zhao_fail(zhao_res, '管理实体不存在');
        const zhao_id = parseInt(zhao_req.params.zhao_id, 10);
        if (!zhao_id || zhao_id < 1) return zhao_fail(zhao_res, 'ID 不合法');

        // 用户实体：不允许删除自己 & 至少保留一名管理员
        if (zhao_req.params.zhao_entity === 'users') {
            if (zhao_req.zhao_user && zhao_req.zhao_user.zhao_id === zhao_id) {
                return zhao_fail(zhao_res, '不能删除当前登录的账号');
            }
            const [zhao_rows] = await zhao_pool.query(
                'SELECT zhao_role FROM zhao_users WHERE zhao_id = ? LIMIT 1', [zhao_id]
            );
            if (zhao_rows.length === 0) return zhao_fail(zhao_res, '用户不存在（id=' + zhao_id + '）');
            if (zhao_rows[0].zhao_role === '管理员') {
                const [zhao_adminCnt] = await zhao_pool.query(
                    "SELECT COUNT(*) AS n FROM zhao_users WHERE zhao_role = '管理员'"
                );
                if (zhao_adminCnt[0].n <= 1) return zhao_fail(zhao_res, '系统至少需要保留一名管理员');
            }
        }

        const [zhao_result] = await zhao_pool.query(
            'DELETE FROM ' + zhao_entity.table + ' WHERE zhao_id = ?', [zhao_id]
        );
        if (zhao_result.affectedRows === 0) return zhao_fail(zhao_res, zhao_entity.label + '不存在（id=' + zhao_id + '）');
        console.log('[zhao_后台删除]', zhao_entity.label, 'id=', zhao_id, '成功');
        zhao_res.json({ code: 0, msg: zhao_entity.label + '删除成功', data: { zhao_id: zhao_id } });
    } catch (zhao_err) {
        console.error('[zhao_后台删除] 失败：', zhao_err.code || '', zhao_err.message);
        zhao_fail(zhao_res, '删除失败：' + zhao_err.message);
    }
};

/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-16 | 大模型：DeepSeek-V4.1-Flash
 * 功能：商业评论分析控制器 —— 上传 Excel（若干条商业评论），批量调用 LLM 逐条判断
 *       好评/中评/差评并给出评分、理由与精选标记（LLM 返回固定格式 JSON），
 *       结果写入 MySQL 供前端绘制饼图与展示精选评论。
 *       发送给 LLM 的提示词与 LLM 返回的数据均在服务端控制台输出。
 */
const zhao_pool = require('../config/zhao_db');
const zhao_fs = require('fs');
const zhao_path = require('path');
const zhao_multer = require('multer');
const zhao_XLSX = require('xlsx');

// ==================== LLM 接口配置（硅基流动 SiliconFlow） ====================
const ZHAO_LLM_URL = 'https://api.siliconflow.cn/v1/chat/completions';
const ZHAO_LLM_KEY = 'sk-vneanpalevthdtvdquuwltrdyantnubrdjsamumukvgkpgwp';
const ZHAO_LLM_MODEL = 'deepseek-ai/DeepSeek-V4-Flash';

// ==================== multer 配置（仅允许 Excel，最大 5MB） ====================
const ZHAO_UPLOAD_DIR = zhao_path.join(__dirname, '..', 'uploads');
if (!zhao_fs.existsSync(ZHAO_UPLOAD_DIR)) zhao_fs.mkdirSync(ZHAO_UPLOAD_DIR, { recursive: true });

const zhao_storage = zhao_multer.diskStorage({
    destination: function (zhao_req, zhao_file, zhao_cb) { zhao_cb(null, ZHAO_UPLOAD_DIR); },
    filename: function (zhao_req, zhao_file, zhao_cb) {
        const zhao_name = Buffer.from(zhao_file.originalname, 'latin1').toString('utf8');
        zhao_cb(null, Date.now() + '_' + zhao_name);
    }
});

const zhao_upload = zhao_multer({
    storage: zhao_storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (zhao_req, zhao_file, zhao_cb) {
        const zhao_ext = zhao_path.extname(zhao_file.originalname).toLowerCase();
        if (zhao_ext === '.xlsx' || zhao_ext === '.xls') {
            zhao_cb(null, true);
        } else {
            zhao_cb(new Error('仅支持上传 .xlsx 或 .xls Excel 文件'));
        }
    }
});

// ==================== Excel 解析：提取评论列表 ====================
function zhao_parse_comments(zhao_buffer) {
    const zhao_wb = zhao_XLSX.read(zhao_buffer, { type: 'buffer' });
    const zhao_ws = zhao_wb.Sheets[zhao_wb.SheetNames[0]];
    const zhao_rows = zhao_XLSX.utils.sheet_to_json(zhao_ws, { header: 1, defval: '' });
    if (!zhao_rows.length) return [];

    // 定位"评论内容"列：优先按表头匹配，否则取文本最长的列
    let zhao_col = -1;
    const zhao_header = zhao_rows[0].map(function (zhao_v) { return String(zhao_v); });
    for (let zhao_i = 0; zhao_i < zhao_header.length; zhao_i++) {
        if (zhao_header[zhao_i].indexOf('评论') !== -1 && zhao_header[zhao_i].indexOf('序') === -1) {
            zhao_col = zhao_i;
            break;
        }
    }
    const zhao_startRow = zhao_col >= 0 ? 1 : 0;
    if (zhao_col < 0) {
        // 没有表头时，取每列平均文本长度最长的一列
        let zhao_bestLen = -1;
        for (let zhao_c = 0; zhao_c < (zhao_rows[0].length || 1); zhao_c++) {
            let zhao_sum = 0, zhao_cnt = 0;
            for (let zhao_r = zhao_startRow; zhao_r < zhao_rows.length; zhao_r++) {
                const zhao_v = String(zhao_rows[zhao_r][zhao_c] || '').trim();
                zhao_sum += zhao_v.length; zhao_cnt += zhao_v ? 1 : 0;
            }
            const zhao_avg = zhao_cnt ? zhao_sum / zhao_cnt : 0;
            if (zhao_avg > zhao_bestLen) { zhao_bestLen = zhao_avg; zhao_col = zhao_c; }
        }
    }

    const zhao_list = [];
    for (let zhao_r = zhao_startRow; zhao_r < zhao_rows.length; zhao_r++) {
        const zhao_text = String(zhao_rows[zhao_r][zhao_col] || '').trim();
        if (zhao_text && zhao_text !== '评论内容') {
            zhao_list.push(zhao_text.slice(0, 400));
        }
    }
    return zhao_list;
}

// ==================== LLM 返回内容 → JSON（容错解析） ====================
function zhao_extract_json(zhao_text) {
    let zhao_t = String(zhao_text || '').trim();
    zhao_t = zhao_t.replace(/```json/gi, '').replace(/```/g, '');
    const zhao_start = zhao_t.indexOf('{');
    const zhao_end = zhao_t.lastIndexOf('}');
    if (zhao_start === -1 || zhao_end === -1 || zhao_end <= zhao_start) {
        throw new Error('LLM 未返回合法 JSON');
    }
    return JSON.parse(zhao_t.slice(zhao_start, zhao_end + 1));
}

// ==================== 调用 LLM 对一批评论（≤10条）做情感判断 ====================
async function zhao_call_llm(zhao_comments) {
    const zhao_input = zhao_comments.map(function (zhao_c, zhao_i) {
        return { id: zhao_i + 1, content: zhao_c };
    });

    const zhao_messages = [
        {
            role: 'system',
            content:
                '你是商业评论情感分析助手。请对用户给出的每条商业评论逐条判断，只输出 JSON，不要输出任何其他文字。' +
                '输出 JSON 格式固定为：{"results":[{"id":评论序号,"level":"好评|中评|差评","score":1到10的整数评分,"reason":"30字以内的判断理由","featured":true或false}]}。' +
                '判断标准：明确赞扬或强烈满意为好评(7-10分)，总体认可但有明显不足或态度中立为中评(4-6分)，明显不满、投诉、批评为差评(1-3分)。' +
                'featured 仅对信息量大、具体典型、对商家最有参考价值的评论标记 true（约占总数 20%），其余为 false。'
        },
        {
            role: 'user',
            content: '请分析以下 ' + zhao_input.length + ' 条商业评论：\n' + JSON.stringify(zhao_input, null, 2)
        }
    ];

    // 发送给 LLM 的提示词输出到控制台
    console.log('[zhao_评论分析] ===== 发送给LLM的提示词（本批 ' + zhao_input.length + ' 条） =====');
    console.log(JSON.stringify(zhao_messages, null, 2));

    const zhao_apiRes = await fetch(ZHAO_LLM_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + ZHAO_LLM_KEY
        },
        body: JSON.stringify({ model: ZHAO_LLM_MODEL, messages: zhao_messages, temperature: 0.2 })
    });
    const zhao_llmData = await zhao_apiRes.json();

    // LLM 返回的数据输出到控制台
    console.log('[zhao_评论分析] ===== LLM返回的数据 =====');
    console.log(JSON.stringify(zhao_llmData, null, 2));

    if (!zhao_apiRes.ok) {
        throw new Error('LLM接口返回异常 HTTP ' + zhao_apiRes.status);
    }

    const zhao_content = zhao_llmData.choices && zhao_llmData.choices[0] && zhao_llmData.choices[0].message && zhao_llmData.choices[0].message.content;
    return {
        zhao_results: zhao_extract_json(zhao_content).results || [],
        // 原始交互数据（带回答复给前端，供浏览器控制台打印）
        zhao_prompt: zhao_messages,
        zhao_raw: zhao_llmData
    };
}

// ==================== GET /api/zhao/review/template 下载 Excel 模板 ====================
exports.zhao_template = function (zhao_req, zhao_res) {
    try {
        const zhao_aoa = [
            ['序号', '评论内容'],
            [1, '示例：故宫文创店的千里江山折扇太精美了，做工细致，送礼特别有面子！'],
            [2, '示例：包装挺精致，不过发货等了一周才收到，等得有点久。'],
            [3, '']
        ];
        const zhao_ws = zhao_XLSX.utils.aoa_to_sheet(zhao_aoa);
        zhao_ws['!cols'] = [{ wch: 8 }, { wch: 60 }];
        const zhao_wb = zhao_XLSX.utils.book_new();
        zhao_XLSX.utils.book_append_sheet(zhao_wb, zhao_ws, '商业评论');
        const zhao_buf = zhao_XLSX.write(zhao_wb, { type: 'buffer', bookType: 'xlsx' });

        const zhao_filename = encodeURIComponent('商业评论上传模板.xlsx');
        zhao_res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        zhao_res.setHeader('Content-Disposition', "attachment; filename=zhao_review_template.xlsx; filename*=UTF-8''" + zhao_filename);
        console.log('[zhao_评论分析] 模板下载成功');
        zhao_res.send(zhao_buf);
    } catch (zhao_err) {
        console.error('[zhao_评论分析] 模板生成失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '模板生成失败：' + zhao_err.message, data: null });
    }
};

// ==================== POST /api/zhao/review/upload 上传 Excel 并 LLM 评价 ====================
exports.zhao_uploadReviews = [
    zhao_upload.single('zhao_file'),
    async function (zhao_req, zhao_res) {
        let zhao_filePath = '';
        try {
            if (!zhao_req.file) {
                return zhao_res.json({ code: 1, msg: '上传失败：请选择要上传的 Excel 文件（字段名 zhao_file）', data: null });
            }
            const zhao_originName = Buffer.from(zhao_req.file.originalname, 'latin1').toString('utf8');
            zhao_filePath = zhao_req.file.path;

            // 1. 解析 Excel 提取评论
            const zhao_comments = zhao_parse_comments(zhao_fs.readFileSync(zhao_filePath));
            if (!zhao_comments.length) {
                zhao_fs.unlinkSync(zhao_filePath);
                return zhao_res.json({ code: 1, msg: '解析失败：Excel 中没有提取到评论内容（请参考模板格式）', data: null });
            }
            if (zhao_comments.length > 100) {
                zhao_comments = zhao_comments.slice(0, 100);
            }
            console.log('[zhao_评论分析] 文件解析成功：' + zhao_originName + '，共 ' + zhao_comments.length + ' 条评论');

            // 2. 分批（每批最多10条）调用 LLM 评价，并收集原始交互数据供浏览器控制台打印
            const zhao_allResults = [];
            const zhao_prompts = [];
            const zhao_raws = [];
            for (let zhao_i = 0; zhao_i < zhao_comments.length; zhao_i += 10) {
                const zhao_batch = zhao_comments.slice(zhao_i, zhao_i + 10);
                const zhao_call = await zhao_call_llm(zhao_batch);
                zhao_prompts.push(zhao_call.zhao_prompt);
                zhao_raws.push(zhao_call.zhao_raw);
                const zhao_results = zhao_call.zhao_results;
                for (let zhao_j = 0; zhao_j < zhao_batch.length; zhao_j++) {
                    const zhao_r = zhao_results[zhao_j] || {};
                    const zhao_level = ['好评', '中评', '差评'].indexOf(zhao_r.level) !== -1 ? zhao_r.level : '中评';
                    const zhao_score = parseInt(zhao_r.score, 10);
                    zhao_allResults.push({
                        zhao_seq: zhao_i + zhao_j + 1,
                        zhao_content: zhao_batch[zhao_j],
                        zhao_level: zhao_level,
                        zhao_score: Number.isInteger(zhao_score) ? Math.min(10, Math.max(1, zhao_score)) : 5,
                        zhao_reason: String(zhao_r.reason || ''),
                        zhao_featured: zhao_r.featured === true
                    });
                }
            }

            // 3. 统计并入库
            const zhao_good = zhao_allResults.filter(function (zhao_r) { return zhao_r.zhao_level === '好评'; }).length;
            const zhao_mid = zhao_allResults.filter(function (zhao_r) { return zhao_r.zhao_level === '中评'; }).length;
            const zhao_bad = zhao_allResults.filter(function (zhao_r) { return zhao_r.zhao_level === '差评'; }).length;

            const [zhao_r] = await zhao_pool.query(
                'INSERT INTO zhao_review_batches (zhao_name, zhao_total, zhao_good, zhao_mid, zhao_bad, zhao_created_at) VALUES (?, ?, ?, ?, ?, NOW())',
                [zhao_originName, zhao_allResults.length, zhao_good, zhao_mid, zhao_bad]
            );
            const zhao_batchId = zhao_r.insertId;
            for (const zhao_item of zhao_allResults) {
                await zhao_pool.query(
                    'INSERT INTO zhao_review_items (zhao_batch_id, zhao_seq, zhao_content, zhao_level, zhao_score, zhao_reason, zhao_featured) VALUES (?, ?, ?, ?, ?, ?, ?)',
                    [zhao_batchId, zhao_item.zhao_seq, zhao_item.zhao_content, zhao_item.zhao_level, zhao_item.zhao_score, zhao_item.zhao_reason, zhao_item.zhao_featured ? 1 : 0]
                );
            }

            // 删除磁盘临时文件
            try { zhao_fs.unlinkSync(zhao_filePath); } catch (zhao_e) { /* 忽略 */ }

            console.log('[zhao_评论分析] 评价完成并入库：批次 ' + zhao_batchId + '（好评 ' + zhao_good + ' / 中评 ' + zhao_mid + ' / 差评 ' + zhao_bad + '）');
            zhao_res.json({
                code: 0,
                msg: '评价完成：共 ' + zhao_allResults.length + ' 条（好评 ' + zhao_good + '、中评 ' + zhao_mid + '、差评 ' + zhao_bad + '）',
                data: {
                    batch: { zhao_id: zhao_batchId, zhao_name: zhao_originName, zhao_total: zhao_allResults.length, zhao_good: zhao_good, zhao_mid: zhao_mid, zhao_bad: zhao_bad },
                    items: zhao_allResults,
                    // LLM 原始交互数据（每批一条），供浏览器控制台打印
                    zhao_llm_prompts: zhao_prompts,
                    zhao_llm_raws: zhao_raws
                }
            });
        } catch (zhao_err) {
            console.error('[zhao_评论分析] 上传评价失败：', zhao_err.message);
            if (zhao_filePath) { try { zhao_fs.unlinkSync(zhao_filePath); } catch (zhao_e) { /* 忽略 */ } }
            zhao_res.json({ code: 1, msg: '上传评价失败：' + zhao_err.message, data: null });
        }
    }
];

// ==================== GET /api/zhao/review/batches 历史批次列表 ====================
exports.zhao_listBatches = async function (zhao_req, zhao_res) {
    try {
        const [zhao_rows] = await zhao_pool.query(
            'SELECT zhao_id, zhao_name, zhao_total, zhao_good, zhao_mid, zhao_bad, zhao_created_at FROM zhao_review_batches ORDER BY zhao_id DESC'
        );
        console.log('[zhao_评论分析] 批次列表查询成功，共 ' + zhao_rows.length + ' 批');
        zhao_res.json({
            code: 0,
            msg: '批次列表获取成功，共 ' + zhao_rows.length + ' 批',
            data: { total: zhao_rows.length, list: zhao_rows }
        });
    } catch (zhao_err) {
        console.error('[zhao_评论分析] 批次列表查询失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '批次列表获取失败：' + zhao_err.message, data: null });
    }
};

// ==================== GET /api/zhao/review/batches/:zhao_id 批次详情 ====================
exports.zhao_batchDetail = async function (zhao_req, zhao_res) {
    try {
        const zhao_id = parseInt(zhao_req.params.zhao_id, 10);
        if (!Number.isInteger(zhao_id)) {
            return zhao_res.json({ code: 1, msg: '查询失败：批次ID不合法', data: null });
        }
        const [zhao_batches] = await zhao_pool.query(
            'SELECT zhao_id, zhao_name, zhao_total, zhao_good, zhao_mid, zhao_bad, zhao_created_at FROM zhao_review_batches WHERE zhao_id = ?',
            [zhao_id]
        );
        if (!zhao_batches.length) {
            return zhao_res.json({ code: 1, msg: '查询失败：批次不存在', data: null });
        }
        const [zhao_items] = await zhao_pool.query(
            'SELECT zhao_seq, zhao_content, zhao_level, zhao_score, zhao_reason, zhao_featured FROM zhao_review_items WHERE zhao_batch_id = ? ORDER BY zhao_seq ASC',
            [zhao_id]
        );
        console.log('[zhao_评论分析] 批次 ' + zhao_id + ' 详情查询成功，共 ' + zhao_items.length + ' 条');
        zhao_res.json({
            code: 0,
            msg: '批次详情获取成功',
            data: { batch: zhao_batches[0], items: zhao_items }
        });
    } catch (zhao_err) {
        console.error('[zhao_评论分析] 批次详情查询失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '批次详情获取失败：' + zhao_err.message, data: null });
    }
};

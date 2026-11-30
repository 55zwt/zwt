/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-16 | 大模型：Qwen/Qwen3-VL-8B-Instruct（自选题目：识图功能）
 * 功能：上传图片返回图片内容（LLM 识图）—— multer 接收本地图片，
 *       转为 base64 后随多模态消息调用硅基流动 VL 模型，返回图片内容描述并写入 MySQL。
 *       发送给 LLM 的提示词与 LLM 返回的数据均在服务端控制台输出（base64 数据截断显示）。
 */
const zhao_pool = require('../config/zhao_db');
const zhao_fs = require('fs');
const zhao_path = require('path');
const zhao_multer = require('multer');

// ==================== LLM 接口配置（硅基流动 SiliconFlow，多模态识图模型） ====================
const ZHAO_LLM_URL = 'https://api.siliconflow.cn/v1/chat/completions';
const ZHAO_LLM_KEY = 'sk-vneanpalevthdtvdquuwltrdyantnubrdjsamumukvgkpgwp';
const ZHAO_VL_MODEL = 'Qwen/Qwen3-VL-8B-Instruct';

// ==================== multer 配置（磁盘存储，仅允许图片，最大 5MB） ====================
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
        if (['.jpg', '.jpeg', '.png', '.webp'].indexOf(zhao_ext) !== -1) {
            zhao_cb(null, true);
        } else {
            zhao_cb(new Error('仅支持上传 .jpg / .jpeg / .png / .webp 图片文件'));
        }
    }
});

// ==================== POST /api/zhao/vision/upload 上传图片并识图 ====================
exports.zhao_uploadImage = [
    zhao_upload.single('zhao_image'),
    async function (zhao_req, zhao_res) {
        let zhao_filePath = '';
        try {
            if (!zhao_req.file) {
                return zhao_res.json({ code: 1, msg: '识图失败：请选择要上传的图片（字段名 zhao_image）', data: null });
            }
            const zhao_originName = Buffer.from(zhao_req.file.originalname, 'latin1').toString('utf8');
            zhao_filePath = zhao_req.file.path;
            const zhao_size = zhao_req.file.size;

            // 图片转 base64 data URL
            const zhao_base64 = zhao_fs.readFileSync(zhao_filePath).toString('base64');
            const zhao_mime = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }[zhao_path.extname(zhao_originName).toLowerCase()] || 'image/jpeg';

            // 1. 组装多模态提示词
            const zhao_messages = [
                {
                    role: 'user',
                    content: [
                        { type: 'image_url', image_url: { url: 'data:' + zhao_mime + ';base64,' + zhao_base64 } },
                        { type: 'text', text: '请详细描述这张图片的内容，包括场景、主体、物体、颜色、画面中的文字信息等，使用中文回答，条理清晰。' }
                    ]
                }
            ];

            // 发送给 LLM 的提示词输出到控制台（base64 图片数据太长，截断显示）
            const zhao_promptForLog = JSON.parse(JSON.stringify(zhao_messages));
            const zhao_imgLen = zhao_base64.length;
            zhao_promptForLog[0].content[0].image_url.url = '[base64 图片数据，共 ' + zhao_imgLen + ' 字符，已截断]';
            console.log('[zhao_识图] ===== 发送给LLM的提示词 =====');
            console.log(JSON.stringify(zhao_promptForLog, null, 2));

            // 2. 调用 VL 识图模型
            const zhao_apiRes = await fetch(ZHAO_LLM_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': 'Bearer ' + ZHAO_LLM_KEY
                },
                body: JSON.stringify({ model: ZHAO_VL_MODEL, messages: zhao_messages })
            });
            const zhao_llmData = await zhao_apiRes.json();

            // LLM 返回的数据输出到控制台
            console.log('[zhao_识图] ===== LLM返回的数据 =====');
            console.log(JSON.stringify(zhao_llmData, null, 2));

            if (!zhao_apiRes.ok) {
                throw new Error('LLM接口返回异常 HTTP ' + zhao_apiRes.status + '：' + (zhao_llmData.message || ''));
            }

            const zhao_result = (zhao_llmData.choices && zhao_llmData.choices[0] && zhao_llmData.choices[0].message && zhao_llmData.choices[0].message.content) || '（LLM未返回内容）';

            // 3. 入库
            const [zhao_r] = await zhao_pool.query(
                'INSERT INTO zhao_vision_records (zhao_name, zhao_size, zhao_model, zhao_result, zhao_path, zhao_created_at) VALUES (?, ?, ?, ?, ?, NOW())',
                [zhao_originName, zhao_size, ZHAO_VL_MODEL, zhao_result, zhao_path.relative(zhao_path.join(__dirname, '..'), zhao_filePath)]
            );

            console.log('[zhao_识图] 识图完成并入库：记录 ' + zhao_r.insertId + '（' + zhao_originName + '）');
            zhao_res.json({
                code: 0,
                msg: '识图成功：' + zhao_originName,
                data: {
                    record: { zhao_id: zhao_r.insertId, zhao_name: zhao_originName, zhao_size: zhao_size, zhao_model: ZHAO_VL_MODEL },
                    result: zhao_result,
                    // LLM 原始交互数据（提示词 base64 已截断），供浏览器控制台打印
                    zhao_llm_prompt: zhao_promptForLog,
                    zhao_llm_raw: zhao_llmData
                }
            });
        } catch (zhao_err) {
            console.error('[zhao_识图] 识图失败：', zhao_err.message);
            if (zhao_filePath) { try { zhao_fs.unlinkSync(zhao_filePath); } catch (zhao_e) { /* 忽略 */ } }
            zhao_res.json({ code: 1, msg: '识图失败：' + zhao_err.message, data: null });
        }
    }
];

// ==================== GET /api/zhao/vision/records 识图历史记录列表 ====================
exports.zhao_listRecords = async function (zhao_req, zhao_res) {
    try {
        const [zhao_rows] = await zhao_pool.query(
            'SELECT zhao_id, zhao_name, zhao_size, zhao_model, zhao_result, zhao_created_at FROM zhao_vision_records ORDER BY zhao_id DESC'
        );
        console.log('[zhao_识图] 识图记录列表查询成功，共 ' + zhao_rows.length + ' 条');
        zhao_res.json({
            code: 0,
            msg: '识图记录获取成功，共 ' + zhao_rows.length + ' 条',
            data: { total: zhao_rows.length, list: zhao_rows }
        });
    } catch (zhao_err) {
        console.error('[zhao_识图] 记录列表查询失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '识图记录获取失败：' + zhao_err.message, data: null });
    }
};

// ==================== DELETE /api/zhao/vision/records/:zhao_id 删除识图记录 ====================
exports.zhao_deleteRecord = async function (zhao_req, zhao_res) {
    try {
        const zhao_id = parseInt(zhao_req.params.zhao_id, 10);
        if (!Number.isInteger(zhao_id)) {
            return zhao_res.json({ code: 1, msg: '删除失败：记录ID不合法', data: null });
        }
        const [zhao_rows] = await zhao_pool.query('SELECT zhao_id, zhao_name, zhao_path FROM zhao_vision_records WHERE zhao_id = ?', [zhao_id]);
        if (!zhao_rows.length) {
            return zhao_res.json({ code: 1, msg: '删除失败：记录不存在', data: null });
        }
        await zhao_pool.query('DELETE FROM zhao_vision_records WHERE zhao_id = ?', [zhao_id]);
        if (zhao_rows[0].zhao_path) {
            try { zhao_fs.unlinkSync(zhao_path.join(__dirname, '..', zhao_rows[0].zhao_path)); } catch (zhao_e) { /* 忽略 */ }
        }
        console.log('[zhao_识图] 删除识图记录成功：' + zhao_rows[0].zhao_name);
        zhao_res.json({ code: 0, msg: '删除成功：' + zhao_rows[0].zhao_name, data: { zhao_id: zhao_id } });
    } catch (zhao_err) {
        console.error('[zhao_识图] 删除失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '删除失败：' + zhao_err.message, data: null });
    }
};

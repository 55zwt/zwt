/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-16 | 大模型：Qwen/Qwen3-ASR-1.7B（自选题目：语音识别）
 * 功能：上传语音文件返回识别文本（LLM ASR）—— multer 接收本地音频，
 *       转发至硅基流动 /v1/audio/transcriptions 接口（OpenAI 兼容 multipart），
 *       返回识别文本、语种与时长并写入 MySQL。
 *       发送给 LLM 的请求数据与 LLM 返回的数据均在服务端控制台输出。
 */
const zhao_pool = require('../config/zhao_db');
const zhao_fs = require('fs');
const zhao_path = require('path');
const zhao_multer = require('multer');

// ==================== ASR 接口配置（硅基流动 SiliconFlow 语音识别） ====================
const ZHAO_ASR_URL = 'https://api.siliconflow.cn/v1/audio/transcriptions';
const ZHAO_LLM_KEY = 'sk-vneanpalevthdtvdquuwltrdyantnubrdjsamumukvgkpgwp';
const ZHAO_ASR_MODEL = 'Qwen/Qwen3-ASR-1.7B';

// 音频扩展名 → MIME 映射
const ZHAO_MIME = {
    '.mp3': 'audio/mpeg',
    '.wav': 'audio/wav',
    '.m4a': 'audio/mp4',
    '.webm': 'audio/webm',
    '.ogg': 'audio/ogg',
    '.flac': 'audio/flac',
    '.amr': 'audio/amr'
};

// ==================== multer 配置（磁盘存储，仅允许音频，最大 10MB） ====================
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
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: function (zhao_req, zhao_file, zhao_cb) {
        const zhao_ext = zhao_path.extname(zhao_file.originalname).toLowerCase();
        if (ZHAO_MIME[zhao_ext]) {
            zhao_cb(null, true);
        } else {
            zhao_cb(new Error('仅支持上传 .mp3 / .wav / .m4a / .webm / .ogg / .flac / .amr 音频文件'));
        }
    }
});

// ==================== POST /api/zhao/voice/upload 上传语音并识别 ====================
exports.zhao_uploadVoice = [
    zhao_upload.single('zhao_audio'),
    async function (zhao_req, zhao_res) {
        let zhao_filePath = '';
        try {
            if (!zhao_req.file) {
                return zhao_res.json({ code: 1, msg: '识别失败：请选择要上传的音频文件（字段名 zhao_audio）', data: null });
            }
            const zhao_originName = Buffer.from(zhao_req.file.originalname, 'latin1').toString('utf8');
            zhao_filePath = zhao_req.file.path;
            const zhao_size = zhao_req.file.size;
            const zhao_ext = zhao_path.extname(zhao_originName).toLowerCase();
            const zhao_mime = ZHAO_MIME[zhao_ext] || 'audio/wav';

            // 1. 组装 multipart 请求（OpenAI 兼容音频转写接口）
            const zhao_form = new FormData();
            zhao_form.append('model', ZHAO_ASR_MODEL);
            zhao_form.append('file', new Blob([zhao_fs.readFileSync(zhao_filePath)], { type: zhao_mime }), zhao_originName);

            // 发送给 LLM 的请求数据输出到控制台（音频为二进制，仅打印元信息）
            console.log('[zhao_语音识别] ===== 发送给LLM的请求数据 =====');
            console.log(JSON.stringify({
                url: ZHAO_ASR_URL,
                method: 'POST',
                model: ZHAO_ASR_MODEL,
                file: zhao_originName,
                mime: zhao_mime,
                size: zhao_size + ' 字节'
            }, null, 2));

            // 2. 调用 ASR 接口
            const zhao_apiRes = await fetch(ZHAO_ASR_URL, {
                method: 'POST',
                headers: { 'Authorization': 'Bearer ' + ZHAO_LLM_KEY },
                body: zhao_form
            });
            const zhao_asrData = await zhao_apiRes.json();

            // LLM 返回的数据输出到控制台
            console.log('[zhao_语音识别] ===== LLM返回的数据 =====');
            console.log(JSON.stringify(zhao_asrData, null, 2));

            if (!zhao_apiRes.ok) {
                throw new Error('ASR接口返回异常 HTTP ' + zhao_apiRes.status + '：' + (zhao_asrData.message || ''));
            }

            const zhao_text = zhao_asrData.text || '（模型未返回识别文本）';
            const zhao_duration = (zhao_asrData.usage && zhao_asrData.usage.seconds) ? zhao_asrData.usage.seconds : 0;
            const zhao_language = zhao_asrData.language || '';

            // 3. 入库
            const [zhao_r] = await zhao_pool.query(
                'INSERT INTO zhao_voice_records (zhao_name, zhao_size, zhao_model, zhao_duration, zhao_language, zhao_text, zhao_path, zhao_created_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())',
                [zhao_originName, zhao_size, ZHAO_ASR_MODEL, zhao_duration, zhao_language, zhao_text, zhao_path.relative(zhao_path.join(__dirname, '..'), zhao_filePath)]
            );

            console.log('[zhao_语音识别] 识别完成并入库：记录 ' + zhao_r.insertId + '（' + zhao_originName + '，' + zhao_duration + ' 秒）');
            zhao_res.json({
                code: 0,
                msg: '语音识别成功：' + zhao_originName,
                data: {
                    record: {
                        zhao_id: zhao_r.insertId,
                        zhao_name: zhao_originName,
                        zhao_size: zhao_size,
                        zhao_model: ZHAO_ASR_MODEL,
                        zhao_duration: zhao_duration,
                        zhao_language: zhao_language
                    },
                    result: zhao_text,
                    // LLM 原始返回数据，供浏览器控制台打印
                    zhao_llm_raw: zhao_asrData
                }
            });
        } catch (zhao_err) {
            console.error('[zhao_语音识别] 识别失败：', zhao_err.message);
            if (zhao_filePath) { try { zhao_fs.unlinkSync(zhao_filePath); } catch (zhao_e) { /* 忽略 */ } }
            zhao_res.json({ code: 1, msg: '语音识别失败：' + zhao_err.message, data: null });
        }
    }
];

// ==================== GET /api/zhao/voice/records 语音识别记录列表 ====================
exports.zhao_listRecords = async function (zhao_req, zhao_res) {
    try {
        const [zhao_rows] = await zhao_pool.query(
            'SELECT zhao_id, zhao_name, zhao_size, zhao_model, zhao_duration, zhao_language, zhao_text, zhao_created_at FROM zhao_voice_records ORDER BY zhao_id DESC'
        );
        console.log('[zhao_语音识别] 识别记录列表查询成功，共 ' + zhao_rows.length + ' 条');
        zhao_res.json({
            code: 0,
            msg: '语音识别记录获取成功，共 ' + zhao_rows.length + ' 条',
            data: { total: zhao_rows.length, list: zhao_rows }
        });
    } catch (zhao_err) {
        console.error('[zhao_语音识别] 记录列表查询失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '语音识别记录获取失败：' + zhao_err.message, data: null });
    }
};

// ==================== DELETE /api/zhao/voice/records/:zhao_id 删除记录 ====================
exports.zhao_deleteRecord = async function (zhao_req, zhao_res) {
    try {
        const zhao_id = parseInt(zhao_req.params.zhao_id, 10);
        if (!Number.isInteger(zhao_id)) {
            return zhao_res.json({ code: 1, msg: '删除失败：记录ID不合法', data: null });
        }
        const [zhao_rows] = await zhao_pool.query('SELECT zhao_id, zhao_name, zhao_path FROM zhao_voice_records WHERE zhao_id = ?', [zhao_id]);
        if (!zhao_rows.length) {
            return zhao_res.json({ code: 1, msg: '删除失败：记录不存在', data: null });
        }
        await zhao_pool.query('DELETE FROM zhao_voice_records WHERE zhao_id = ?', [zhao_id]);
        if (zhao_rows[0].zhao_path) {
            try { zhao_fs.unlinkSync(zhao_path.join(__dirname, '..', zhao_rows[0].zhao_path)); } catch (zhao_e) { /* 忽略 */ }
        }
        console.log('[zhao_语音识别] 删除识别记录成功：' + zhao_rows[0].zhao_name);
        zhao_res.json({ code: 0, msg: '删除成功：' + zhao_rows[0].zhao_name, data: { zhao_id: zhao_id } });
    } catch (zhao_err) {
        console.error('[zhao_语音识别] 删除失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '删除失败：' + zhao_err.message, data: null });
    }
};

/**
 * 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-12 | 大模型：DeepSeek-V4.1-Flash
 * 功能：知识库（RAG）控制器 —— 文件上传/解析/入库、文件列表、删除文件，
 *       以及基于知识库检索（关键词分块召回）+ LLM 的自动客服问答。
 *       发送给 LLM 的提示词与 LLM 返回的数据均在服务端控制台输出。
 */
const zhao_pool = require('../config/zhao_db');
const zhao_fs = require('fs');
const zhao_path = require('path');
const zhao_multer = require('multer');
const { PDFParse } = require('pdf-parse');

// ==================== LLM 接口配置（硅基流动 SiliconFlow） ====================
const ZHAO_LLM_URL = 'https://api.siliconflow.cn/v1/chat/completions';
const ZHAO_LLM_KEY = 'sk-vneanpalevthdtvdquuwltrdyantnubrdjsamumukvgkpgwp';
const ZHAO_LLM_MODEL = 'deepseek-ai/DeepSeek-V4-Flash';

// ==================== multer 配置（磁盘存储，仅允许 txt/pdf，最大 5MB） ====================
const ZHAO_UPLOAD_DIR = zhao_path.join(__dirname, '..', 'uploads');
if (!zhao_fs.existsSync(ZHAO_UPLOAD_DIR)) zhao_fs.mkdirSync(ZHAO_UPLOAD_DIR, { recursive: true });

const zhao_storage = zhao_multer.diskStorage({
    destination: function (zhao_req, zhao_file, zhao_cb) {
        zhao_cb(null, ZHAO_UPLOAD_DIR);
    },
    filename: function (zhao_req, zhao_file, zhao_cb) {
        // 中文文件名经 multipart 传输可能是 latin1 编码，统一还原为 utf8
        let zhao_name = Buffer.from(zhao_file.originalname, 'latin1').toString('utf8');
        // 加时间戳前缀避免重名覆盖
        zhao_cb(null, Date.now() + '_' + zhao_name);
    }
});

const zhao_upload = zhao_multer({
    storage: zhao_storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: function (zhao_req, zhao_file, zhao_cb) {
        const zhao_ext = zhao_path.extname(zhao_file.originalname).toLowerCase();
        if (zhao_ext === '.txt' || zhao_ext === '.pdf') {
            zhao_cb(null, true);
        } else {
            zhao_cb(new Error('仅支持上传 .txt 或 .pdf 文件'));
        }
    }
});

// ==================== 文本分块 ====================
// 把全文按段落合并为约 350 字的分块，便于检索
function zhao_split_chunks(zhao_text) {
    const zhao_clean = String(zhao_text || '').replace(/\r/g, '').replace(/\n{2,}/g, '\n').trim();
    if (!zhao_clean) return [];
    const zhao_parts = [];
    let zhao_buf = '';
    const zhao_lines = zhao_clean.split('\n');
    for (const zhao_line of zhao_lines) {
        if ((zhao_buf + zhao_line).length > 350 && zhao_buf) {
            zhao_parts.push(zhao_buf.trim());
            zhao_buf = '';
        }
        zhao_buf += zhao_line + '\n';
    }
    if (zhao_buf.trim()) zhao_parts.push(zhao_buf.trim());
    return zhao_parts;
}

// ==================== 简易检索（中文二元词组匹配打分） ====================
// 提取问题中的所有连续二字词组，对每个分块统计命中数，取得分最高的前几个分块
function zhao_search_chunks(zhao_question, zhao_chunks, zhao_top) {
    const zhao_grams = [];
    const zhao_q = zhao_question.replace(/\s/g, '');
    for (let zhao_i = 0; zhao_i < zhao_q.length - 1; zhao_i++) {
        zhao_grams.push(zhao_q.slice(zhao_i, zhao_i + 2));
    }
    const zhao_result = zhao_chunks.map(function (zhao_c) {
        let zhao_score = 0;
        for (const zhao_g of zhao_grams) {
            if (zhao_c.zhao_content.indexOf(zhao_g) !== -1) zhao_score++;
        }
        return { zhao_content: zhao_c.zhao_content, zhao_name: zhao_c.zhao_name, zhao_score: zhao_score };
    }).filter(function (zhao_c) { return zhao_c.zhao_score > 0; })
      .sort(function (zhao_a, zhao_b) { return zhao_b.zhao_score - zhao_a.zhao_score; })
      .slice(0, zhao_top || 4);
    return zhao_result;
}

// ==================== POST /api/zhao/kb/upload 上传并解析文件 ====================
exports.zhao_uploadFile = [
    zhao_upload.single('zhao_file'),
    async function (zhao_req, zhao_res) {
        try {
            if (!zhao_req.file) {
                return zhao_res.json({ code: 1, msg: '上传失败：请选择要上传的文件（字段名 zhao_file）', data: null });
            }
            // 还原 utf8 文件名
            const zhao_originName = Buffer.from(zhao_req.file.originalname, 'latin1').toString('utf8');
            const zhao_ext = zhao_path.extname(zhao_originName).toLowerCase();
            const zhao_filePath = zhao_req.file.path;

            // 解析文件文本
            let zhao_text = '';
            if (zhao_ext === '.txt') {
                zhao_text = zhao_fs.readFileSync(zhao_filePath, 'utf8');
            } else {
                const zhao_parser = new PDFParse({ data: zhao_fs.readFileSync(zhao_filePath) });
                const zhao_pdf = await zhao_parser.getText();
                zhao_text = zhao_pdf.text || '';
                await zhao_parser.destroy();
            }

            const zhao_chunks = zhao_split_chunks(zhao_text);
            if (!zhao_chunks.length) {
                zhao_fs.unlinkSync(zhao_filePath);
                return zhao_res.json({ code: 1, msg: '解析失败：文件中没有可提取的文本内容', data: null });
            }

            // 入库：先存文件记录，再存分块
            const [zhao_r] = await zhao_pool.query(
                'INSERT INTO zhao_kb_files (zhao_name, zhao_type, zhao_size, zhao_chunk_count, zhao_path, zhao_created_at) VALUES (?, ?, ?, ?, ?, NOW())',
                [zhao_originName, zhao_ext.slice(1), zhao_req.file.size, zhao_chunks.length, zhao_path.relative(zhao_path.join(__dirname, '..'), zhao_filePath)]
            );
            const zhao_fileId = zhao_r.insertId;
            for (let zhao_i = 0; zhao_i < zhao_chunks.length; zhao_i++) {
                await zhao_pool.query(
                    'INSERT INTO zhao_kb_chunks (zhao_file_id, zhao_seq, zhao_content) VALUES (?, ?, ?)',
                    [zhao_fileId, zhao_i + 1, zhao_chunks[zhao_i]]
                );
            }

            console.log('[zhao_知识库] 文件入库成功：' + zhao_originName + '，分块 ' + zhao_chunks.length + ' 块');
            zhao_res.json({
                code: 0,
                msg: '上传解析成功：' + zhao_originName,
                data: {
                    zhao_id: zhao_fileId,
                    zhao_name: zhao_originName,
                    zhao_type: zhao_ext.slice(1),
                    zhao_size: zhao_req.file.size,
                    zhao_chunk_count: zhao_chunks.length
                }
            });
        } catch (zhao_err) {
            console.error('[zhao_知识库] 上传解析失败：', zhao_err.message);
            zhao_res.json({ code: 1, msg: '上传解析失败：' + zhao_err.message, data: null });
        }
    }
];

// ==================== GET /api/zhao/kb/files 文件列表 ====================
exports.zhao_listFiles = async function (zhao_req, zhao_res) {
    try {
        const [zhao_rows] = await zhao_pool.query(
            'SELECT zhao_id, zhao_name, zhao_type, zhao_size, zhao_chunk_count, zhao_created_at FROM zhao_kb_files ORDER BY zhao_id DESC'
        );
        console.log('[zhao_知识库] 查询文件列表成功，共 ' + zhao_rows.length + ' 个文件');
        zhao_res.json({
            code: 0,
            msg: '知识库文件获取成功，共 ' + zhao_rows.length + ' 个',
            data: {
                total: zhao_rows.length,
                api: zhao_req.protocol + '://' + zhao_req.get('host') + '/api/zhao/kb/files',
                list: zhao_rows
            }
        });
    } catch (zhao_err) {
        console.error('[zhao_知识库] 文件列表查询失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '知识库文件获取失败：' + zhao_err.message, data: null });
    }
};

// ==================== DELETE /api/zhao/kb/files/:zhao_id 删除文件 ====================
exports.zhao_deleteFile = async function (zhao_req, zhao_res) {
    try {
        const zhao_id = parseInt(zhao_req.params.zhao_id, 10);
        if (!Number.isInteger(zhao_id)) {
            return zhao_res.json({ code: 1, msg: '删除失败：文件ID不合法', data: null });
        }
        const [zhao_rows] = await zhao_pool.query('SELECT zhao_id, zhao_name, zhao_path FROM zhao_kb_files WHERE zhao_id = ?', [zhao_id]);
        if (!zhao_rows.length) {
            return zhao_res.json({ code: 1, msg: '删除失败：文件不存在', data: null });
        }
        await zhao_pool.query('DELETE FROM zhao_kb_files WHERE zhao_id = ?', [zhao_id]);
        // 删除磁盘文件（可能不存在，忽略错误）
        if (zhao_rows[0].zhao_path) {
            try { zhao_fs.unlinkSync(zhao_path.join(__dirname, '..', zhao_rows[0].zhao_path)); } catch (zhao_e) { /* 忽略 */ }
        }
        console.log('[zhao_知识库] 删除文件成功：' + zhao_rows[0].zhao_name);
        zhao_res.json({ code: 0, msg: '删除成功：' + zhao_rows[0].zhao_name, data: { zhao_id: zhao_id } });
    } catch (zhao_err) {
        console.error('[zhao_知识库] 删除失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '删除失败：' + zhao_err.message, data: null });
    }
};

// ==================== POST /api/zhao/kb/chat 基于知识库的客服问答 ====================
exports.zhao_chat = async function (zhao_req, zhao_res) {
    try {
        const zhao_question = String((zhao_req.body && zhao_req.body.question) || '').trim();
        if (!zhao_question) {
            return zhao_res.json({ code: 1, msg: '问答失败：question 不能为空', data: null });
        }

        // 1. 检索：从知识库分块表中召回与问题最相关的分块
        const [zhao_all] = await zhao_pool.query(
            'SELECT c.zhao_content, f.zhao_name FROM zhao_kb_chunks c LEFT JOIN zhao_kb_files f ON c.zhao_file_id = f.zhao_id'
        );
        const zhao_hits = zhao_search_chunks(zhao_question, zhao_all, 4);

        // 2. 组装提示词
        const zhao_context = zhao_hits.length
            ? zhao_hits.map(function (zhao_h, zhao_i) { return '【参考片段' + (zhao_i + 1) + '】（来源：' + (zhao_h.zhao_name || '未知文件') + '）' + zhao_h.zhao_content; }).join('\n\n')
            : '（知识库中没有检索到相关内容）';

        const zhao_messages = [
            {
                role: 'system',
                content:
                    '你是"故宫文旅宣传网站"的智能客服助手，请依据下面提供的知识库参考片段回答游客的问题。' +
                    '要求：只依据参考片段回答，片段中没有的信息不要编造，可礼貌告知游客暂无相关信息；回答简洁友好，使用中文。\n\n' +
                    '知识库参考片段：\n' + zhao_context
            },
            { role: 'user', content: zhao_question }
        ];

        // 3. 发送给 LLM 的提示词输出到控制台
        console.log('[zhao_客服] ===== 发送给LLM的提示词 =====');
        console.log(JSON.stringify(zhao_messages, null, 2));

        // 4. 调用 LLM 接口
        const zhao_apiRes = await fetch(ZHAO_LLM_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + ZHAO_LLM_KEY
            },
            body: JSON.stringify({ model: ZHAO_LLM_MODEL, messages: zhao_messages })
        });
        const zhao_llmData = await zhao_apiRes.json();

        // 5. LLM 返回的数据输出到控制台
        console.log('[zhao_客服] ===== LLM返回的数据 =====');
        console.log(JSON.stringify(zhao_llmData, null, 2));

        if (!zhao_apiRes.ok) {
            throw new Error('LLM接口返回异常 HTTP ' + zhao_apiRes.status);
        }

        const zhao_answer = (zhao_llmData.choices && zhao_llmData.choices[0] && zhao_llmData.choices[0].message && zhao_llmData.choices[0].message.content) || '（LLM未返回内容）';

        zhao_res.json({
            code: 0,
            msg: '问答成功',
            data: {
                question: zhao_question,
                answer: zhao_answer,
                sources: zhao_hits.map(function (zhao_h) { return zhao_h.zhao_name || '未知文件'; }),
                model: ZHAO_LLM_MODEL
            }
        });
    } catch (zhao_err) {
        console.error('[zhao_客服] 问答失败：', zhao_err.message);
        zhao_res.json({ code: 1, msg: '问答失败：' + zhao_err.message, data: null });
    }
};

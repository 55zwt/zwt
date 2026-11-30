//
// 姓名：赵婉彤 | 学号：24001010524 | 时间：2026-11-26 | 大模型：GLM-5.3-Flash
// Edge Function：zhao_ai_chat —— 故宫文旅 AI 聊天接口（Supabase 版）
// 流程：接收用户消息 → 调用硅基流动 LLM API（DeepSeek-V4-Flash）→ 返回 AI 回复
//       并将「用户消息 + AI 回复」写入 public.zhao_chat_messages 表
// 部署方式：通过 Supabase MCP deploy_edge_function 部署（本文件为源码副本，
//           便于版本管理与本地查看）
// 安全说明：SiliconFlow API Key 直接内置于服务端函数代码中（函数代码不对公网
//           暴露，正式生产建议改用 supabase secrets set 注入环境变量）。
//           本函数 verify_jwt=false，为公开聊天端点。
//
const ZHAO_LLM_URL = 'https://api.siliconflow.cn/v1/chat/completions';
const ZHAO_LLM_KEY = 'sk-vneanpalevthdtvdquuwltrdyantnubrdjsamumukvgkpgwpc';
const ZHAO_LLM_MODEL = 'deepseek-ai/DeepSeek-V4-Flash';
const ZHAO_SYSTEM_PROMPT =
  '你是“故宫文旅网站”的智能客服助手小宫，熟悉故宫博物院的历史文化、建筑景点、' +
  '门票预约、开放时间、展览资讯与文创产品。回答要简洁友好，使用中文，' +
  '控制在 300 字以内；如涉及具体票价与开放安排，建议用户以故宫博物院官方公告为准。';

function zhao_json(zhao_body: unknown, zhao_status = 200): Response {
  return new Response(JSON.stringify(zhao_body), {
    status: zhao_status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
    },
  });
}

Deno.serve(async (req: Request) => {
  // CORS 预检
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
      },
    });
  }
  if (req.method !== 'POST') {
    return zhao_json({ code: 1, msg: '仅支持 POST 请求' }, 405);
  }

  // 解析请求
  let zhao_body: { message?: string; history?: { role: string; content: string }[]; session_id?: string };
  try {
    zhao_body = await req.json();
  } catch (_e) {
    return zhao_json({ code: 1, msg: '请求体必须为 JSON' }, 400);
  }
  const zhao_message = (zhao_body.message ?? '').toString().trim().slice(0, 1000);
  if (!zhao_message) {
    return zhao_json({ code: 1, msg: 'message 不能为空' }, 400);
  }
  const zhao_history = Array.isArray(zhao_body.history)
    ? zhao_body.history
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-10)
        .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    : [];
  const zhao_session = (zhao_body.session_id ?? '').toString().slice(0, 64) || 'anonymous';

  // 组装 LLM 消息（系统提示 + 最近 10 条历史 + 当前提问）
  const zhao_messages = [
    { role: 'system', content: ZHAO_SYSTEM_PROMPT },
    ...zhao_history,
    { role: 'user', content: zhao_message },
  ];

  // 调用硅基流动 LLM API
  let zhao_reply = '';
  let zhao_llm_error = '';
  try {
    const zhao_resp = await fetch(ZHAO_LLM_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ZHAO_LLM_KEY}`,
      },
      body: JSON.stringify({
        model: ZHAO_LLM_MODEL,
        messages: zhao_messages,
        temperature: 0.7,
        max_tokens: 600,
      }),
    });
    const zhao_data = await zhao_resp.json();
    zhao_reply = (zhao_data?.choices?.[0]?.message?.content ?? '').toString().trim();
    if (!zhao_reply) {
      zhao_llm_error = JSON.stringify(zhao_data).slice(0, 500);
    }
  } catch (zhao_e) {
    zhao_llm_error = String(zhao_e).slice(0, 500);
  }
  if (!zhao_reply) {
    return zhao_json({ code: 1, msg: 'AI 服务调用失败：' + zhao_llm_error }, 502);
  }

  // 聊天记录写入 Supabase（服务端用自动注入的 SUPABASE_SERVICE_ROLE_KEY，绕过 RLS）
  try {
    const zhao_sb_url = Deno.env.get('SUPABASE_URL')!;
    const zhao_sb_key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    await fetch(`${zhao_sb_url}/rest/v1/zhao_chat_messages`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: zhao_sb_key,
        Authorization: `Bearer ${zhao_sb_key}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify([
        { zhao_session_id: zhao_session, zhao_role: 'user', zhao_content: zhao_message },
        { zhao_session_id: zhao_session, zhao_role: 'assistant', zhao_content: zhao_reply },
      ]),
    });
  } catch (zhao_e) {
    // 入库失败不影响聊天主流程，仅返回提示
    return zhao_json({ code: 0, msg: 'success（记录入库失败：' + String(zhao_e).slice(0, 120) + '）', data: { reply: zhao_reply } });
  }

  return zhao_json({ code: 0, msg: 'success', data: { reply: zhao_reply } });
});

# zwt_interface.md —— 接口记录（追加写入，禁止覆盖）

## POST /api/zhao/db-test

- **接口路径**：/api/zhao/db-test
- **HTTP 方法**：POST
- **请求参数**（JSON Body，username/password 可留空，留空时使用 backend/.env 默认值）：

  ```json
  { "username": "root", "password": "123456" }
  ```

- **响应格式**（统一 JSON，code=0 成功 / 非 0 失败）：

  ```json
  {
    "code": 0,
    "msg": "数据库连接成功",
    "data": {
      "host": "127.0.0.1",
      "database": "zhao_gugong_shop",
      "user": "root",
      "version": "8.0.36",
      "tableCount": 0
    }
  }
  ```

  失败示例：

  ```json
  {
    "code": 1,
    "msg": "数据库连接失败：ER_ACCESS_DENIED_ERROR - Access denied for user 'root'@'localhost' (using password: YES)",
    "data": null
  }
  ```

- **修改时间**：2026-11-09

## GET /api/zhao/news

- **接口路径**：/api/zhao/news
- **HTTP 方法**：GET
- **请求参数**：无（可选 `?limit=数字` 限制条数，如 `/api/zhao/news?limit=5`）
- **响应格式**（统一 JSON，数据来自 zhao_tech_news 表，按发布时间倒序）：

  ```json
  {
    "code": 0,
    "msg": "科技新闻获取成功，共 10 条",
    "data": {
      "total": 10,
      "api": "http://localhost:524/api/zhao/news",
      "list": [
        {
          "zhao_id": 2,
          "zhao_title": "我国可重复使用火箭完成第十次回收试验",
          "zhao_category": "航空航天",
          "zhao_source": "新华社",
          "zhao_summary": "垂直起降回收成功率进一步提升，为2027年商业航天密集发射奠定基础。",
          "zhao_views": 21870,
          "zhao_published_at": "2026-11-08T11:05:00.000Z"
        }
      ]
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "科技新闻获取失败：...", "data": null }`

- **修改时间**：2026-11-09

## GET /api/zhao/spots

- **接口路径**：/api/zhao/spots
- **HTTP 方法**：GET
- **请求参数**：无（可选 `?limit=数字` 限制条数，如 `/api/zhao/spots?limit=4`）
- **响应格式**（统一 JSON，数据来自 zhao_spots 表，按 ID 升序）：

  ```json
  {
    "code": 0,
    "msg": "景点图文获取成功，共 8 条",
    "data": {
      "total": 8,
      "api": "http://localhost:524/api/zhao/spots",
      "list": [
        {
          "zhao_id": 1,
          "zhao_name": "太和殿",
          "zhao_image": "images/zhao_spot_taihedian_1.jpg",
          "zhao_desc": "俗称金銮殿，紫禁城最高等级的建筑……",
          "zhao_area": "外朝中路",
          "zhao_open_time": "08:30-17:00",
          "zhao_tag": "必看"
        }
      ]
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "景点图文获取失败：...", "data": null }`

- **修改时间**：2026-11-09

## POST /api/zhao/kb/upload

- **接口路径**：/api/zhao/kb/upload
- **HTTP 方法**：POST（multipart/form-data）
- **请求参数**：表单字段 `zhao_file`，类型为本地 .txt / .pdf 文件，最大 5MB。示例（curl）：

  ```
  curl -X POST -F "zhao_file=@故宫开放时间与购票指南.txt" http://localhost:524/api/zhao/kb/upload
  ```

- **响应格式**（统一 JSON，code=0 成功 / 非 0 失败；后端解析文本并按约 350 字切分语料块写入 zhao_kb_files / zhao_kb_chunks 表）：

  ```json
  {
    "code": 0,
    "msg": "上传解析成功：故宫开放时间与购票指南.txt",
    "data": {
      "zhao_id": 17,
      "zhao_name": "故宫开放时间与购票指南.txt",
      "zhao_type": "txt",
      "zhao_size": 2303,
      "zhao_chunk_count": 3
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "上传解析失败：仅支持上传 .txt 或 .pdf 文件", "data": null }`

- **修改时间**：2026-11-12

## GET /api/zhao/kb/files

- **接口路径**：/api/zhao/kb/files
- **HTTP 方法**：GET
- **请求参数**：无
- **响应格式**（统一 JSON，数据来自 zhao_kb_files 表，按 ID 倒序）：

  ```json
  {
    "code": 0,
    "msg": "知识库文件获取成功，共 8 个",
    "data": {
      "total": 8,
      "api": "http://localhost:524/api/zhao/kb/files",
      "list": [
        {
          "zhao_id": 16,
          "zhao_name": "故宫文创商店指南.txt",
          "zhao_type": "txt",
          "zhao_size": 366,
          "zhao_chunk_count": 1,
          "zhao_created_at": "2026-11-12T06:47:05.000Z"
        }
      ]
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "知识库文件获取失败：...", "data": null }`

- **修改时间**：2026-11-12

## DELETE /api/zhao/kb/files/:zhao_id

- **接口路径**：/api/zhao/kb/files/:zhao_id
- **HTTP 方法**：DELETE
- **请求参数**：路径参数 zhao_id，如 `/api/zhao/kb/files/17`
- **响应格式**（统一 JSON，级联删除该文件的全部语料块并删除磁盘文件）：

  ```json
  { "code": 0, "msg": "删除成功：故宫开放时间与购票指南.txt", "data": { "zhao_id": 17 } }
  ```

  失败示例：`{ "code": 1, "msg": "删除失败：文件不存在", "data": null }`

- **修改时间**：2026-11-12

## POST /api/zhao/kb/chat

- **接口路径**：/api/zhao/kb/chat
- **HTTP 方法**：POST（application/json）
- **请求参数**：

  ```json
  { "question": "故宫几点开门？门票多少钱？" }
  ```

- **响应格式**（统一 JSON；后端先用中文二元词组匹配从 zhao_kb_chunks 检索最相关的 4 个语料块，拼入 system 提示词后调用硅基流动 LLM；发送给 LLM 的提示词与 LLM 返回的数据均在服务端控制台输出）：

  ```json
  {
    "code": 0,
    "msg": "问答成功",
    "data": {
      "question": "故宫几点开门？门票多少钱？",
      "answer": "故宫8:30开门。旺季（4月1日至10月31日）门票60元/人，淡季（11月1日至次年3月31日）门票40元/人。",
      "sources": ["故宫开放时间一览.txt", "故宫门票价格与购票方式.txt"],
      "model": "deepseek-ai/DeepSeek-V4-Flash"
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "问答失败：question 不能为空", "data": null }`

- **修改时间**：2026-11-12

## GET /api/zhao/review/template

- **接口路径**：/api/zhao/review/template
- **HTTP 方法**：GET
- **请求参数**：无
- **响应格式**：Excel 文件（.xlsx）下载，工作表"商业评论"，表头为 `序号 | 评论内容`，含 2 条示例行。前端 `<a href download>` 或浏览器直接访问即可下载。
- **修改时间**：2026-11-16

## POST /api/zhao/review/upload

- **接口路径**：/api/zhao/review/upload
- **HTTP 方法**：POST（multipart/form-data）
- **请求参数**：表单字段 `zhao_file`，类型为 .xlsx / .xls Excel 文件（B 列为评论内容，可先下载模板查看格式），最大 5MB，最多分析前 100 条。示例（curl）：

  ```
  curl -X POST -F "zhao_file=@商业评论模拟数据1-故宫文创旗舰店.xlsx" http://localhost:524/api/zhao/review/upload
  ```

- **响应格式**（统一 JSON；后端按每批最多 10 条分批调用硅基流动 LLM，LLM 返回固定格式 JSON：`{"results":[{"id":序号,"level":"好评|中评|差评","score":1-10,"reason":"30字内理由","featured":true|false}]}`；发送给 LLM 的提示词与 LLM 返回的数据均在服务端控制台输出；结果写入 zhao_review_batches / zhao_review_items 表）：

  ```json
  {
    "code": 0,
    "msg": "评价完成：共 20 条（好评 12、中评 5、差评 3）",
    "data": {
      "batch": { "zhao_id": 2, "zhao_name": "商业评论模拟数据1.xlsx", "zhao_total": 20, "zhao_good": 12, "zhao_mid": 5, "zhao_bad": 3 },
      "items": [
        {
          "zhao_seq": 1,
          "zhao_content": "千里江山折扇做工精美，扇骨打磨光滑，图案层次分明，送人特别有面子！",
          "zhao_level": "好评",
          "zhao_score": 9,
          "zhao_reason": "做工精美，图案层次分明，适合送礼，明确赞扬",
          "zhao_featured": true
        }
      ]
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "解析失败：Excel 中没有提取到评论内容（请参考模板格式）", "data": null }`

- **修改时间**：2026-11-16

## GET /api/zhao/review/batches

- **接口路径**：/api/zhao/review/batches
- **HTTP 方法**：GET
- **请求参数**：无
- **响应格式**（统一 JSON，历史分析批次列表，按 ID 倒序）：

  ```json
  {
    "code": 0,
    "msg": "批次列表获取成功，共 2 批",
    "data": {
      "total": 2,
      "list": [
        { "zhao_id": 2, "zhao_name": "商业评论模拟数据1.xlsx", "zhao_total": 20, "zhao_good": 12, "zhao_mid": 5, "zhao_bad": 3, "zhao_created_at": "2026-11-16T02:00:00.000Z" }
      ]
    }
  }
  ```

- **修改时间**：2026-11-16

## GET /api/zhao/review/batches/:zhao_id

- **接口路径**：/api/zhao/review/batches/:zhao_id
- **HTTP 方法**：GET
- **请求参数**：路径参数 zhao_id，如 `/api/zhao/review/batches/1`
- **响应格式**（统一 JSON，含批次统计与全部评论明细，前端据此绘制饼图与展示精选评论）：

  ```json
  {
    "code": 0,
    "msg": "批次详情获取成功",
    "data": {
      "batch": { "zhao_id": 1, "zhao_name": "内置示例批次（文创商店顾客评论）", "zhao_total": 8, "zhao_good": 4, "zhao_mid": 2, "zhao_bad": 2, "zhao_created_at": "2026-11-16T01:00:00.000Z" },
      "items": [
        { "zhao_seq": 1, "zhao_content": "故宫文创店的千里江山折扇太精美了……", "zhao_level": "好评", "zhao_score": 9, "zhao_reason": "明确表达满意并称赞做工，情感积极", "zhao_featured": 1 }
      ]
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "查询失败：批次不存在", "data": null }`

- **修改时间**：2026-11-16

## POST /api/zhao/vision/upload

- **接口路径**：/api/zhao/vision/upload
- **HTTP 方法**：POST（multipart/form-data）
- **请求参数**：表单字段 `zhao_image`，类型为本地图片（.jpg / .jpeg / .png / .webp），最大 5MB。示例（curl）：

  ```
  curl -X POST -F "zhao_image=@识图测试图片.png" http://localhost:524/api/zhao/vision/upload
  ```

- **响应格式**（统一 JSON；后端将图片转为 base64 随多模态消息发送给硅基流动视觉模型 `Qwen/Qwen3-VL-8B-Instruct`，返回图片内容中文描述并写入 zhao_vision_records 表；发送给 LLM 的提示词与 LLM 返回的数据均在服务端控制台输出，同时通过 zhao_llm_prompt / zhao_llm_raw 字段带回前端供浏览器控制台打印）：

  ```json
  {
    "code": 0,
    "msg": "识图成功：识图测试图片.png",
    "data": {
      "record": { "zhao_id": 9, "zhao_name": "识图测试图片.png", "zhao_size": 18471, "zhao_model": "Qwen/Qwen3-VL-8B-Instruct" },
      "result": "这张图片是一张简洁的测试图像，背景为纯红色，中央有一个浅黄色的矩形边框。边框内包含两行文字：上方为中文“故宫角楼”，下方为英文“TEST IMAGE”……",
      "zhao_llm_prompt": [{ "role": "user", "content": [{ "type": "image_url", "image_url": { "url": "[base64 图片数据，共 24628 字符，已截断]" } }, { "type": "text", "text": "请详细描述这张图片的内容……" }] }],
      "zhao_llm_raw": { "id": "...", "model": "Qwen/Qwen3-VL-8B-Instruct", "choices": [{ "message": { "content": "..." } }] }
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "识图失败：仅支持上传 .jpg / .jpeg / .png / .webp 图片文件", "data": null }`

- **修改时间**：2026-11-16

## GET /api/zhao/vision/records

- **接口路径**：/api/zhao/vision/records
- **HTTP 方法**：GET
- **请求参数**：无
- **响应格式**（统一 JSON，识图历史记录，按 ID 倒序）：

  ```json
  {
    "code": 0,
    "msg": "识图记录获取成功，共 9 条",
    "data": {
      "total": 9,
      "list": [
        {
          "zhao_id": 9,
          "zhao_name": "识图测试图片.png",
          "zhao_size": 18471,
          "zhao_model": "Qwen/Qwen3-VL-8B-Instruct",
          "zhao_result": "这张图片是一张简洁的测试图像……",
          "zhao_created_at": "2026-11-16T04:20:00.000Z"
        }
      ]
    }
  }
  ```

- **修改时间**：2026-11-16

## DELETE /api/zhao/vision/records/:zhao_id

- **接口路径**：/api/zhao/vision/records/:zhao_id
- **HTTP 方法**：DELETE
- **请求参数**：路径参数 zhao_id，如 `/api/zhao/vision/records/9`
- **响应格式**（统一 JSON，删除记录并清理磁盘图片文件）：

  ```json
  { "code": 0, "msg": "删除成功：识图测试图片.png", "data": { "zhao_id": 9 } }
  ```

  失败示例：`{ "code": 1, "msg": "删除失败：记录不存在", "data": null }`

- **修改时间**：2026-11-16

## POST /api/zhao/voice/upload

- **接口路径**：/api/zhao/voice/upload
- **HTTP 方法**：POST（multipart/form-data）
- **请求参数**：表单字段 `zhao_audio`，类型为本地音频（.mp3 / .wav / .m4a / .webm / .ogg / .flac / .amr），最大 10MB。示例（curl）：

  ```
  curl -X POST -F "zhao_audio=@语音测试-故宫欢迎词.wav" http://localhost:524/api/zhao/voice/upload
  ```

- **响应格式**（统一 JSON；后端将音频以 multipart 转发至硅基流动 `/v1/audio/transcriptions` 接口，模型 `Qwen/Qwen3-ASR-1.7B`，返回识别文本、语种与时长并写入 zhao_voice_records 表；发送给 LLM 的请求数据与 LLM 返回的数据均在服务端控制台输出，同时通过 zhao_llm_raw 字段带回前端供浏览器控制台打印）：

  ```json
  {
    "code": 0,
    "msg": "语音识别成功：语音测试-故宫欢迎词.wav",
    "data": {
      "record": {
        "zhao_id": 9,
        "zhao_name": "语音测试-故宫欢迎词.wav",
        "zhao_size": 445484,
        "zhao_model": "Qwen/Qwen3-ASR-1.7B",
        "zhao_duration": 11,
        "zhao_language": "Chinese"
      },
      "result": "你好，欢迎来到故宫博物院。故宫博物院开放时间为早上八点半到下午五点，周一闭馆。",
      "zhao_llm_raw": {
        "text": "你好，欢迎来到故宫博物院。故宫博物院开放时间为早上八点半到下午五点，周一闭馆。",
        "usage": { "type": "duration", "seconds": 11 },
        "language": "Chinese"
      }
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "语音识别失败：仅支持上传 .mp3 / .wav / .m4a / .webm / .ogg / .flac / .amr 音频文件", "data": null }`

- **修改时间**：2026-11-16

## GET /api/zhao/voice/records

- **接口路径**：/api/zhao/voice/records
- **HTTP 方法**：GET
- **请求参数**：无
- **响应格式**（统一 JSON，语音识别历史记录，按 ID 倒序）：

  ```json
  {
    "code": 0,
    "msg": "语音识别记录获取成功，共 9 条",
    "data": {
      "total": 9,
      "list": [
        {
          "zhao_id": 9,
          "zhao_name": "语音测试-故宫欢迎词.wav",
          "zhao_size": 445484,
          "zhao_model": "Qwen/Qwen3-ASR-1.7B",
          "zhao_duration": 11,
          "zhao_language": "Chinese",
          "zhao_text": "你好，欢迎来到故宫博物院……",
          "zhao_created_at": "2026-11-16T06:30:00.000Z"
        }
      ]
    }
  }
  ```

- **修改时间**：2026-11-16

## DELETE /api/zhao/voice/records/:zhao_id

- **接口路径**：/api/zhao/voice/records/:zhao_id
- **HTTP 方法**：DELETE
- **请求参数**：路径参数 zhao_id，如 `/api/zhao/voice/records/9`
- **响应格式**（统一 JSON，删除记录并清理磁盘音频文件）：

  ```json
  { "code": 0, "msg": "删除成功：语音测试-故宫欢迎词.wav", "data": { "zhao_id": 9 } }
  ```

  失败示例：`{ "code": 1, "msg": "删除失败：记录不存在", "data": null }`

- **修改时间**：2026-11-16

## GET /api/zhao/auth/captcha

- **接口路径**：/api/zhao/auth/captcha
- **HTTP 方法**：GET
- **请求参数**：无
- **响应格式**（统一 JSON，生成图形验证码；文本存服务端内存，5 分钟有效，一次性使用，前端只拿到 svg 与 captchaId）：

  ```json
  {
    "code": 0,
    "msg": "验证码生成成功（5 分钟内有效）",
    "data": {
      "captchaId": "cf3e5cb362060e6181135ce1",
      "svg": "<svg ...>...</svg>"
    }
  }
  ```

- **修改时间**：2026-11-19

## POST /api/zhao/auth/register

- **接口路径**：/api/zhao/auth/register
- **HTTP 方法**：POST（application/json）
- **请求参数**：

  ```json
  {
    "username": "zhao_newuser",
    "nickname": "新游客",
    "phone": "13900000000",
    "password": "Test@123",
    "confirmPassword": "Test@123",
    "captchaId": "cf3e5cb362060e6181135ce1",
    "captcha": "IgGc"
  }
  ```

  校验规则：username 3-20 位字母/数字/下划线；password 6-20 位；两次密码一致；phone 选填，填则须为 11 位大陆手机号；验证码正确且未过期；用户名唯一。密码经 bcrypt（cost=10）加密后写入 zhao_users 表。

- **响应格式**：

  ```json
  { "code": 0, "msg": "注册成功，请使用新账号登录", "data": { "zhao_id": 9, "zhao_username": "zhao_newuser" } }
  ```

  失败示例：`{ "code": 1, "msg": "该用户名已被注册", "data": null }`

- **修改时间**：2026-11-19

## POST /api/zhao/auth/login

- **接口路径**：/api/zhao/auth/login
- **HTTP 方法**：POST（application/json）
- **请求参数**：

  ```json
  {
    "username": "admin",
    "password": "Admin@123",
    "captchaId": "cf3e5cb362060e6181135ce1",
    "captcha": "IgGc"
  }
  ```

  后端用 bcrypt.compare 校验密码，通过后签发 JWT（7 天有效），前端将 token 存入 localStorage 实现登录状态保持。

- **响应格式**：

  ```json
  {
    "code": 0,
    "msg": "登录成功",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIs...",
      "tokenType": "Bearer",
      "expiresIn": 604800,
      "user": { "zhao_id": 1, "zhao_username": "admin", "zhao_nickname": "紫禁管理员", "zhao_role": "管理员" }
    }
  }
  ```

  失败示例：`{ "code": 1, "msg": "用户名或密码错误", "data": null }`

- **修改时间**：2026-11-19

## GET /api/zhao/auth/me

- **接口路径**：/api/zhao/auth/me
- **HTTP 方法**：GET（受保护，需在请求头携带 `Authorization: Bearer <token>`，由 middleware/zhao_auth.js 校验）
- **请求参数**：无（token 来自登录接口）
- **响应格式**：

  ```json
  {
    "code": 0,
    "msg": "当前登录用户信息获取成功",
    "data": {
      "zhao_id": 1,
      "zhao_username": "admin",
      "zhao_nickname": "紫禁管理员",
      "zhao_phone": "13800000001",
      "zhao_role": "管理员",
      "zhao_created_at": "2026-11-19T05:30:00.000Z"
    }
  }
  ```

  未登录或 token 无效：HTTP 401，`{ "code": 401, "msg": "未登录或登录已过期，请先登录", "data": null }`

- **修改时间**：2026-11-19

## POST /api/zhao/auth/logout

- **接口路径**：/api/zhao/auth/logout
- **HTTP 方法**：POST
- **请求参数**：无（JWT 无状态，前端清除 localStorage 中的 zhao_token / zhao_user 即可完成退出）
- **响应格式**：

  ```json
  { "code": 0, "msg": "已退出登录", "data": null }
  ```

- **修改时间**：2026-11-19

## GET /api/zhao/db/tables

- **接口路径**：/api/zhao/db/tables
- **HTTP 方法**：GET
- **请求参数**：无（受 JWT 保护，请求头需携带 `Authorization: Bearer <token>`）
- **响应格式**：

  ```json
  {
    "code": 0,
    "msg": "数据表列表获取成功",
    "data": {
      "database": "zhao_gugong_travel",
      "total": 9,
      "tables": [
        { "name": "zhao_users", "comment": "用户表（登录/注册）", "rows": 8 },
        { "name": "zhao_spots", "comment": "景点图文表", "rows": 8 }
      ]
    }
  }
  ```

- **失败示例（未登录）**：`401 { "code": 401, "msg": "未登录或登录已过期，请先登录", "data": null }`
- **修改时间**：2026-11-19

## GET /api/zhao/db/data

- **接口路径**：/api/zhao/db/data
- **HTTP 方法**：GET
- **请求参数**（Query，受 JWT 保护，请求头需携带 `Authorization: Bearer <token>`）：

  | 参数 | 类型 | 必填 | 说明 |
  | --- | --- | --- | --- |
  | table | string | 是 | 数据表名，仅允许当前库真实存在的表（正则校验 + information_schema 白名单，防 SQL 注入） |
  | page | int | 否 | 页码，默认 1 |
  | size | int | 否 | 每页条数，默认 10，最大 100 |

  - 请求示例：`GET /api/zhao/db/data?table=zhao_users&page=1&size=10`
- **响应格式**：

  ```json
  {
    "code": 0,
    "msg": "数据获取成功",
    "data": {
      "table": "zhao_users",
      "columns": [
        { "name": "zhao_id", "type": "int", "comment": "用户ID", "nullable": "NO" },
        { "name": "zhao_username", "type": "varchar", "comment": "登录用户名", "nullable": "NO" }
      ],
      "rows": [
        { "zhao_id": 1, "zhao_username": "admin", "zhao_password": "$2b$10$...", "zhao_nickname": "紫禁管理员", "zhao_phone": "13800000001", "zhao_role": "管理员", "zhao_created_at": "2026-11-19T05:38:37.000Z" }
      ],
      "total": 8,
      "page": 1,
      "size": 10,
      "totalPages": 1
    }
  }
  ```

- **失败示例**：
  - 表名非法：`{ "code": 1, "msg": "表名不合法", "data": null }`
  - 表不存在：`{ "code": 1, "msg": "表不存在：zhao_xxx", "data": null }`
  - 未登录：`401 { "code": 401, "msg": "未登录或登录已过期，请先登录", "data": null }`
- **修改时间**：2026-11-19

## GET /api/zhao/admin/stats（后台仪表盘统计）

- **说明**：仅管理员可用（JWT + 角色校验）。返回仪表盘全部图表数据，全部由数据库真实数据驱动。
- **请求示例**：`GET /api/zhao/admin/stats`，请求头 `Authorization: Bearer <token>`
- **响应格式**：

  ```json
  {
    "code": 0,
    "msg": "仪表盘统计获取成功",
    "data": {
      "tableNames": ["zhao_kb_chunks", "zhao_users", "..."],
      "tableComments": ["知识库文本分块表", "用户表（登录/注册）", "..."],
      "tableCounts": [8, 8, 5, 88, 8, 10, 8, 11, 10],
      "sentiment": [{ "level": "好评", "total": 48 }, { "level": "中评", "total": 22 }, { "level": "差评", "total": 18 }],
      "topNews": [{ "title": "我国可重复使用火箭完成第十次回收试验", "views": 12890 }],
      "roles": [{ "role": "管理员", "total": 1 }, { "role": "讲解员", "total": 1 }, { "role": "游客", "total": 6 }],
      "cards": { "users": 8, "spots": 8, "news": 10, "reviews": 88 }
    }
  }
  ```

- **失败示例**：非管理员 `403 { "code": 403, "msg": "需要管理员权限，禁止访问后台管理接口", "data": null }`；未登录 `401`
- **修改时间**：2026-11-23

## GET /api/zhao/admin/:zhao_entity（后台实体列表：搜索 + 分页）

- **说明**：仅管理员。zhao_entity 取值 `spots`（景点）/ `news`（新闻）/ `users`（用户），keyword 在配置的白名单字段上模糊匹配。
- **请求示例**：`GET /api/zhao/admin/spots?keyword=太&page=1&size=8`，请求头 `Authorization: Bearer <token>`
- **响应格式**：

  ```json
  {
    "code": 0,
    "msg": "景点列表获取成功",
    "data": {
      "rows": [{ "zhao_id": 1, "zhao_name": "太和殿", "zhao_image": "images/zhao_spot_taihedian_1.jpg", "zhao_desc": "...", "zhao_area": "外朝中路", "zhao_open_time": "08:30-17:00", "zhao_tag": "必看" }],
      "total": 1, "page": 1, "size": 8, "totalPages": 1, "keyword": "太"
    }
  }
  ```

- **说明**：users 列表/详情永不返回密码字段；news 按 zhao_published_at 倒序。
- **修改时间**：2026-11-23

## GET /api/zhao/admin/:zhao_entity/:zhao_id（后台实体详情）

- **请求示例**：`GET /api/zhao/admin/news/2`
- **响应格式**：`{ "code": 0, "msg": "新闻详情获取成功", "data": { ...单条记录字段... } }`；不存在返回 `{ "code": 1, "msg": "新闻不存在（id=2）", "data": null }`
- **修改时间**：2026-11-23

## POST /api/zhao/admin/:zhao_entity（后台新增实体）

- **说明**：仅管理员。body 为字段对象（列名直传）。users 实体密码 bcrypt 加密存储、用户名查重；其余字段按白名单校验（长度/格式/枚举）。
- **请求示例**：`POST /api/zhao/admin/news`，body：

  ```json
  { "zhao_title": "测试新闻", "zhao_category": "测试", "zhao_source": "自动化", "zhao_summary": "临时数据", "zhao_views": "12", "zhao_published_at": "2026-11-23 15:00:00" }
  ```

- **响应格式**：`{ "code": 0, "msg": "新闻新增成功", "data": { "zhao_id": 11 } }`；校验失败 `{ "code": 1, "msg": "分类 不能为空", "data": null }`
- **修改时间**：2026-11-23

## PUT /api/zhao/admin/:zhao_entity/:zhao_id（后台修改实体）

- **说明**：仅管理员。支持部分字段更新（留空字段跳过）；users 密码留空 = 不修改，bcrypt 加密后入库；管理员角色保护（至少保留一名管理员）。
- **请求示例**：`PUT /api/zhao/admin/news/11`，body：`{ "zhao_title": "测试新闻-已修改", "zhao_views": "99" }`
- **响应格式**：`{ "code": 0, "msg": "新闻修改成功", "data": { "zhao_id": 11 } }`
- **修改时间**：2026-11-23

## DELETE /api/zhao/admin/:zhao_entity/:zhao_id（后台删除实体）

- **说明**：仅管理员。users 实体不允许删除当前登录账号、至少保留一名管理员。
- **请求示例**：`DELETE /api/zhao/admin/users/11`
- **响应格式**：`{ "code": 0, "msg": "用户删除成功", "data": { "zhao_id": 11 } }`
- **修改时间**：2026-11-23

## Supabase Data API —— 新闻列表（前端直连，无自建后端接口）

- **说明**：后台与数据库使用 Supabase（云端 PostgreSQL），前端通过本地化的 supabase-js
  （cdn/supabase.js，来源 jsDelivr @supabase/supabase-js@2）直连 Data API，
  匿名只读查询 public.zhao_news 表。连接信息记录于根目录 database.md。
- **等效接口**：`GET https://gpplujfwrxlakrergqzd.supabase.co/rest/v1/zhao_news`
  - 请求头：`apikey: sb_publishable_...` + `Authorization: Bearer sb_publishable_...`
  - 常用参数：`select=*`、`zhao_category=eq.文创产业`、
    `or=(zhao_title.ilike.*词*,zhao_summary.ilike.*词*)`、
    `order=zhao_published_at.desc`、`offset/limit`（分页）、`Prefer: count=exact`（总数）
- **响应格式**：PostgREST JSON 数组 + `Content-Range` 表头返回总数；
  supabase-js 封装为 `{ data: [...], count: 20, error: null }`
- **安全**：表已开启 RLS，仅 anon/authenticated 的 SELECT 策略，匿名无法写库
- **修改时间**：2026-11-23

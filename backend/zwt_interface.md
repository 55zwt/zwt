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

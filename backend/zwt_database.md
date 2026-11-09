# zwt_database.md —— 数据库操作记录（追加写入，禁止覆盖；仅凭本文件可完整重建数据库）

## 1. 建库（2026-11-09，由 POST /api/zhao/db-test 自动执行，也可手动执行）

```sql
CREATE DATABASE IF NOT EXISTS `zhao_gugong_shop` DEFAULT CHARSET utf8mb4;
```

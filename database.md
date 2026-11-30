# database.md —— Supabase 数据库信息（新闻列表项目）

> 记录时间：2026-11-23 | 大模型：GLM-5.3-Flash
> 本文件记录 Supabase 云端数据库（PostgreSQL）的连接信息、表结构与建表 SQL。
> `sb_publishable_` / `anon` 密钥为 Supabase 官方设计的前端公开密钥，可放入前端代码；
> `service_role` 等私密密钥不在本文件记录，且不得出现在任何前端代码中。

## 1. 项目连接信息

| 项目 | 值 |
|---|---|
| Supabase 项目 ref | `gpplujfwrxlakrergqzd` |
| 项目 URL（API 基地址） | `https://gpplujfwrxlakrergqzd.supabase.co` |
| Data API（REST，PostgREST） | `https://gpplujfwrxlakrergqzd.supabase.co/rest/v1/zhao_news` |
| Publishable Key（前端使用，新格式） | `sb_publishable_CkBuLwZEaXlNii5xquziuQ_nU-UUHgI` |
| Legacy anon Key（备用，JWT 格式） | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImdwcGx1amZ3cnhsYWtyZXJncXpkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0MTA1MTEsImV4cCI6MjExMDk4NjUxMX0.83Ase7SNdokFewJjyyvNK8uBYaApHb-qp2Smcq-GAxU` |
| supabase-js 本地副本 | `cdn/supabase.js`（来自 jsDelivr `@supabase/supabase-js@2` UMD 构建，已下载到本地，页面不再依赖外网 CDN） |

前端直连示例（页面中实际使用的写法）：

```js
var zhao_client = supabase.createClient(
    'https://gpplujfwrxlakrergqzd.supabase.co',
    'sb_publishable_CkBuLwZEaXlNii5xquziuQ_nU-UUHgI'
);
var zhao_res = await zhao_client
    .from('zhao_news')
    .select('*')
    .order('zhao_published_at', { ascending: false })
    .range(0, 7);
```

## 2. 表结构：public.zhao_news（20 条模拟数据）

| 列名 | 类型 | 说明 |
|---|---|---|
| id | bigint GENERATED ALWAYS AS IDENTITY 主键 | 新闻 ID |
| zhao_title | text NOT NULL | 新闻标题 |
| zhao_category | text NOT NULL | 分类（数字文博/展览资讯/文创产业/智慧旅游/参观服务/文物保护/教育研学/餐饮文创/图书出版/数字科技/荣誉奖项/游览攻略/参观提示/馆际合作） |
| zhao_source | text NOT NULL | 来源（新华网/人民网/央视新闻/科技日报 等） |
| zhao_summary | text NOT NULL | 内容摘要 |
| zhao_cover | text NOT NULL DEFAULT '' | 配图路径（本地图片，位于 frontend/images/news/，按分类映射 8 张主题图） |
| zhao_views | int NOT NULL DEFAULT 0 | 浏览量 |
| zhao_published_at | timestamptz NOT NULL DEFAULT now() | 发布时间 |
| zhao_created_at | timestamptz NOT NULL DEFAULT now() | 入库时间 |

## 3. 建表与数据 SQL（按执行顺序，可整段重放）

```sql
-- ① 建表
create table if not exists public.zhao_news (
  id bigint generated always as identity primary key,
  zhao_title text not null,
  zhao_category text not null,
  zhao_source text not null,
  zhao_summary text not null,
  zhao_views int not null default 0,
  zhao_published_at timestamptz not null default now(),
  zhao_created_at timestamptz not null default now()
);

-- ② 开启 RLS 并放行匿名只读（新闻列表为公开只读数据）
alter table public.zhao_news enable row level security;

drop policy if exists "zhao_news_public_read" on public.zhao_news;
create policy "zhao_news_public_read"
  on public.zhao_news
  for select
  to anon, authenticated
  using (true);

grant select on public.zhao_news to anon, authenticated;

comment on table public.zhao_news is '故宫文旅新闻列表表（Supabase 版，前端直连 Data API 只读）';

liao-- ②-1 【2026-11-26 追加】新增配图列并按分类映射本地图片
alter table public.zhao_news add column if not exists zhao_cover text not null default '';

update public.zhao_news set zhao_cover = case zhao_category
  when '数字文博' then '/images/news/zhao_cover_shuzi.jpg'
  when '数字科技' then '/images/news/zhao_cover_shuzi.jpg'
  when '展览资讯' then '/images/news/zhao_cover_zhanlan.jpg'
  when '荣誉奖项' then '/images/news/zhao_cover_zhanlan.jpg'
  when '文创产业' then '/images/news/zhao_cover_wenchuang.jpg'
  when '餐饮文创' then '/images/news/zhao_cover_wenchuang.jpg'
  when '智慧旅游' then '/images/news/zhao_cover_zhihui.jpg'
  when '教育研学' then '/images/news/zhao_cover_zhihui.jpg'
  when '参观服务' then '/images/news/zhao_cover_fuwu.jpg'
  when '参观提示' then '/images/news/zhao_cover_fuwu.jpg'
  when '文物保护' then '/images/news/zhao_cover_baohu.jpg'
  when '馆际合作' then '/images/news/zhao_cover_baohu.jpg'
  when '游览攻略' then '/images/news/zhao_cover_xue.jpg'
  when '图书出版' then '/images/news/zhao_cover_tushu.jpg'
  else '/images/news/zhao_cover_zhanlan.jpg'
end;
-- 注：8 张配图为 AI 生成本地图片，存放于 frontend/images/news/：
-- zhao_cover_shuzi.jpg(数字文博/科技) zhao_cover_zhanlan.jpg(展览/荣誉)
-- zhao_cover_wenchuang.jpg(文创/餐饮) zhao_cover_zhihui.jpg(智慧/研学)
-- zhao_cover_fuwu.jpg(服务/提示) zhao_cover_baohu.jpg(保护/合作)
-- zhao_cover_xue.jpg(游览攻略) zhao_cover_tushu.jpg(图书出版)

-- ③ 插入 20 条模拟数据（示例结构，完整 20 条已插入线上库，
--    完整语句见 zwt_database.md 追加记录）
insert into public.zhao_news (zhao_title, zhao_category, zhao_source, zhao_summary, zhao_views, zhao_published_at) values
('故宫博物院开启"数字故宫"3.0 全景漫游新升级', '数字文博', '新华网', '……', 158230, '2026-11-18 09:30:00+08'),
-- ……（其余 19 条同结构）
;
```

## 4. 安全说明

- 表已开启 **RLS**，仅配置 `for select` 的公开读策略（`to anon, authenticated using (true)`），
  匿名端**无法增删改**，符合新闻列表只读场景
- 前端仅使用 publishable/anon 公开密钥，任何私密密钥（service_role）不得出现在前端

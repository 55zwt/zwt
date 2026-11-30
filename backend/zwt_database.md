# zwt_database.md —— 数据库操作记录（追加写入，禁止覆盖；仅凭本文件可完整重建数据库）

## 1. 建库（2026-11-09，由 POST /api/zhao/db-test 自动执行，也可手动执行）

```sql
CREATE DATABASE IF NOT EXISTS `zhao_gugong_shop` DEFAULT CHARSET utf8mb4;
```

## 2. 项目主题更名为"故宫文旅宣传网站"，数据库同步改名（2026-11-09，手动执行）

```sql
CREATE DATABASE IF NOT EXISTS `zhao_gugong_travel` DEFAULT CHARSET utf8mb4;
DROP DATABASE IF EXISTS `zhao_gugong_shop`;
```

## 3. 科技新闻表 zhao_tech_news（2026-11-09）

```sql
CREATE TABLE IF NOT EXISTS `zhao_tech_news` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '新闻ID',
    zhao_title VARCHAR(200) NOT NULL COMMENT '新闻标题',
    zhao_category VARCHAR(30) NOT NULL COMMENT '分类',
    zhao_source VARCHAR(60) NOT NULL COMMENT '来源',
    zhao_summary VARCHAR(500) NOT NULL COMMENT '摘要',
    zhao_views INT NOT NULL DEFAULT 0 COMMENT '浏览量',
    zhao_published_at DATETIME NOT NULL COMMENT '发布时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='科技新闻表';

TRUNCATE TABLE `zhao_tech_news`;

INSERT INTO `zhao_tech_news` (zhao_title, zhao_category, zhao_source, zhao_summary, zhao_views, zhao_published_at) VALUES
('国产大模型推理成本再降60%，多家云厂商跟进降价', '人工智能', '科技日报', '新一代稀疏化推理架构上线，单位token成本大幅下降，中小开发者迎来普惠窗口期。', 15230, '2026-11-08 09:30:00'),
('我国可重复使用火箭完成第十次回收试验', '航空航天', '新华社', '垂直起降回收成功率进一步提升，为2027年商业航天密集发射奠定基础。', 21870, '2026-11-08 11:05:00'),
('3nm车规级芯片量产落地，智能驾驶算力翻倍', '半导体', '电子工程专辑', '国产车规芯片进入3nm时代，单芯片算力突破1000TOPS，功耗降低35%。', 18654, '2026-11-07 15:20:00'),
('量子计算机完成蛋白质折叠模拟，用时缩短千倍', '量子计算', '澎湃新闻', '超导量子比特阵列首次在生物医药领域完成实用化模拟任务。', 12980, '2026-11-07 10:00:00'),
('6G试验网实测速率突破1Tbps', '通信技术', '人民邮电报', '太赫兹通信外场试验刷新纪录，时延低至0.1毫秒级。', 20115, '2026-11-06 16:40:00'),
('人形机器人进入工厂拧螺丝，精度达0.02毫米', '机器人', '机器之心', '具身智能机器人完成汽车产线装配工序实测，良品率与人类工人持平。', 25600, '2026-11-06 09:15:00'),
('固态电池能量密度达500Wh/kg，冬季续航焦虑成历史', '新能源', '第一财经', '新一代硫化物固态电池通过车规验证，充电10分钟续航1200公里。', 19320, '2026-11-05 14:30:00'),
('脑机接口临床新进展：渐冻症患者用意念打字每分钟90字', '生物科技', '健康报', '柔性电极植入方案安全性获伦理委员会通过，进入扩大临床试验阶段。', 17240, '2026-11-04 11:50:00'),
('开源鸿蒙设备数突破15亿，覆盖全场景生态', '操作系统', '科技早报', '鸿蒙Next生态设备规模再上台阶，南向物联网接入量增长最快。', 14060, '2026-11-03 10:25:00'),
('卫星互联网手机直连业务商用，无地面网络也可通话', '通信技术', '央视新闻', '低轨卫星星座完成全国覆盖组网，直连终端售价进入千元区间。', 23890, '2026-11-02 18:00:00');
```

## 4. 景点图文表 zhao_spots（2026-11-09）

```sql
CREATE TABLE IF NOT EXISTS `zhao_spots` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '景点ID',
    zhao_name VARCHAR(60) NOT NULL COMMENT '景点名称',
    zhao_image VARCHAR(200) NOT NULL COMMENT '图片路径',
    zhao_desc VARCHAR(500) NOT NULL COMMENT '景点简介',
    zhao_area VARCHAR(30) NOT NULL COMMENT '所属区域',
    zhao_open_time VARCHAR(60) NOT NULL COMMENT '开放时间',
    zhao_tag VARCHAR(30) NOT NULL COMMENT '推荐标签'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='故宫景点图文表';

TRUNCATE TABLE `zhao_spots`;

INSERT INTO `zhao_spots` (zhao_name, zhao_image, zhao_desc, zhao_area, zhao_open_time, zhao_tag) VALUES
('太和殿', 'images/zhao_spot_taihedian_1.jpg', '俗称金銮殿，紫禁城最高等级的建筑，明清两代皇帝举行登基、大婚、册封等重大典礼的场所。', '外朝中路', '08:30-17:00', '必看'),
('乾清宫', 'images/zhao_spot_qianqinggong.jpg', '内廷正殿，明代与清初皇帝的寝宫，殿内高悬顺治御笔"正大光明"匾。', '内廷中路', '08:30-17:00', '经典'),
('御花园', 'images/zhao_spot_yuhuayuan.jpg', '位于中轴线最北端的宫廷花园，古柏参天、亭台错落，堆秀山可登高远眺。', '内廷中路', '08:30-17:00', '休闲'),
('珍宝馆', 'images/zhao_spot_zhenbaoguan.jpg', '设于宁寿宫区域，陈列金银玉翠、凤冠朝珠等皇家珍宝，九龙壁即在馆前。', '宁寿宫区', '08:30-16:40', '特展'),
('角楼', 'images/zhao_spot_jiaolou.jpg', '紫禁城四角的九梁十八柱七十二条脊奇巧建筑，夕阳倒影是故宫最经典的取景地。', '城墙四角', '全天外观', '摄影'),
('文渊阁', 'images/zhao_spot_wenyuange.jpg', '专藏《四库全书》的皇家藏书楼，黑琉璃瓦顶寓意以水克火，是紫禁城独一无二的配色。', '外朝东路', '08:30-16:40', '人文'),
('九龙壁', 'images/zhao_spot_jiulongbi.jpg', '中国三大九龙壁之一，270 余块彩色琉璃拼出九条腾龙，是琉璃工艺的巅峰之作。', '宁寿宫区', '08:30-16:40', '打卡'),
('钟表馆', 'images/zhao_spot_zhongbiaoguan.jpg', '设于奉先殿，收藏中西奇巧钟表百余件，每天定时有钟表演示。', '奉先殿', '08:30-16:40', '特展');
```


## 5. 知识库表 zhao_kb_files / zhao_kb_chunks（2026-11-12）

```sql
CREATE TABLE IF NOT EXISTS `zhao_kb_files` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '文件ID',
    zhao_name VARCHAR(200) NOT NULL COMMENT '文件名称',
    zhao_type VARCHAR(10) NOT NULL COMMENT '文件类型 txt/pdf',
    zhao_size INT NOT NULL DEFAULT 0 COMMENT '文件大小(字节)',
    zhao_chunk_count INT NOT NULL DEFAULT 0 COMMENT '分块数量',
    zhao_path VARCHAR(300) NOT NULL DEFAULT '' COMMENT '磁盘存储路径',
    zhao_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '上传时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='知识库文件表';

CREATE TABLE IF NOT EXISTS `zhao_kb_chunks` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '分块ID',
    zhao_file_id INT NOT NULL COMMENT '所属文件ID',
    zhao_seq INT NOT NULL DEFAULT 1 COMMENT '分块序号',
    zhao_content TEXT NOT NULL COMMENT '分块文本内容',
    KEY zhao_idx_file (zhao_file_id),
    CONSTRAINT zhao_fk_kb_file FOREIGN KEY (zhao_file_id) REFERENCES zhao_kb_files(zhao_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='知识库文本分块表';

DELETE FROM `zhao_kb_chunks`;
DELETE FROM `zhao_kb_files`;

-- 8 条有真实业务意义的测试数据（虚拟知识文件）
INSERT INTO `zhao_kb_files` (zhao_id, zhao_name, zhao_type, zhao_size, zhao_chunk_count, zhao_path, zhao_created_at) VALUES
(1, '故宫开放时间一览.txt', 'txt', 328, 1, '', NOW()),
(2, '故宫门票价格与购票方式.txt', 'txt', 373, 1, '', NOW()),
(3, '故宫退票改签规则.txt', 'txt', 382, 1, '', NOW()),
(4, '故宫交通出行指南.txt', 'txt', 430, 1, '', NOW()),
(5, '故宫讲解导览服务.txt', 'txt', 393, 1, '', NOW()),
(6, '故宫寄存与无障碍服务.txt', 'txt', 377, 1, '', NOW()),
(7, '故宫餐饮休息指南.txt', 'txt', 333, 1, '', NOW()),
(8, '故宫文创商店指南.txt', 'txt', 366, 1, '', NOW());

INSERT INTO `zhao_kb_chunks` (zhao_file_id, zhao_seq, zhao_content) VALUES
(1, 1, '故宫全年实行旺季、淡季两种开放时间。旺季（4月1日至10月31日）8:30开门，16:10停止入院，17:00闭馆；淡季（11月1日至次年3月31日）8:30开门，15:40停止入院，16:30闭馆。每周一闭馆（法定节假日除外）。珍宝馆、钟表馆停止入场时间为闭馆前一小时。'),
(2, 1, '故宫实行实名制预约购票，全部在线销售，现场不设人工售票窗口，可通过官方微信小程序或官网提前7日预约。旺季门票60元/人，淡季门票40元/人。珍宝馆与钟表馆需另行购票，每馆10元/人。观众凭预约时使用的身份证原件从午门检票入院，刷身份证即可检票，无需换取纸质门票。'),
(3, 1, '门票预约成功后，如行程有变，可在参观前一日24时前在官方小程序或官网申请退票，退票不收取手续费。超过时限未入馆也未申请退票的订单默认核销，一个身份证号当日只能预约一张门票。账号累计爽约三次，90日内将被限制预约。每日最大承载量为4万人，高峰日建议提前3至7天预约。'),
(4, 1, '故宫博物院位于北京市东城区景山前街4号，最近的地铁站为地铁1号线天安门东站，出站步行约10分钟到达午门检票口，天安门西站、王府井站也可选择。公交可乘坐2路、82路、120路等至天安门东或故宫站。故宫院内不设社会停车场，自驾观众可停靠景山公园、王府井等周边停车场后步行前往，高峰日建议优先选择公共交通。'),
(5, 1, '故宫提供人工讲解与电子讲解两种服务。人工讲解服务点位于午门内西侧，提供中英文讲解，按线路和时长收费，旺季建议提前预约。电子讲解器在午门检票口内租借，押金100元，租金20元/台，支持中文、粤语、英语、日语、韩语等语音，在神武门出口处归还。官方小程序内还提供免费语音导览。'),
(6, 1, '故宫午门检票口内设有免费寄存处，可寄存行李箱、背包等物品，闭馆前可在神武门出口处领取点取回，实现"存南取北"轻松游览。午门、神武门均设无障碍通道，院内午门内寄存处可免费租借轮椅，需登记有效证件，数量有限先到先得。残障人士、老年人等特殊人群可优先检票入院。'),
(7, 1, '故宫冰窖餐厅位于慈宁宫区域，由清代皇家冰窖改建，提供简餐与饮品；箭亭附近的故宫餐厅提供套餐、面食。内廷东西六宫附近设有多个茶歇饮品点位。观众可在御花园、慈宁宫花园等区域的座椅区休息，请勿在展厅、古建筑门槛等区域饮食或躺卧。'),
(8, 1, '故宫文创商店分布在神武门内西侧、御花园东侧、宁寿宫区等位置，主营故宫特色的文创产品，包括故宫口红、朝珠耳机、千里江山系列文具、宫廷建筑拼装模型等。神武门出口处设有大型文创旗舰商店，闭馆前仍可顺路选购。线上可关注故宫博物院文化创意馆官方店铺购买。');
```

说明：以上建表与测试数据由临时 Node 脚本（mysql2 连接）自动执行；此外用户通过前端页面上传的 PDF/TXT 会由 POST /api/zhao/kb/upload 解析后自动写入这两张表（zhao_path 记录磁盘文件位置）。

## 6. 商业评论表 zhao_review_batches / zhao_review_items（2026-11-16）

```sql
CREATE TABLE IF NOT EXISTS `zhao_review_batches` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '批次ID',
    zhao_name VARCHAR(200) NOT NULL COMMENT '文件名/批次名称',
    zhao_total INT NOT NULL DEFAULT 0 COMMENT '评论总数',
    zhao_good INT NOT NULL DEFAULT 0 COMMENT '好评数',
    zhao_mid INT NOT NULL DEFAULT 0 COMMENT '中评数',
    zhao_bad INT NOT NULL DEFAULT 0 COMMENT '差评数',
    zhao_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商业评论分析批次表';

CREATE TABLE IF NOT EXISTS `zhao_review_items` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '明细ID',
    zhao_batch_id INT NOT NULL COMMENT '所属批次ID',
    zhao_seq INT NOT NULL DEFAULT 1 COMMENT '评论序号',
    zhao_content VARCHAR(500) NOT NULL COMMENT '评论原文',
    zhao_level VARCHAR(10) NOT NULL COMMENT '评价：好评/中评/差评',
    zhao_score INT NOT NULL DEFAULT 5 COMMENT '评分 1-10',
    zhao_reason VARCHAR(300) NOT NULL DEFAULT '' COMMENT '评价理由',
    zhao_featured TINYINT(1) NOT NULL DEFAULT 0 COMMENT '是否精选',
    KEY zhao_idx_batch (zhao_batch_id),
    CONSTRAINT zhao_fk_review_batch FOREIGN KEY (zhao_batch_id) REFERENCES zhao_review_batches(zhao_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='商业评论明细表';

DELETE FROM `zhao_review_items`;
DELETE FROM `zhao_review_batches`;

-- 内置示例批次（8 条有真实业务意义的测试数据，已标注 LLM 评价结果）
INSERT INTO `zhao_review_batches` (zhao_id, zhao_name, zhao_total, zhao_good, zhao_mid, zhao_bad, zhao_created_at) VALUES
(1, '内置示例批次（文创商店顾客评论）', 8, 4, 2, 2, NOW());

INSERT INTO `zhao_review_items` (zhao_batch_id, zhao_seq, zhao_content, zhao_level, zhao_score, zhao_reason, zhao_featured) VALUES
(1, 1, '故宫文创店的千里江山折扇太精美了，做工细致，送礼特别有面子！', '好评', 9, '明确表达满意并称赞做工，情感积极', 1),
(1, 2, '店员小姐姐态度特别好，耐心介绍了每件文创的寓意，购物体验满分。', '好评', 9, '称赞服务态度，体验感极佳', 1),
(1, 3, '朝珠耳机很有创意，戴着走在故宫里回头率超高，值得入手。', '好评', 8, '产品有创意且用户满意', 0),
(1, 4, '联名款书签设计雅致，价格也实惠，一次买了五套送朋友。', '好评', 8, '性价比认可，复购意愿强', 0),
(1, 5, '冰箱贴图案好看，就是尺寸比想象中小一点，总体还行。', '中评', 6, '总体认可但有轻微不满', 0),
(1, 6, '包装挺精致，不过发货等了一周才收到，等得有点久。', '中评', 5, '产品尚可但物流体验一般', 0),
(1, 7, '限量款摆件溢价太严重了，三四百块买个树脂摆件不值这个价。', '差评', 3, '对定价明显不满', 1),
(1, 8, '买的口红用了两次就掉漆了，联系客服三天了都没人回复，太失望了。', '差评', 2, '产品质量差且售后不响应', 1);
```

说明：此后用户每次上传 Excel 商业评论，POST /api/zhao/review/upload 会让 LLM 逐条判定后自动写入这两张表（每次上传生成一个新批次）。

## 7. 识图记录表 zhao_vision_records（2026-11-16，自选题目：上传图片返回图片内容）

```sql
CREATE TABLE IF NOT EXISTS `zhao_vision_records` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '记录ID',
    zhao_name VARCHAR(200) NOT NULL COMMENT '图片文件名',
    zhao_size INT NOT NULL DEFAULT 0 COMMENT '图片大小(字节)',
    zhao_model VARCHAR(100) NOT NULL COMMENT '使用的识图模型',
    zhao_result TEXT NOT NULL COMMENT 'LLM 返回的图片内容描述',
    zhao_path VARCHAR(300) NOT NULL DEFAULT '' COMMENT '磁盘存储路径',
    zhao_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '识别时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='LLM识图记录表';

DELETE FROM `zhao_vision_records`;

-- 8 条有真实业务意义的测试数据（内置示例识图记录）
INSERT INTO `zhao_vision_records` (zhao_name, zhao_size, zhao_model, zhao_result, zhao_path, zhao_created_at) VALUES
('内置示例：故宫角楼黄昏.jpg', 1024000, 'Qwen/Qwen3-VL-8B-Instruct', '图片拍摄于黄昏时分，主体是故宫紫禁城西北角的角楼，重檐十字脊结构在夕阳下呈现金色轮廓。角楼倒映在前方的筒子河水面中，天空中呈橙红渐变，岸边有几枝枯柳。整体构图对称，是经典的角楼倒影拍摄机位。', '', NOW()),
('内置示例：太和殿广场.png', 2048000, 'Qwen/Qwen3-VL-8B-Instruct', '画面为太和殿前的开阔广场，地面铺满两至三层青砖，中央御路石雕隐约可见。远景是建在三层汉白玉须弥座上的太和殿，重檐庑殿顶，屋脊两端有正吻。游客稀疏分布在广场上，天空晴朗少云。', '', NOW()),
('内置示例：文创折扇特写.png', 512000, 'Qwen/Qwen3-VL-8B-Instruct', '图片为一件文创折扇的产品特写，扇面展开呈扇形，绘制青绿山水图案，色彩以石青、石绿为主，疑似千里江山图元素。扇骨为竹制深棕色，共约十八根，扇面下方有红色印章式落款。背景为浅灰色纯色。', '', NOW()),
('内置示例：午门检票口.jpg', 1536000, 'Qwen/Qwen3-VL-8B-Instruct', '照片拍摄于午门城台下的检票口，画面中有多组白色隔离栏引导观众排队，游客佩戴口罩有序通过。城墙上悬挂红色灯笼，右侧立有蓝色提示牌，但因分辨率限制文字无法辨认。整体为白天顺光拍摄。', '', NOW()),
('内置示例：雪中琉璃瓦.jpg', 896000, 'Qwen/Qwen3-VL-8B-Instruct', '冬日雪景特写：金黄色琉璃瓦屋檐上覆盖着约两厘米厚的白雪，檐角有仙人走兽装饰，可辨认出五个脊兽。屋檐下方是红色宫墙，墙面有斑驳痕迹。雪花仍在飘落，画面质感柔和。', '', NOW()),
('内置示例：铜狮特写.png', 768000, 'Qwen/Qwen3-VL-8B-Instruct', '图片为一尊青铜狮子的侧面特写，狮子鬃毛卷曲呈螺旋状，颈系铃铛与缨络，右前爪按住绣球。铜身呈深绿色锈色，表面有抚摸留下的光亮痕迹。背景是虚化的红墙与门钉。', '', NOW()),
('内置示例：导览器租借处.jpg', 640000, 'Qwen/Qwen3-VL-8B-Instruct', '画面为电子讲解器租借服务台，柜台上方有黄色底黑色文字的指示牌，可辨认出"电子讲解器"字样与箭头标志。台面上整齐排列多台黑色挂绳讲解器，一名穿蓝色制服的工作人员正在递出设备。', '', NOW()),
('内置示例：御花园连理柏.jpg', 980000, 'Qwen/Qwen3-VL-8B-Instruct', '图片为御花园内的连理柏特写，两株古柏主干在中部愈合为一体，树皮呈纵向深裂纹。树干周围设有圆形木质围栏，围栏上有红色祈愿牌若干。背景是灰色砖地与隐约的亭子轮廓。', '', NOW());
```

说明：用户每次通过前端页面上传图片，POST /api/zhao/vision/upload 会调用硅基流动多模态 VL 模型识图，描述结果与图片路径自动写入本表。

## 8. 语音识别记录表 zhao_voice_records（2026-11-16，自选题目：识别语音）

```sql
CREATE TABLE IF NOT EXISTS `zhao_voice_records` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '记录ID',
    zhao_name VARCHAR(200) NOT NULL COMMENT '音频文件名',
    zhao_size INT NOT NULL DEFAULT 0 COMMENT '音频大小(字节)',
    zhao_model VARCHAR(100) NOT NULL COMMENT '使用的ASR模型',
    zhao_duration INT NOT NULL DEFAULT 0 COMMENT '音频时长(秒)',
    zhao_language VARCHAR(50) NOT NULL DEFAULT '' COMMENT '识别语种',
    zhao_text TEXT NOT NULL COMMENT '识别出的文本',
    zhao_path VARCHAR(300) NOT NULL DEFAULT '' COMMENT '磁盘存储路径',
    zhao_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '识别时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='LLM语音识别记录表';

DELETE FROM `zhao_voice_records`;

-- 8 条有真实业务意义的测试数据（内置示例语音识别记录）
INSERT INTO `zhao_voice_records` (zhao_name, zhao_size, zhao_model, zhao_duration, zhao_language, zhao_text, zhao_path, zhao_created_at) VALUES
('内置示例：故宫欢迎词播报.wav', 445484, 'Qwen/Qwen3-ASR-1.7B', 11, 'Chinese', '你好，欢迎来到故宫博物院。故宫博物院开放时间为早上八点半到下午五点，周一闭馆。', '', NOW()),
('内置示例：购票咨询录音.mp3', 320100, 'Qwen/Qwen3-ASR-1.7B', 18, 'Chinese', '请问旺季门票多少钱一张？我需要预约明天的票，两个人，带一个六岁的小孩，小孩需要买票吗？', '', NOW()),
('内置示例：导游讲解片段.mp3', 512300, 'Qwen/Qwen3-ASR-1.7B', 26, 'Chinese', '现在我们站在太和殿前，这座大殿是紫禁城里等级最高的建筑，重檐庑殿顶，屋脊上有十只脊兽，是唯一的孤例。', '', NOW()),
('内置示例：游客问路录音.wav', 268400, 'Qwen/Qwen3-ASR-1.7B', 9, 'Chinese', '您好，请问珍宝馆怎么走？从这边过去大概要走多久？', '', NOW()),
('内置示例：文创店推荐语音.m4a', 398700, 'Qwen/Qwen3-ASR-1.7B', 15, 'Chinese', '这款千里江山折扇是我们店里卖得最好的文创，扇面用的是青绿山水图案，配礼盒包装，送人很合适。', '', NOW()),
('内置示例：英文导览录音.mp3', 456200, 'Qwen/Qwen3-ASR-1.7B', 20, 'English', 'Welcome to the Forbidden City. The Palace Museum opens at eight thirty in the morning and closes at five in the afternoon.', '', NOW()),
('内置示例：餐饮服务电话录音.wav', 301500, 'Qwen/Qwen3-ASR-1.7B', 12, 'Chinese', '冰窖餐厅中午十一点开始营业，旺季建议提前半小时来取号，套餐里包含烤鸭和宫廷点心。', '', NOW()),
('内置示例：紧急求助录音.mp3', 189600, 'Qwen/Qwen3-ASR-1.7B', 7, 'Chinese', '我家人中暑晕倒了，麻烦快点派医护人员到乾清宫东侧这边来，谢谢！', '', NOW());
```

说明：用户每次通过前端页面上传或录制音频，POST /api/zhao/voice/upload 会调用硅基流动 ASR 接口（Qwen/Qwen3-ASR-1.7B），识别文本、语种、时长与音频路径自动写入本表。

## 9. 用户表 zhao_users（2026-11-19，登录/注册功能）

```sql
CREATE TABLE IF NOT EXISTS `zhao_users` (
    zhao_id INT AUTO_INCREMENT PRIMARY KEY COMMENT '用户ID',
    zhao_username VARCHAR(50) NOT NULL UNIQUE COMMENT '登录用户名',
    zhao_password VARCHAR(100) NOT NULL COMMENT '密码（bcrypt 加密存储）',
    zhao_nickname VARCHAR(50) NOT NULL COMMENT '昵称',
    zhao_phone VARCHAR(20) NOT NULL DEFAULT '' COMMENT '手机号',
    zhao_role VARCHAR(20) NOT NULL DEFAULT '游客' COMMENT '角色',
    zhao_created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '注册时间'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表（登录/注册）';

TRUNCATE TABLE `zhao_users`;

-- 8 条有真实业务意义的测试数据（密码均已使用 bcrypt 加密，密文为演示用，可在登录页用明文验证）
INSERT INTO `zhao_users` (zhao_username, zhao_password, zhao_nickname, zhao_phone, zhao_role, zhao_created_at) VALUES
('admin', '$2b$10$743wKuAsrTFxEwHYVOZVheCB/S/tK/XOtaLgC/w/m7Bk174mQVpaG', '紫禁管理员', '13800000001', '管理员', NOW()),
('zhao_visitor', '$2b$10$F380q0eAXFCA9HaeHDZkyuyv9fBGL.JQcWjjH1dHc.kVsoAGnkzqG', '婉彤的游客号', '13800000002', '游客', NOW()),
('gugong_love', '$2b$10$eweX9iJnPwea2drtg0Z/qOtIG59OYieUfQVJZrhQOTcYwg.4Qk6ZW', '宫墙柳', '13800000003', '游客', NOW()),
('mingqing_001', '$2b$10$71tg9MwIj5mFEYbOhp3OLehAvuRPShZ5zAcjvfMTf7QVchklig55S', '明清史爱好者', '13800000004', '游客', NOW()),
('ticket_buyer', '$2b$10$RE2gjgthwbiLUMyOM7twWuVupsw97uW30V8sUvTY.ip2M.xDGIsUy', '购票小助手', '13800000005', '游客', NOW()),
('docent_lee', '$2b$10$NIJBvjLtZLgLnRkr2iWCjuBW9mjpCQWPeJxfzuRqm.J7FIf1wjmdi', '志愿讲解员', '13800000006', '讲解员', NOW()),
('photo_fan', '$2b$10$SXO7CVMdhH2SC4.UNRV/f.QA4TEmMunAuX9Fi1dLyPq9A6Ta5NG9y', '角楼摄影师', '13800000007', '游客', NOW()),
('culture_fun', '$2b$10$9S8iS7b8MEdhw3an/wYRVO5PB55Y3Iujh6.az6Eoh00uIWFa2zUBe', '文创收集控', '13800000008', '游客', NOW());
```

说明：登录/注册使用本表，密码通过 bcrypt（cost=10）单向加密后存储，登录时用 bcrypt.compare 校验；图形验证码由 svg-captcha 在后端生成，验证码文本存于服务端内存，前端只拿到 svg 与 captchaId，提交时后端比对。测试账号可在登录页用明文密码验证，例如 admin / Admin@123。


============================================================
【2026-11-23 | Supabase 云端数据库（PostgreSQL）新闻列表表】
说明：以下 SQL 在 Supabase 项目 gpplujfwrxlakrergqzd（https://gpplujfwrxlakrergqzd.supabase.co）
的 public schema 中执行，通过 Supabase MCP execute_sql 完成；
连接信息与密钥见项目根目录 database.md，本段 SQL 可整段重放重建。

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

-- ② 开启 RLS 并放行匿名只读（新闻列表公开只读）
alter table public.zhao_news enable row level security;
drop policy if exists "zhao_news_public_read" on public.zhao_news;
create policy "zhao_news_public_read" on public.zhao_news
  for select to anon, authenticated using (true);
grant select on public.zhao_news to anon, authenticated;
comment on table public.zhao_news is '故宫文旅新闻列表表（Supabase 版，前端直连 Data API 只读）';

-- ③ 插入 20 条模拟数据
insert into public.zhao_news (zhao_title, zhao_category, zhao_source, zhao_summary, zhao_views, zhao_published_at) values
('故宫博物院开启“数字故宫”3.0 全景漫游新升级', '数字文博', '新华网', '故宫博物院发布“数字故宫”3.0，观众足不出户即可 4K 全景游览太和殿、乾清宫等核心建筑，新增 120 处殿宇室内场景。', 158230, '2026-11-18 09:30:00+08'),
('紫禁城600年大展“丹宸永固”延展一个月', '展览资讯', '人民网', '因观众反响热烈，故宫博物院宣布原定闭幕的“丹宸永固——紫禁城建成六百年”大展延期一个月，预约通道已同步开放。', 98650, '2026-11-16 14:00:00+08'),
('故宫文创年销售额突破15亿，国潮产品占六成', '文创产业', '央视新闻', '故宫博物院发布年度文创报告，文创产品年销售额再创新高，以年轻消费群体为主的国潮系列产品贡献约六成营收。', 132470, '2026-11-15 10:20:00+08'),
('AI 导览员“小宫”上线，支持方言讲解与儿童模式', '智慧旅游', '科技日报', '故宫智能导览助手“小宫”正式上线，支持普通话、粤语等方言讲解与儿童专属讲解模式，覆盖全院 200 余处景点。', 87340, '2026-11-14 08:50:00+08'),
('故宫门票实行全程预约制，每日限量8万人', '参观服务', '北京日报', '故宫博物院发布公告，门票继续实行实名制预约参观，旺季每日限额 8 万人，未预约观众将无法入院。', 210590, '2026-11-12 16:30:00+08'),
('故宫文物医院首次向公众开放预约参观', '文物保护', '光明网', '被誉为“文物三甲医院”的故宫文物医院首次面向公众开放预约，观众可近距离观看文物修复全过程。', 76540, '2026-11-10 11:00:00+08'),
('故宫与敦煌研究院签署数字资源共建协议', '馆际合作', '新华网', '故宫博物院与敦煌研究院签署战略合作协议，双方将在文物数字化采集、洞窟虚拟复原等领域共享技术与资源。', 54820, '2026-11-08 09:15:00+08'),
('雪后故宫美如画，官方发布最佳机位摄影攻略', '游览攻略', '故宫官方公众号', '初雪过后故宫银装素裹，官方发布金水桥、角楼、慈宁宫花园等最佳拍摄机位与开放时段攻略。', 187360, '2026-11-06 18:00:00+08'),
('故宫博物院推出“夜间开放”试点，每周五延时闭馆', '参观服务', '人民网', '故宫博物院宣布启动夜间开放试点，每周五延时闭馆至 20:30，并配套推出夜间灯光导览与主题演出。', 165890, '2026-11-04 12:00:00+08'),
('故宫古建彩画修复技术应用AR复原技术', '文物保护', '科技日报', '故宫古建彩画修复项目引入 AR 增强现实技术，观众扫描建筑即可看到彩画百年前的原貌复原效果。', 63210, '2026-11-02 10:40:00+08'),
('故宫出版《故宫建筑图典》典藏版上市', '图书出版', '央视新闻', '《故宫建筑图典》典藏版正式上市，收录 1200 张高清古建测绘图与 300 组构件大样图，首批限量发售。', 41570, '2026-10-31 09:00:00+08'),
('故宫口红、故宫日历等爆款文创迎来 2027 新款', '文创产业', '北京青年报', '2027 年款《故宫日历》与新一代故宫口红系列曝光，设计灵感取自院藏宋代花鸟画，预售首日破十万册。', 152340, '2026-10-29 14:30:00+08'),
('故宫钟表馆完成升级改造，新增互动机械钟装置', '展览资讯', '新华网', '钟表馆完成为期半年的升级改造，新增可互动的机械钟模型与“钟表修复师的一天”沉浸展区。', 58960, '2026-10-27 11:20:00+08'),
('故宫借助区块链技术为数字藏品确权', '数字科技', '科技日报', '故宫博物院联合技术企业利用区块链为数字藏品确权，首批 5000 份“千里江山”数字藏品即将上线。', 71240, '2026-10-25 16:10:00+08'),
('故宫研学课程走进全国100所中小学', '教育研学', '光明网', '故宫博物院“馆校合作”研学课程已覆盖全国 100 所中小学，内容包括古建营造、文物修复体验等。', 46820, '2026-10-23 09:40:00+08'),
('故宫角楼咖啡推出“紫禁城四季”主题新品', '餐饮文创', '北京日报', '角楼咖啡推出“紫禁城四季”限定系列，春樱、夏荷、秋桂、冬雪四款主题饮品同步上市。', 88540, '2026-10-21 13:00:00+08'),
('故宫上线多语种智慧小程序，覆盖10国语言', '智慧旅游', '央视新闻', '故宫多语种智慧导览小程序上线，新增法语、德语、阿拉伯语等共 10 国语言与无障碍导览模式。', 93450, '2026-10-19 10:00:00+08'),
('太和殿广场启动年度保养，部分区域临时围挡', '参观提示', '故宫官方公众号', '太和殿广场启动年度保养工程，东西两侧区域临时围挡施工，游客参观动线临时调整，预计工期 20 天。', 32870, '2026-10-17 08:30:00+08'),
('故宫博物院获国际博物馆协会“最佳数字创新奖”', '荣誉奖项', '新华网', '国际博物馆协会揭晓年度奖项，故宫博物院凭借“全景故宫”数字项目获得最佳数字创新奖。', 65310, '2026-10-15 15:00:00+08'),
('故宫年终大展“国子文脉”即将开展', '展览资讯', '人民网', '故宫年终大展“国子文脉——历代进士文化艺术联展”将于 12 月在午门展厅开展，汇集院藏科举文物精品。', 107480, '2026-10-13 09:20:00+08');
============================================================


============================================================
【2026-11-26 | Supabase zhao_news 表新增配图列（新闻列表图片）】
说明：通过 Supabase MCP execute_sql 在 public.zhao_news 上执行；
8 张配图为 AI 生成本地图片（frontend/images/news/zhao_cover_*.jpg），
完整映射语句见根目录 database.md 第 3 节，此处记录可重放 SQL：

-- 新增配图列
alter table public.zhao_news add column if not exists zhao_cover text not null default '';

-- 按分类映射图片路径（14 个分类 → 8 张主题图）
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

-- 前端图片文件清单（frontend/images/news/）：
-- zhao_cover_shuzi.jpg   数字文博/数字科技：数字全景漫游展厅
-- zhao_cover_zhanlan.jpg 展览资讯/荣誉奖项：文物展柜展厅
-- zhao_cover_wenchuang.jpg 文创产业/餐饮文创：口红日历文创产品
-- zhao_cover_zhihui.jpg  智慧旅游/教育研学：AR 导览游览
-- zhao_cover_fuwu.jpg    参观服务/参观提示：午门入口人流
-- zhao_cover_baohu.jpg   文物保护/馆际合作：青花瓶修复
-- zhao_cover_xue.jpg     游览攻略：雪后角楼
-- zhao_cover_tushu.jpg   图书出版：故宫建筑图书
============================================================

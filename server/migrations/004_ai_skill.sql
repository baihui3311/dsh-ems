-- 004_ai_skill.sql —— 个人版设备：Skill 技能驱动表与内置默认技能

CREATE TABLE IF NOT EXISTS T_DEV_AiSkill (
  FID INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  trigger_keywords TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  prompt_template TEXT NOT NULL,
  use_kb INTEGER NOT NULL DEFAULT 1,
  use_memory INTEGER NOT NULL DEFAULT 1,
  enabled INTEGER NOT NULL DEFAULT 1,
  is_builtin INTEGER NOT NULL DEFAULT 0,
  hit_count INTEGER NOT NULL DEFAULT 0,
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

INSERT INTO T_DEV_AiSkill (name, trigger_keywords, description, prompt_template, use_kb, use_memory, enabled, is_builtin)
SELECT '设备点检与保养顾问', '点检,保养,润滑,巡检,清洁,周期,计划,维护', '根据设备运行周期与知识库保养规范，结合用户习惯生成标准点检/保养清单与执行建议。',
'请严格按「设备点检与保养顾问」SOP 输出：
1. 明确点检/保养项目、检查标准、润滑油品与周期要求；
2. 核对当前本地设备台账中已到期或临近保养的设备编号；
3. 给出可落地的现场作业步骤与安全注意事项；
4. 标注引用的知识库文档与用户偏好记忆。', 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM T_DEV_AiSkill WHERE name = '设备点检与保养顾问');

INSERT INTO T_DEV_AiSkill (name, trigger_keywords, description, prompt_template, use_kb, use_memory, enabled, is_builtin)
SELECT '设备故障与报修诊断', '故障,报警,异响,温升,漏油,停机,报修,维修,振动', '结合设备维修手册与故障经验，结构化排查故障根因并给出应急处理与整改措施。',
'请严格按「设备故障与报修诊断」SOP 输出：
1. 列出最可能的 3 个根因（按概率排序：电气/控制、机械/传动、液压/气动/冷却）；
2. 给出可落地的现场排查与安全隔离步骤；
3. 如涉及具体设备编号，提示是否需要发起设备报修单或停机单。', 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM T_DEV_AiSkill WHERE name = '设备故障与报修诊断');

INSERT INTO T_DEV_AiSkill (name, trigger_keywords, description, prompt_template, use_kb, use_memory, enabled, is_builtin)
SELECT '设备运行参数与工艺顾问', '参数,转速,压力,温度,功率,开机,调试,操作规程,规范', '优先检索本地知识库设备操作规程与工艺参数标准，给出带出处引用的标准答案。',
'请严格按「设备运行参数与工艺顾问」SOP 输出：
1. 优先依据本地知识库检索到的操作规程与参数标准回答，不得编造未提及的参数；
2. 用分点清单清晰呈现开机/调试/运行参数范围及注意事项；
3. 在末尾标明引用的知识库文档名称。', 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM T_DEV_AiSkill WHERE name = '设备运行参数与工艺顾问');

INSERT INTO T_DEV_AiSkill (name, trigger_keywords, description, prompt_template, use_kb, use_memory, enabled, is_builtin)
SELECT '设备寿命与备件预警', '预警,寿命,备件,老化,健康度,报废,更换,库存', '基于本地设备台账实时统计，识别低寿命风险设备与关键备件需求并生成行动清单。',
'请严格按「设备寿命与备件预警」SOP 输出：
1. 汇总当前设备台账总数、运行中/异常停机与预警数量；
2. 逐条列出保养到期或剩余寿命低于报警线的重点设备编号；
3. 结合用户规则给出下一步优先处理建议（备件申购 / 计划大修 / 报废评估）。', 1, 1, 1, 1
WHERE NOT EXISTS (SELECT 1 FROM T_DEV_AiSkill WHERE name = '设备寿命与备件预警');

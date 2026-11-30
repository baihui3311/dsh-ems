// server/sqlite/personal.push.js —— 个人版设备下推规则（R1..R8）与执行器
export const PUSH_RULES = [
  // —— 维修主线：设备档案 → 报修单 → 维修任务单 → 维修记录 ——
  { FRuleID: 'R1', src: '203001', tgt: '203030', tgtName: '设备报修单', headMap: { 报修设备: '设备编号' } },
  { FRuleID: 'R2', src: '203030', tgt: '203031', tgtName: '设备维修任务单', headMap: { 设备编码: '报修设备', 来源报修单号: '报修单号', 报修内容: '故障描述' } },
  { FRuleID: 'R3', src: '203031', tgt: '203033', tgtName: '设备维修记录', headMap: { 设备编码: '设备编码', 来源任务单号: '单据编号', 维修类型: '维修类型', 维修内容: '报修内容', 负责人: '接收人' } },
  // —— 点检链：点检方案(含B1) → 点检任务单 → 点检记录 ——
  {
    FRuleID: 'R4', src: '203011', tgt: '203014', tgtName: '设备点检任务单',
    headMap: { 设备编码: '设备编码', 点检方案编码: '点检方案编码' },
    bodyMap: { B1: { 点检项目类型: '点检项目类型', 点检项目编码: '点检项目编码', 点检项目: '点检项目', 点检要求: '点检要求', 点检标准: '点检标准', 备注: '备注' } },
  },
  {
    FRuleID: 'R5', src: '203014', tgt: '203016', tgtName: '设备点检记录',
    headMap: { 设备编码: '设备编码', 点检方案编码: '点检方案编码', 来源任务单号: '单据编号' },
    bodyMap: { B1: { 点检项目类型: '点检项目类型', 点检项目编码: '点检项目编码', 点检项目: '点检项目', 点检要求: '点检要求', 点检数值: '点检数值', 点检结果: '点检结果', 备注: '备注' } },
  },
  // —— 保养链：保养方案(含B1) → 保养任务单 → 保养记录 ——
  {
    FRuleID: 'R6', src: '203021', tgt: '203024', tgtName: '设备保养任务单',
    headMap: { 设备编码: '设备编码', 保养方案编码: '保养方案编码' },
    bodyMap: { B1: { 保养项目类型: '保养项目类型', 保养项目编码: '保养项目编码', 保养项目: '保养项目', 保养要求: '保养要求', 备注: '备注' } },
  },
  {
    FRuleID: 'R7', src: '203024', tgt: '203026', tgtName: '设备保养记录',
    headMap: { 设备编码: '设备编码', 保养方案编码: '保养方案编码', 来源任务单号: '单据编号' },
    bodyMap: { B1: { 保养项目类型: '保养项目类型', 保养项目编码: '保养项目编码', 保养项目: '保养项目', 保养要求: '保养要求', 保养结果: '保养结果', 备注: '备注' } },
    bodyValueMap: { B1: { 保养结果: { 合格: '正常', 不合格: '异常' } } },
  },
  // —— 停机 → 允产闭环 ——
  { FRuleID: 'R8', src: '203047', tgt: '203049', tgtName: '设备允产单', headMap: { 设备编码: '设备编码', 设备名称: '设备名称', 来源停机单号: '单据编号' } },
]

export function convertRulesFor(strFunc) {
  const src = String(strFunc)
  return PUSH_RULES.filter((r) => r.src === src)
    .map((r) => ({ FRuleID: r.FRuleID, FTargetFormNumber: r.tgt, FTargetName: r.tgtName }))
}

function rowIdOf(row) {
  if (!row || typeof row !== 'object') return ''
  return String(row['单据内码'] ?? row.FInterID ?? '')
}

function pickByMap(src, map) {
  const out = {}
  for (const [tgtKey, srcKey] of Object.entries(map)) {
    const v = src[srcKey]
    if (v !== undefined && v !== null && v !== '') out[tgtKey] = v
  }
  return out
}

export function buildPushNextRow(adapter, source) {
  const strFunc = String(source && source.strFunc || '')
  const ruleId = String(source && source.FRuleID || '')
  const rule = PUSH_RULES.find((r) => r.src === strFunc && r.FRuleID === ruleId)
  if (!rule) throw new Error('未知下推规则，请刷新页面后重试')
  const rows = Array.isArray(source.Rows) ? source.Rows : []
  const fid = rowIdOf(rows[0])
  if (fid === '') throw new Error('请先选择要下推的源单据行')
  const isDevSrc = rule.src === '203001'
  const srcRow = isDevSrc ? adapter.getDevice(fid) : adapter.getPage(rule.src, fid)
  if (!srcRow) throw new Error('源单据不存在或已被删除')
  const next = { H: [pickByMap(srcRow, rule.headMap)] }
  if (rule.bodyMap) {
    const srcBodies = isDevSrc ? {} : adapter.getPageBodies(rule.src, fid)
    for (const [tab, map] of Object.entries(rule.bodyMap)) {
      const srcRows = Array.isArray(srcBodies[tab]) ? srcBodies[tab] : []
      const vmap = (rule.bodyValueMap && rule.bodyValueMap[tab]) || null
      next[tab] = srcRows.map((r) => {
        const picked = pickByMap(r, map)
        if (vmap) {
          for (const [col, tbl] of Object.entries(vmap)) {
            if (picked[col] != null && tbl[String(picked[col])] !== undefined) picked[col] = tbl[String(picked[col])]
          }
        }
        return picked
      })
    }
  }
  return next
}

// server/sqlite/personal.ai.js —— 设备个人版 AI 配置与本地离线分析引擎
export function getAiConfig(adapter) {
  return {
    ok: true,
    provider: adapter.getSetting('ai.provider', 'local'),
    baseUrl: adapter.getSetting('ai.baseUrl', ''),
    model: adapter.getSetting('ai.model', ''),
    hasKey: Boolean(adapter.getSetting('ai.apiKey', '')),
  }
}

export function saveAiConfig(adapter, body = {}) {
  if (body.provider !== undefined) adapter.setSetting('ai.provider', String(body.provider || 'local'))
  if (body.baseUrl !== undefined) adapter.setSetting('ai.baseUrl', String(body.baseUrl || ''))
  if (body.model !== undefined) adapter.setSetting('ai.model', String(body.model || ''))
  if (body.apiKey !== undefined && String(body.apiKey) !== '***') adapter.setSetting('ai.apiKey', String(body.apiKey || ''))
  return getAiConfig(adapter)
}

export function analyzeLocal(adapter, question = '') {
  const st = adapter.stats()
  const list = adapter.listDevices({ pageSize: 1000 }).head
  const q = String(question || '').trim()
  const warns = list.filter((d) => {
    const design = Number(d['设计寿命']) || 0
    const remain = Number(d['剩余寿命']) || 0
    const warn = Number(d['寿命报警线']) || 0
    const pct = d['剩余寿命百分比']
    return (design > 0 && warn > 0 && remain <= warn) || (pct != null && pct < 10)
  })
  const maintDue = list.filter((d) => d['距下次保养时长'] != null && Number(d['距下次保养时长']) <= 0)
  const lines = [
    `当前设备总数 **${st.total}** 台（正常/运行中 ${st.running} 台，异常/停机/维保 ${st.abnormal} 台）。`,
    `保养到期预警：**${maintDue.length}** 台${maintDue.length ? '（' + maintDue.slice(0, 5).map((d) => d['设备编号']).join('、') + '）' : ''}。`,
    `寿命预警：**${warns.length}** 台${warns.length ? '（' + warns.slice(0, 5).map((d) => `${d['设备编号']}(余${d['剩余寿命']}h)`).join('、') + '）' : ''}。`,
  ]
  if (q) lines.unshift(`关于「${q}」的本地设备台账分析：`)
  return { ok: true, mode: 'local', answer: lines.join('\n'), stats: st }
}

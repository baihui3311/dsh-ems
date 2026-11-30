// server/sqlite/personal.tools.js —— DSH Agent 工具注册（个人版设备）
export function registerPersonalTools(ctx, adapter) {
  if (!ctx || !ctx.tools || typeof ctx.tools.register !== 'function') return
  const tools = [
    {
      name: 'm10_device_personal_list',
      description: '查询本地个人版设备台账列表（支持关键字搜索，返回设备编号/名称/状态/累计运行时长/剩余寿命）。',
      parameters: { type: 'object', properties: { keyword: { type: 'string' }, pageSize: { type: 'number' } } },
      execute: async (args = {}) => adapter.listDevices({ keyword: args.keyword || '', pageSize: args.pageSize || 20 }),
    },
    {
      name: 'm10_device_personal_stats',
      description: '获取本地个人版设备概览统计（总数、运行中、异常/停机、保养到期、寿命预警）。',
      parameters: { type: 'object', properties: {} },
      execute: async () => adapter.stats(),
    },
    {
      name: 'm10_device_personal_get',
      description: '按设备编号查询单台设备档案详情（含剩余寿命、距下次保养时长）。',
      parameters: { type: 'object', properties: { code: { type: 'string' } }, required: ['code'] },
      execute: async (args = {}) => adapter.getDeviceByCode(args.code) || { error: '未找到设备' },
    },
  ]
  for (const t of tools) {
    try { ctx.tools.register(t) } catch { /* ignore */ }
  }
}

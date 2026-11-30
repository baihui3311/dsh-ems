// server/sqlite/personal.report.js —— 个人版设备 16 张报表引擎（单表 + 多表，对齐企业设备 D001..D023）
const COL = (name, { num = false, title } = {}) => ({
  name, field: name, title: title || name, fix: '', type: 'normal',
  contentTip: true, must: false, edit: false, hide: false,
  valueType: num ? 'System.Decimal' : 'System.String',
})

const FILTER_DEV = { 列名: '设备编码', 数据类型: 'Varchar', 类型: 'H', 数据字段: '设备编码', FTABNumber: 'H' }
const FILTER_KW = { 列名: '关键字', 数据类型: 'Varchar', 类型: 'H', 数据字段: '关键字', FTABNumber: 'H' }
const FILTER_FROM = { 列名: '开始日期', 数据类型: 'Date', 类型: 'H', 数据字段: '开始日期', FTABNumber: 'H' }
const FILTER_TO = { 列名: '结束日期', 数据类型: 'Date', 类型: 'H', 数据字段: '结束日期', FTABNumber: 'H' }

const cond = (filterForm, { devCol, dateCol, kwCols = [] }) => {
  const ff = filterForm && typeof filterForm === 'object' ? filterForm : {}
  const where = []
  const params = []
  const dev = String(ff['设备编码'] || ff['设备编号'] || '').trim()
  if (dev && devCol) { where.push(`${devCol} LIKE ?`); params.push(`%${dev}%`) }
  const kw = String(ff['关键字'] || '').trim()
  if (kw && kwCols.length) {
    where.push(`(${kwCols.map((c) => `${c} LIKE ?`).join(' OR ')})`)
    for (let i = 0; i < kwCols.length; i++) params.push(`%${kw}%`)
  }
  const from = String(ff['开始日期'] || '').trim()
  const to = String(ff['结束日期'] || '').trim()
  if (from && dateCol) { where.push(`${dateCol} >= ?`); params.push(from) }
  if (to && dateCol) { where.push(`${dateCol} <= ?`); params.push(to.length === 10 ? `${to} 23:59:59` : to) }
  return { sql: where.length ? ' AND ' + where.join(' AND ') : '', params }
}

export const REPORT_DEFS = {
  D007: {
    name: '设备点检报表', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('单号'), COL('设备编码'), COL('设备名称'), COL('点检方案'), COL('点检开始时间'), COL('点检结束时间'), COL('执行时长', { num: true }), COL('处理人'), COL('备注')],
    query(db, ff) {
      const c = cond(ff, { devCol: 'r.FDevNumber', dateCol: 'r.FCreateDate', kwCols: ['r.FBillNo', 'r.FDevNumber', 'e.FName', 'r.FOperatEmp'] })
      return db.prepare(`select r.FBillNo as 单号, r.FDevNumber as 设备编码, coalesce(e.FName,'') as 设备名称, r.FScheNumber as 点检方案,
        r.FChkStartTime as 点检开始时间, r.FChkEndTime as 点检结束时间, r.FDuration as 执行时长, r.FOperatEmp as 处理人, r.FNote as 备注
        from T_ME_CheckRecord r left join T_ME_Equipment e on e.FDevNumber = r.FDevNumber and e.deleted_at is null
        where r.deleted_at is null${c.sql} order by r.FInterID desc`).all(...c.params)
    },
  },
  D013: {
    name: '设备保养报表', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('单号'), COL('设备编码'), COL('设备名称'), COL('保养方案'), COL('保养开始时间'), COL('保养结束时间'), COL('执行时长', { num: true }), COL('处理人'), COL('备注')],
    query(db, ff) {
      const c = cond(ff, { devCol: 'r.FDevNumber', dateCol: 'r.FCreateDate', kwCols: ['r.FBillNo', 'r.FDevNumber', 'e.FName', 'r.FOperatEmp'] })
      return db.prepare(`select r.FBillNo as 单号, r.FDevNumber as 设备编码, coalesce(e.FName,'') as 设备名称, r.FScheNumber as 保养方案,
        r.FMainStartTime as 保养开始时间, r.FMainEndTime as 保养结束时间, r.FDuration as 执行时长, r.FOperatEmp as 处理人, r.FNote as 备注
        from T_ME_MainRecord r left join T_ME_Equipment e on e.FDevNumber = r.FDevNumber and e.deleted_at is null
        where r.deleted_at is null${c.sql} order by r.FInterID desc`).all(...c.params)
    },
  },
  D014: {
    name: '设备报修报表', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('报修单号'), COL('设备编码'), COL('设备名称'), COL('故障描述'), COL('故障级别'), COL('报修人'), COL('报修日期'), COL('处理状态'), COL('维修负责人'), COL('完成日期'), COL('处理结果'), COL('维修费用', { num: true })],
    query(db, ff) {
      const c = cond(ff, { devCol: 'r.FDevNumber', dateCol: 'r.FCreateDate', kwCols: ['r.FBillNo', 'r.FDevNumber', 'e.FName', 'r.FFaultDesc'] })
      return db.prepare(`select r.FBillNo as 报修单号, r.FDevNumber as 设备编码, coalesce(e.FName,'') as 设备名称, r.FFaultDesc as 故障描述,
        r.FFaultLevel as 故障级别, r.FRPTRepairerEmp as 报修人, r.FRepairDate as 报修日期, r.FStatus as 处理状态,
        r.FHandler as 维修负责人, r.FFinishDate as 完成日期, r.FResult as 处理结果, r.cost as 维修费用
        from T_ME_Repair r left join T_ME_Equipment e on e.FDevNumber = r.FDevNumber and e.deleted_at is null
        where r.deleted_at is null${c.sql} order by r.FInterID desc`).all(...c.params)
    },
  },
  D015: {
    name: '设备维修报表', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('维修单号'), COL('设备编码'), COL('设备名称'), COL('维修类型'), COL('维修内容'), COL('故障原因'), COL('负责人'), COL('维修日期'), COL('维修结果'), COL('维修费用', { num: true })],
    query(db, ff) {
      const c = cond(ff, { devCol: 'r.FDevNumber', dateCol: 'r.FCreateDate', kwCols: ['r.FBillNo', 'r.FDevNumber', 'e.FName', 'r.FRepairContent'] })
      return db.prepare(`select r.FBillNo as 维修单号, r.FDevNumber as 设备编码, coalesce(e.FName,'') as 设备名称, r.FServerType as 维修类型,
        r.FRepairContent as 维修内容, r.FReversoContext as 故障原因, coalesce(nullif(r.FPrincipal,''), r.FOperatEmp) as 负责人,
        r.FRepairDate as 维修日期, r.FResult as 维修结果, r.FCost as 维修费用
        from T_ME_Server r left join T_ME_Equipment e on e.FDevNumber = r.FDevNumber and e.deleted_at is null
        where r.deleted_at is null${c.sql} order by r.FInterID desc`).all(...c.params)
    },
  },
  D011: {
    name: '设备停机记录', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('停机单号'), COL('设备编码'), COL('设备名称'), COL('停机前状态'), COL('停机原因'), COL('申请人'), COL('停机时间'), COL('预计恢复时间')],
    query(db, ff) {
      const c = cond(ff, { devCol: 'r.FDevNumber', dateCol: 'r.FCreateDate', kwCols: ['r.FBillNo', 'r.FDevNumber', 'r.FDevName', 'r.FStopReason'] })
      return db.prepare(`select r.FBillNo as 停机单号, r.FDevNumber as 设备编码, r.FDevName as 设备名称, r.FBeforeStatus as 停机前状态,
        r.FStopReason as 停机原因, r.FApplyEmp as 申请人, r.FApplyTime as 停机时间, r.FPlanResumeTime as 预计恢复时间
        from T_ME_PowerOffApply r where r.deleted_at is null${c.sql} order by r.FInterID desc`).all(...c.params)
    },
  },
  D012: {
    name: '设备允产记录', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('允产单号'), COL('设备编码'), COL('设备名称'), COL('来源停机单号'), COL('允产人'), COL('允产时间'), COL('验证结果'), COL('备注')],
    query(db, ff) {
      const c = cond(ff, { devCol: 'r.FDevNumber', dateCol: 'r.FCreateDate', kwCols: ['r.FBillNo', 'r.FDevNumber', 'r.FDevName', 'r.FAllowEmp'] })
      return db.prepare(`select r.FBillNo as 允产单号, r.FDevNumber as 设备编码, r.FDevName as 设备名称, r.FSourceBillNo as 来源停机单号,
        r.FAllowEmp as 允产人, r.FAllowTime as 允产时间, r.FResult as 验证结果, r.FNote as 备注
        from T_ME_AllowProd r where r.deleted_at is null${c.sql} order by r.FInterID desc`).all(...c.params)
    },
  },
  D010: {
    name: '设备寿命报表', multi: false,
    filters: [FILTER_DEV, FILTER_KW],
    columns: [COL('设备编号'), COL('设备名称'), COL('规格型号'), COL('状态'), COL('设计寿命(小时)', { num: true }), COL('累计运行时长(小时)', { num: true }), COL('剩余寿命(小时)', { num: true }), COL('使用率%', { num: true })],
    query(db, ff) {
      const c = cond(ff, { devCol: 'FDevNumber', kwCols: ['FDevNumber', 'FName', 'FModel'] })
      return db.prepare(`select FDevNumber as 设备编号, FName as 设备名称, FModel as 规格型号, FDevStatus as 状态,
        FDesignLife as '设计寿命(小时)', used_hours as '累计运行时长(小时)', max(0, round(FDesignLife - used_hours, 2)) as '剩余寿命(小时)',
        round(used_hours * 100.0 / nullif(FDesignLife, 0), 1) as '使用率%'
        from T_ME_Equipment where deleted_at is null${c.sql} order by FInterID desc`).all(...c.params)
    },
  },
  D009: {
    name: '设备盘点记录', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('盘点单号'), COL('盘点日期'), COL('盘点人员'), COL('设备编码'), COL('设备名称'), COL('帐存数量', { num: true }), COL('盘点数量', { num: true }), COL('盈亏差额', { num: true }), COL('存放地点')],
    query(db, ff) {
      const c = cond(ff, { devCol: 'e.FDevNumber', dateCol: 'h.FCreateDate', kwCols: ['h.FBillNo', 'e.FDevNumber', 'e.FDevName'] })
      return db.prepare(`select h.FBillNo as 盘点单号, h.FDate as 盘点日期, h.FEmp as 盘点人员, e.FDevNumber as 设备编码,
        e.FDevName as 设备名称, e.FAccountQty as 帐存数量, e.FStocktakQty as 盘点数量, (e.FStocktakQty - e.FAccountQty) as 盈亏差额, e.FPosition as 存放地点
        from T_ME_Stocktaking h join T_ME_StocktakingEntry e on e.FInterID = h.FInterID
        where h.deleted_at is null${c.sql} order by h.FInterID desc`).all(...c.params)
    },
  },
  D001: {
    name: '日常业务处理记录', multi: false,
    filters: [FILTER_DEV, FILTER_KW],
    columns: [COL('业务类型'), COL('单据编号'), COL('设备编码'), COL('设备名称'), COL('经办人'), COL('业务日期'), COL('说明')],
    query(db, ff) {
      const dev = String((ff && (ff['设备编码'] || ff['设备编号'])) || '').trim()
      const kw = String((ff && ff['关键字']) || '').trim()
      const rows = db.prepare(`
        select '停机' as 业务类型, FBillNo as 单据编号, FDevNumber as 设备编码, FDevName as 设备名称, FApplyEmp as 经办人, FApplyTime as 业务日期, FStopReason as 说明 from T_ME_PowerOffApply where deleted_at is null
        union all
        select '允产' as 业务类型, FBillNo, FDevNumber, FDevName, FAllowEmp, FAllowTime, FResult from T_ME_AllowProd where deleted_at is null
        union all
        select '迁移' as 业务类型, FBillNo, FDevNumber, FDevName, FMoveEmp, FMoveDate, (FOldPlace || ' -> ' || FNewPlace) from T_ME_Move where deleted_at is null
        union all
        select '报废' as 业务类型, FBillNo, FDevNumber, FDevName, FApplyEmp, FApplyTime, FScrapReason from T_ME_Scrap where deleted_at is null
        order by 业务日期 desc, 单据编号 desc
      `).all()
      return rows.filter((r) => (!dev || String(r['设备编码']).includes(dev)) && (!kw || Object.values(r).some((v) => String(v).includes(kw))))
    },
  },
  D003: {
    name: '故障次数统计', multi: true,
    filters: [FILTER_DEV, FILTER_KW],
    columns: [COL('设备编码'), COL('设备名称'), COL('报修次数', { num: true }), COL('维修次数', { num: true }), COL('累计维修费用', { num: true })],
    detailTabs: [{ key: 'T1', name: '故障报修明细', columns: [COL('报修单号'), COL('故障描述'), COL('故障级别'), COL('处理状态'), COL('维修费用', { num: true }), COL('报修日期')] }],
    query(db, ff) {
      const c = cond(ff, { devCol: 'e.FDevNumber', kwCols: ['e.FDevNumber', 'e.FName'] })
      return db.prepare(`select e.FDevNumber as 设备编码, e.FName as 设备名称,
        (select count(*) from T_ME_Repair r where r.FDevNumber = e.FDevNumber and r.deleted_at is null) as 报修次数,
        (select count(*) from T_ME_Server s where s.FDevNumber = e.FDevNumber and s.deleted_at is null) as 维修次数,
        coalesce((select sum(s.FCost) from T_ME_Server s where s.FDevNumber = e.FDevNumber and s.deleted_at is null), 0) as 累计维修费用
        from T_ME_Equipment e where e.deleted_at is null${c.sql} order by 报修次数 desc, e.FInterID desc`).all(...c.params)
    },
    detail(db, row) {
      const code = String((row && (row['设备编码'] || row.FDevNumber)) || '')
      return {
        T1: db.prepare(`select FBillNo as 报修单号, FFaultDesc as 故障描述, FFaultLevel as 故障级别, FStatus as 处理状态, cost as 维修费用, FRepairDate as 报修日期
          from T_ME_Repair where FDevNumber = ? and deleted_at is null order by FInterID desc`).all(code),
      }
    },
  },
  D005: {
    name: '故障原因统计', multi: false,
    filters: [FILTER_KW],
    columns: [COL('故障原因'), COL('发生次数', { num: true }), COL('累计维修费用', { num: true })],
    query(db, ff) {
      const kw = String((ff && ff['关键字']) || '').trim()
      const w = kw ? ' and FReversoContext like ?' : ''
      return db.prepare(`select coalesce(nullif(FReversoContext,''), '未填写') as 故障原因, count(*) as 发生次数, coalesce(sum(FCost), 0) as 累计维修费用
        from T_ME_Server where deleted_at is null${w} group by 故障原因 order by 发生次数 desc`).all(...(kw ? [`%${kw}%`] : []))
    },
  },
  D016: {
    name: '保养执行报表', multi: false,
    filters: [FILTER_DEV, FILTER_KW],
    columns: [COL('设备编码'), COL('设备名称'), COL('保养任务数', { num: true }), COL('已执行保养数', { num: true }), COL('累计运行时长', { num: true }), COL('保养周期', { num: true }), COL('上次保养时长', { num: true })],
    query(db, ff) {
      const c = cond(ff, { devCol: 'e.FDevNumber', kwCols: ['e.FDevNumber', 'e.FName'] })
      return db.prepare(`select e.FDevNumber as 设备编码, e.FName as 设备名称,
        (select count(*) from T_ME_MainTask t where t.FDevNumber = e.FDevNumber and t.deleted_at is null) as 保养任务数,
        (select count(*) from T_ME_MainRecord r where r.FDevNumber = e.FDevNumber and r.deleted_at is null) as 已执行保养数,
        e.used_hours as 累计运行时长, e.maint_interval_hours as 保养周期, e.last_maint_hours as 上次保养时长
        from T_ME_Equipment e where e.deleted_at is null${c.sql} order by e.FInterID desc`).all(...c.params)
    },
  },
  D002: {
    name: '人员任务统计', multi: true,
    filters: [FILTER_KW],
    columns: [COL('人员'), COL('点检任务数', { num: true }), COL('保养任务数', { num: true }), COL('维修任务数', { num: true }), COL('合计', { num: true })],
    detailTabs: [{ key: 'T1', name: '任务明细', columns: [COL('任务类型'), COL('单据编号'), COL('设备编码'), COL('创建时间')] }],
    query(db, ff) {
      const kw = String((ff && ff['关键字']) || '').trim()
      const map = new Map()
      const bump = (emp, k) => {
        const name = String(emp || '').trim() || '未指派'
        if (!map.has(name)) map.set(name, { 人员: name, 点检任务数: 0, 保养任务数: 0, 维修任务数: 0, 合计: 0 })
        map.get(name)[k] += 1
        map.get(name)['合计'] += 1
      }
      for (const r of db.prepare('select FReceiverEmp from T_ME_CheckTask where deleted_at is null').all()) bump(r.FReceiverEmp, '点检任务数')
      for (const r of db.prepare('select FReceiverEmp from T_ME_MainTask where deleted_at is null').all()) bump(r.FReceiverEmp, '保养任务数')
      for (const r of db.prepare('select FReceiverEmp from T_ME_ServerTask where deleted_at is null').all()) bump(r.FReceiverEmp, '维修任务数')
      return [...map.values()].filter((x) => !kw || x['人员'].includes(kw)).sort((a, b) => b['合计'] - a['合计'])
    },
    detail(db, row) {
      const emp = String((row && row['人员']) || '')
      const condEmp = emp === '未指派' ? "(FReceiverEmp = '' or FReceiverEmp is null)" : 'FReceiverEmp = ?'
      const args = emp === '未指派' ? [] : [emp]
      return {
        T1: [
          ...db.prepare(`select '点检任务' as 任务类型, FBillNo as 单据编号, FDevNumber as 设备编码, FCreateDate as 创建时间 from T_ME_CheckTask where deleted_at is null and ${condEmp}`).all(...args),
          ...db.prepare(`select '保养任务' as 任务类型, FBillNo as 单据编号, FDevNumber as 设备编码, FCreateDate as 创建时间 from T_ME_MainTask where deleted_at is null and ${condEmp}`).all(...args),
          ...db.prepare(`select '维修任务' as 任务类型, FBillNo as 单据编号, FDevNumber as 设备编码, FCreateDate as 创建时间 from T_ME_ServerTask where deleted_at is null and ${condEmp}`).all(...args),
        ],
      }
    },
  },
  D004: {
    name: '设备报废预测', multi: false,
    filters: [FILTER_DEV, FILTER_KW],
    columns: [COL('设备编号'), COL('设备名称'), COL('规格型号'), COL('设计寿命(小时)', { num: true }), COL('累计运行时长(小时)', { num: true }), COL('剩余寿命(小时)', { num: true }), COL('使用率%', { num: true }), COL('预测结论')],
    query(db, ff) {
      const c = cond(ff, { devCol: 'FDevNumber', kwCols: ['FDevNumber', 'FName', 'FModel'] })
      return db.prepare(`select FDevNumber as 设备编号, FName as 设备名称, FModel as 规格型号, FDesignLife as '设计寿命(小时)', used_hours as '累计运行时长(小时)',
        max(0, round(FDesignLife - used_hours, 2)) as '剩余寿命(小时)', round(used_hours * 100.0 / nullif(FDesignLife, 0), 1) as '使用率%',
        case when FDevStatus = '报废' then '已报废'
          when FDesignLife > 0 and used_hours >= FDesignLife then '已达寿命'
          when FDesignLife > 0 and ((FLifeWarn > 0 and (FDesignLife - used_hours) <= FLifeWarn) or used_hours * 100.0 / FDesignLife >= 80) then '临近报废'
          else '正常' end as 预测结论
        from T_ME_Equipment where deleted_at is null${c.sql} order by FInterID desc`).all(...c.params)
    },
  },
  D017: {
    name: '设备使用情况统计', multi: false,
    filters: [FILTER_DEV, FILTER_KW, FILTER_FROM, FILTER_TO],
    columns: [COL('设备编码'), COL('设备名称'), COL('汇报次数', { num: true }), COL('累计汇报时长(小时)', { num: true }), COL('最近汇报日期')],
    query(db, ff) {
      const c = cond(ff, { devCol: 'r.FDevNumber', dateCol: 'r.FCreateDate', kwCols: ['r.FDevNumber', 'r.FDevName'] })
      return db.prepare(`select r.FDevNumber as 设备编码, max(r.FDevName) as 设备名称, count(*) as 汇报次数,
        round(sum(r.FRptUseHours), 2) as '累计汇报时长(小时)', max(r.FCreateDate) as 最近汇报日期
        from T_ME_UseReport r where r.deleted_at is null${c.sql} group by r.FDevNumber order by 汇报次数 desc`).all(...c.params)
    },
  },
  D023: {
    name: '设备履历', multi: true,
    filters: [FILTER_DEV, FILTER_KW],
    columns: [COL('设备编码'), COL('设备名称'), COL('类型'), COL('状态'), COL('累计运行时长(小时)', { num: true }), COL('存放地点'), COL('建档日期')],
    detailTabs: [
      { key: 'T1', name: '点检', columns: [COL('单号'), COL('处理人'), COL('开始时间'), COL('执行时长', { num: true })] },
      { key: 'T2', name: '保养', columns: [COL('单号'), COL('处理人'), COL('开始时间'), COL('执行时长', { num: true })] },
      { key: 'T3', name: '维修', columns: [COL('单号'), COL('负责人'), COL('维修日期'), COL('维修结果'), COL('维修费用', { num: true })] },
      { key: 'T4', name: '报修', columns: [COL('单号'), COL('报修人'), COL('故障描述'), COL('处理状态'), COL('报修日期')] },
      { key: 'T5', name: '停机', columns: [COL('单号'), COL('申请人'), COL('停机时间'), COL('停机原因')] },
      { key: 'T6', name: '迁移', columns: [COL('单号'), COL('负责人'), COL('迁移日期'), COL('原地点'), COL('新地点')] },
    ],
    query(db, ff) {
      const c = cond(ff, { devCol: 'FDevNumber', kwCols: ['FDevNumber', 'FName', 'FType'] })
      return db.prepare(`select FDevNumber as 设备编码, FName as 设备名称, FType as 类型, FDevStatus as 状态,
        used_hours as '累计运行时长(小时)', FDevPlace as 存放地点, substr(FCreateDate,1,10) as 建档日期
        from T_ME_Equipment where deleted_at is null${c.sql} order by FInterID desc`).all(...c.params)
    },
    detail(db, row) {
      const code = String((row && (row['设备编码'] || row.FDevNumber)) || '')
      return {
        T1: db.prepare('select FBillNo as 单号, FOperatEmp as 处理人, FChkStartTime as 开始时间, FDuration as 执行时长 from T_ME_CheckRecord where FDevNumber = ? and deleted_at is null order by FInterID desc').all(code),
        T2: db.prepare('select FBillNo as 单号, FOperatEmp as 处理人, FMainStartTime as 开始时间, FDuration as 执行时长 from T_ME_MainRecord where FDevNumber = ? and deleted_at is null order by FInterID desc').all(code),
        T3: db.prepare("select FBillNo as 单号, coalesce(nullif(FPrincipal,''), FOperatEmp) as 负责人, FRepairDate as 维修日期, FResult as 维修结果, FCost as 维修费用 from T_ME_Server where FDevNumber = ? and deleted_at is null order by FInterID desc").all(code),
        T4: db.prepare('select FBillNo as 单号, FRPTRepairerEmp as 报修人, FFaultDesc as 故障描述, FStatus as 处理状态, FRepairDate as 报修日期 from T_ME_Repair where FDevNumber = ? and deleted_at is null order by FInterID desc').all(code),
        T5: db.prepare('select FBillNo as 单号, FApplyEmp as 申请人, FApplyTime as 停机时间, FStopReason as 停机原因 from T_ME_PowerOffApply where FDevNumber = ? and deleted_at is null order by FInterID desc').all(code),
        T6: db.prepare('select FBillNo as 单号, FMoveEmp as 负责人, FMoveDate as 迁移日期, FOldPlace as 原地点, FNewPlace as 新地点 from T_ME_Move where FDevNumber = ? and deleted_at is null order by FInterID desc').all(code),
      }
    },
  },
}

export function isReportStrFunc(sf) { return Object.prototype.hasOwnProperty.call(REPORT_DEFS, String(sf)) }

export function buildReportFilterMeta(sf) {
  const def = REPORT_DEFS[String(sf)]
  if (!def) return { ok: false, strFunc: sf, message: `未知报表 strFunc：${sf}` }
  return {
    ok: true, strFunc: String(sf),
    doc: { FName: def.name, FIsBody: false, FIsBillStatus: false },
    info: [], tabs: [], filters: def.filters || [], actions: [], convertRules: [],
    printTemplates: [], tpList: [], message: '',
  }
}

export function runReport(db, sf, filterForm = {}) {
  const def = REPORT_DEFS[String(sf)]
  if (!def) return { ok: false, message: `未知报表 strFunc：${sf}` }
  const data = def.query(db, filterForm)
  const out = { ok: true, head: def.columns, data, totalCount: data.length, message: '' }
  if (def.multi && def.detailTabs) {
    out.detailTabs = def.detailTabs.map((t) => ({ key: t.key, name: t.name, head: t.columns }))
  }
  return out
}

export function runReportDetail(db, sf, row = {}) {
  const def = REPORT_DEFS[String(sf)]
  if (!def || !def.detail) return { ok: true, tabs: {}, message: '' }
  const raw = def.detail(db, row)
  const tabs = {}
  for (const t of def.detailTabs || []) {
    tabs[t.key] = { name: t.name, head: t.columns, data: raw[t.key] || [] }
  }
  return { ok: true, tabs, message: '' }
}

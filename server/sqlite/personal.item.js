// server/sqlite/personal.item.js —— 个人版设备「基础资料页」（16 类 item 台账）
import { ITEM_BIZ_REFS, BILL_TABLE_NAMES } from './personal.pages.js'

export const ITEM_DEFS = {
  DevType: { strFunc: 'DevType', name: '设备类型' },
  DevPartClass: { strFunc: 'DevPartClass', name: '设备部件分类' },
  DevLocation: { strFunc: 'DevLocation', name: '存放地点' },
  DevGroup: { strFunc: 'DevGroup', name: '设备组' },
  DevChkItemType: { strFunc: 'DevChkItemType', name: '点检项目类型' },
  DevMainItemType: { strFunc: 'DevMainItemType', name: '保养项目类型' },
  DevSupplier: { strFunc: 'DevSupplier', name: '供应商' },
  DevCustomer: { strFunc: 'DevCustomer', name: '客户' },
  DevDept: { strFunc: 'DevDept', name: '车间/部门' },
  DevProdLine: { strFunc: 'DevProdLine', name: '生产中心' },
  DevStock: { strFunc: 'DevStock', name: '仓库' },
  DevEmployee: { strFunc: 'DevEmployee', name: '人员' },
  DevUnit: { strFunc: 'DevUnit', name: '计量单位' },
  DevCurrency: { strFunc: 'DevCurrency', name: '币别' },
  DevPosition: { strFunc: 'DevPosition', name: '岗位/角色' },
  DevOrg: { strFunc: 'DevOrg', name: '组织' },
}

export const isItemStrFunc = (strFunc) => Object.prototype.hasOwnProperty.call(ITEM_DEFS, String(strFunc))
export const GLOBAL_ITEM_TYPES = new Set(['DevOrg', 'DevUnit', 'DevCurrency'])
export const isGlobalItemType = (t) => GLOBAL_ITEM_TYPES.has(String(t))

function itemHeadCol(name) {
  return {
    name, field: name, title: name, width: 100, fix: '',
    contentTip: true, must: false, edit: false, hide: false,
    valueType: 'System.String', fitWidth: false,
  }
}

export function getItemList(db, strFunc, filterForm = null, curOrg = '') {
  const def = ITEM_DEFS[String(strFunc)]
  if (!def) return { ok: false, strFunc, message: `未知或未接入的基础资料类别：${String(strFunc)}` }
  const scoped = !isGlobalItemType(def.strFunc)
  const where = ['FItemType = ?', 'deleted_at IS NULL']
  const params = [def.strFunc]
  if (scoped && curOrg) { where.push("(FORGID = '' OR FORGID IS NULL OR FORGID = ?)"); params.push(curOrg) }
  const ff = filterForm && typeof filterForm === 'object' ? filterForm : null
  if (ff) {
    const fn = ff.fnumber == null ? '' : String(ff.fnumber)
    const nm = ff.fname == null ? '' : String(ff.fname)
    if (fn !== '') { where.push('FNumber LIKE ?'); params.push(`%${fn}%`) }
    if (nm !== '') { where.push('FName LIKE ?'); params.push(`%${nm}%`) }
  }
  const rows = db
    .prepare(`select FID, FNumber, FName, FStatus, FIsRoot, FParentNumber, FORGID from T_ME_Item where ${where.join(' AND ')} order by FNumber`)
    .all(...params)
  const data = rows.map((r) => {
    const o = {
      代码: r.FNumber == null ? '' : String(r.FNumber),
      名称: r.FName == null ? '' : String(r.FName),
      自增列: String(r.FID),
      状态: Number(r.FStatus) === 0 ? '启用' : '禁用',
      是否组: Number(r.FIsRoot) === 1 ? '是' : '否',
      上级组代码: r.FParentNumber == null ? '0' : String(r.FParentNumber),
      上级组: '',
    }
    if (scoped) o['使用组织'] = r.FORGID == null ? '' : String(r.FORGID)
    return o
  })
  const basic = { ftype: def.strFunc, ftypename: def.name, fid: '', fname: def.name }
  const head = [itemHeadCol('代码'), itemHeadCol('名称'), itemHeadCol('状态'), ...(scoped ? [itemHeadCol('使用组织')] : [])]
  return { ok: true, head, data, totalCount: data.length, firstGroup: '0', basic, meta: { basic } }
}

function itemBizRefMsg(db, ftype, name) {
  if (!name) return ''
  const hits = []
  for (const ref of ITEM_BIZ_REFS[ftype] || []) {
    const sql = ref.head
      ? `select count(*) c from ${ref.table} e join ${ref.head} h on h.FInterID = e.FInterID where e.${ref.col} = ? and h.deleted_at is null`
      : `select count(*) c from ${ref.table} where ${ref.col} = ? and deleted_at is null`
    const c = Number(db.prepare(sql).get(name)?.c || 0)
    if (c > 0) hits.push(`${BILL_TABLE_NAMES[ref.table] || ref.table} ${c} 条`)
  }
  if (!hits.length) return ''
  return `「${name}」已被业务数据引用（${hits.join('、')}），请先解除引用后再删除`
}

export function itemOperate(db, input = {}, curOrg = '') {
  const strFunc = String(input.strFunc || input.FItemType || '')
  const def = ITEM_DEFS[strFunc]
  if (!def) return { ok: false, code: 'FAIL', message: `未知基础资料类别：${strFunc}` }
  const op = String(input.FOperType || '').toLowerCase()
  const form = (input.Form && typeof input.Form === 'object') ? input.Form : {}
  const scoped = !isGlobalItemType(def.strFunc)
  const org = scoped ? String(curOrg || '') : ''

  try {
    if (op === 'add' || op === 'addgroups') {
      const fnumber = String(form.fnumber ?? form.FNumber ?? form['代码'] ?? '').trim()
      const fname = String(form.fname ?? form.FName ?? form['名称'] ?? '').trim()
      if (!fnumber) throw new Error('代码不能为空')
      if (!fname) throw new Error('名称不能为空')
      const r = db.prepare("insert into T_ME_Item(FItemType, FNumber, FName, FStatus, FIsRoot, FParentNumber, FORGID) values (?, ?, ?, 0, ?, '0', ?)")
        .run(def.strFunc, fnumber, fname, op === 'addgroups' ? 1 : 0, org)
      return { ok: true, strFunc, value: String(r.lastInsertRowid), desc: '新增成功', message: '新增成功' }
    }
    const fid = Number(form.fid ?? form.FID ?? form['自增列'] ?? input.FID ?? 0)
    if (!fid) throw new Error('缺少记录内码 FID')
    const cur = db.prepare('select * from T_ME_Item where FID = ? and FItemType = ? and deleted_at is null').get(fid, def.strFunc)
    if (!cur) throw new Error('所选基础资料不存在或已删除')

    if (op === 'update') {
      const fnumber = String(form.fnumber ?? form.FNumber ?? form['代码'] ?? cur.FNumber).trim()
      const fname = String(form.fname ?? form.FName ?? form['名称'] ?? cur.FName).trim()
      if (!fnumber) throw new Error('代码不能为空')
      if (!fname) throw new Error('名称不能为空')
      db.prepare("update T_ME_Item set FNumber = ?, FName = ?, FModifyTime = datetime('now','localtime') where FID = ?").run(fnumber, fname, fid)
      return { ok: true, strFunc, value: String(fid), desc: '修改成功', message: '修改成功' }
    }
    if (op === 'ban' || op === 'enable') {
      const next = op === 'ban' ? 1 : 0
      db.prepare("update T_ME_Item set FStatus = ?, FModifyTime = datetime('now','localtime') where FID = ?").run(next, fid)
      return { ok: true, strFunc, value: String(fid), desc: next ? '已禁用' : '已启用', message: next ? '已禁用' : '已启用' }
    }
    if (op === 'delete') {
      if (def.strFunc === 'DevOrg') {
        const cnt = Number(db.prepare("select count(*) c from T_ME_Item where FItemType = 'DevOrg' and deleted_at is null and FStatus = 0").get().c)
        if (cnt <= 1 && Number(cur.FStatus) === 0) throw new Error('至少保留一个启用组织，无法删除')
      }
      const refMsg = itemBizRefMsg(db, def.strFunc, String(cur.FName || ''))
      if (refMsg) throw new Error(refMsg)
      db.prepare("update T_ME_Item set deleted_at = datetime('now','localtime'), FModifyTime = datetime('now','localtime') where FID = ?").run(fid)
      return { ok: true, strFunc, value: String(fid), desc: '删除成功', message: '删除成功' }
    }
    throw new Error(`不支持的基础资料操作：${op}`)
  } catch (e) {
    const msg = /UNIQUE/i.test(String(e.message)) ? `代码「${form.fnumber ?? form['代码'] ?? ''}」已存在` : String(e.message || e)
    return { ok: false, code: 'FAIL', message: msg }
  }
}

// server/sqlite/adapter.js —— PersonalDeviceAdapter（个人版设备核心 SQLite 数据层）
import { backup } from 'node:sqlite'
import { mkdirSync, writeFileSync, readFileSync, existsSync, rmSync, rmdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { openDatabase, seedDefaults, getUserVersion } from './db.js'
import { toContractRow, fromContractRow, withDerived, filterColOf } from './personal.schema.js'
import {
  PAGE_DEFS, pageContractToRow, pageRowToContract, pageColsInsert,
  pageFilterColOf, pageBillNo, pageBodyContractToRow, pageBodyRowToContract,
  auditableColOf, BILL_DOWNSTREAM_REFS, BILL_TABLE_NAMES,
} from './personal.pages.js'
import { ITEM_DEFS, getItemList, itemOperate } from './personal.item.js'

const DEVICE_COLS_INSERT = [
  'FDevNumber', 'FName', 'FBriefName', 'FModel', 'FType', 'FSmallType', 'FDevStatus', 'FDevPlace', 'FDevGroup',
  'FDept', 'FProdLine', 'FStock', 'FStorageLoc', 'FMainSche', 'FCheckSche', 'FMainRole', 'FCheckRole',
  'FSupplier', 'FCust', 'FReceiverDate', 'FEnableDate', 'FScrapDate', 'FDevChargeDate',
  'FDevCost', 'FCycle', 'FDESCY', 'FLevelCY', 'FDesignLife', 'used_hours', 'FLifeWarn',
  'maint_interval_hours', 'last_maint_hours', 'remark', 'FORGID', 'FCreater',
]

export function mimeOf(buf) {
  if (!buf || buf.length < 12) return ''
  const h = buf.subarray(0, 12)
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47) return 'image/png'
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return 'image/jpeg'
  if (h[0] === 0x47 && h[1] === 0x49 && h[2] === 0x46 && h[3] === 0x38) return 'image/gif'
  if (h[0] === 0x42 && h[1] === 0x4d) return 'image/bmp'
  if (String.fromCharCode(h[0], h[1], h[2], h[3]) === 'RIFF' && String.fromCharCode(h[8], h[9], h[10], h[11]) === 'WEBP') return 'image/webp'
  return ''
}

export class PersonalDeviceAdapter {
  constructor({ dataDir, seed = {} } = {}) {
    const handle = openDatabase(dataDir)
    this.db = handle.db
    this.dataDir = handle.dataDir
    this.dbPath = handle.dbPath
    this._orgName = ''
    seedDefaults(this.db, { dicts: seed.dicts !== false, sampleDevices: seed.sampleDevices === true })
  }

  setSessionOrg(name) { this._orgName = String(name || '').trim() }

  listActiveOrgs() {
    return this.db.prepare("select FID, FNumber, FName from T_ME_Item where FItemType = 'DevOrg' and deleted_at is null and FStatus = 0 order by FID").all()
  }

  orgRows() {
    return this.listActiveOrgs().map((o) => ({ id: String(o.FID), name: String(o.FName) }))
  }

  curOrg() {
    const orgs = this.orgRows()
    const name = this.curOrgName()
    return orgs.find((o) => o.name === name) || orgs[0] || null
  }

  orgPayload() {
    const c = this.curOrg()
    return c ? { id: c.id, name: c.name, orgs: this.orgRows() } : null
  }

  curOrgName() {
    if (this._orgName) return this._orgName
    const saved = this.getSetting('org.current', '')
    const active = this.listActiveOrgs()
    if (saved && active.some((o) => o.FName === saved)) return saved
    return active[0] ? String(active[0].FName) : ''
  }

  orgGate() {
    const name = this.curOrgName()
    if (!name) throw new Error('请先在「基础资料 → 组织」新增并启用至少一个组织后再建单')
    return name
  }

  getSetting(key, dflt = '') {
    const r = this.db.prepare('select value from app_setting where key = ?').get(String(key))
    return r ? String(r.value ?? '') : dflt
  }

  setSetting(key, val) {
    this.db.prepare('insert into app_setting(key, value) values (?, ?) on conflict(key) do update set value = excluded.value').run(String(key), String(val ?? ''))
  }

  schemaVersion() { return getUserVersion(this.db) }

  getDictOptions() {
    const rows = this.db.prepare('select category, value from dict_option order by category, sort_order, value').all()
    const out = {}
    for (const r of rows) {
      if (!out[r.category]) out[r.category] = []
      out[r.category].push(r.value)
    }
    return out
  }

  // ---------- 设备档案（203001） ----------
  listDevices({ keyword = '', page = 1, pageSize = 20, FilterList = [], filterForm = {} } = {}) {
    const where = ['deleted_at IS NULL']
    const params = []
    const org = this.curOrgName()
    if (org) { where.push("(FORGID = '' OR FORGID IS NULL OR FORGID = ?)"); params.push(org) }
    const kw = String(keyword || '').trim()
    if (kw) {
      where.push('(FDevNumber LIKE ? OR FName LIKE ? OR FModel LIKE ? OR FDevPlace LIKE ? OR remark LIKE ?)')
      for (let i = 0; i < 5; i++) params.push(`%${kw}%`)
    }
    for (const f of Array.isArray(FilterList) ? FilterList : []) {
      const col = filterColOf(f.name)
      const val = String(f.value ?? '').trim()
      if (!val) continue
      if (!col) { where.push('1 = 0'); continue }
      if (/_From$/i.test(String(f.name))) { where.push(`${col} >= ?`); params.push(val) }
      else if (/_To$/i.test(String(f.name))) { where.push(`${col} <= ?`); params.push(val.length === 10 ? `${val} 23:59:59` : val) }
      else { where.push(`${col} LIKE ?`); params.push(`%${val}%`) }
    }
    for (const [k, v0] of Object.entries(filterForm || {})) {
      const val = String(v0 ?? '').trim()
      if (!val) continue
      const col = filterColOf(k)
      if (!col) continue
      if (/_From$/i.test(k)) { where.push(`${col} >= ?`); params.push(val) }
      else if (/_To$/i.test(k)) { where.push(`${col} <= ?`); params.push(val.length === 10 ? `${val} 23:59:59` : val) }
      else { where.push(`${col} LIKE ?`); params.push(`%${val}%`) }
    }
    const w = where.join(' AND ')
    const total = Number(this.db.prepare(`select count(*) c from T_ME_Equipment where ${w}`).get(...params).c)
    const lim = Math.max(1, Math.min(100000, Number(pageSize) || 20))
    const off = (Math.max(1, Number(page) || 1) - 1) * lim
    const rows = this.db.prepare(`select * from T_ME_Equipment where ${w} order by FInterID desc limit ? offset ?`).all(...params, lim, off)
    return { head: rows.map((r) => withDerived(toContractRow(r))), totalCount: total }
  }

  getDevice(id) {
    const r = this.db.prepare('select * from T_ME_Equipment where FInterID = ? and deleted_at is null').get(Number(id))
    return r ? withDerived(toContractRow(r)) : null
  }

  getDeviceByCode(code) {
    const r = this.db.prepare('select * from T_ME_Equipment where FDevNumber = ? and deleted_at is null').get(String(code || ''))
    return r ? withDerived(toContractRow(r)) : null
  }

  saveDevice(contract) {
    const row = fromContractRow(contract)
    const id = Number(row.FInterID) || 0
    this.orgGate()
    row.FORGID = this.curOrgName()
    if (!id) {
      if (!String(row.FDevNumber || '').trim()) throw new Error('设备编号不能为空')
      if (!String(row.FName || '').trim()) throw new Error('设备名称不能为空')
    }
    if (id) {
      const cur = this.db.prepare('select * from T_ME_Equipment where FInterID = ? and deleted_at is null').get(id)
      if (!cur) throw new Error(`设备 ${id} 不存在或已删除`)
      if (String(cur.FStatus) === '1') throw new Error(`${this.billLabel('203001', cur)}已审核，不能修改，请先反审核`)
      const cols = DEVICE_COLS_INSERT.filter((c) => c !== 'used_hours' && c !== 'last_maint_hours' && row[c] !== undefined && row[c] !== null)
      try {
        if (cols.length) {
          const sets = cols.map((c) => `${c} = ?`).join(', ')
          this.db.prepare(`update T_ME_Equipment set ${sets}, FModifyTime = datetime('now','localtime') where FInterID = ? and deleted_at is null`)
            .run(...cols.map((c) => row[c]), id)
        }
      } catch (e) {
        if (/UNIQUE/i.test(String(e.message))) throw new Error(`设备编号「${row.FDevNumber}」已存在`)
        throw e
      }
      return { ok: true, id, mode: 'update' }
    }
    const cols = DEVICE_COLS_INSERT.filter((c) => row[c] !== undefined && row[c] !== null)
    let r
    try {
      r = this.db.prepare(`insert into T_ME_Equipment(${cols.join(', ')}) values (${cols.map(() => '?').join(', ')})`)
        .run(...cols.map((c) => row[c]))
    } catch (e) {
      if (/UNIQUE/i.test(String(e.message))) throw new Error(`设备编号「${row.FDevNumber}」已存在`)
      throw e
    }
    return { ok: true, id: Number(r.lastInsertRowid), mode: 'add' }
  }

  deleteDevice(id) {
    const why = this.deleteBlockReason('203001', id)
    if (why.kind !== 'ok') throw new Error(why.msg)
    const r = this.db.prepare("update T_ME_Equipment set deleted_at = datetime('now','localtime'), FModifyTime = datetime('now','localtime') where FInterID = ? and deleted_at is null").run(Number(id))
    if (r.changes === 0) throw new Error(`设备 ${id} 不存在或已删除`)
    return { ok: true, id: Number(id) }
  }

  // ---------- 审核 / 反审核 & 业务反写 ----------
  getBillStatus(strFunc, id) {
    const sf = String(strFunc)
    const col = auditableColOf(sf)
    if (!col) return ''
    const table = sf === '203001' ? 'T_ME_Equipment' : (PAGE_DEFS[sf] && PAGE_DEFS[sf].table)
    if (!table) return ''
    const row = this.db.prepare(`select ${col} st from ${table} where FInterID = ? and deleted_at is null`).get(Number(id))
    return row ? String(row.st ?? '0') : ''
  }

  setBillStatus(strFunc, id, targetStatus, auditor = '') {
    const why = this.statusBlockReason(strFunc, id, targetStatus)
    if (why.kind !== 'ok') throw new Error(why.msg)
    const next = targetStatus === '5' ? '1' : '0'
    this.updateBillStatusCol(strFunc, id, next, auditor)
    return { ok: true, id: Number(id), status: next }
  }

  updateBillStatusCol(strFunc, id, value, auditor = '') {
    const sf = String(strFunc)
    const col = auditableColOf(sf)
    const table = sf === '203001' ? 'T_ME_Equipment' : PAGE_DEFS[sf].table
    const auditing = String(value) === '1'
    const auditSet = auditing ? `, FApproverID = ?, FApproverDate = datetime('now','localtime')` : `, FApproverID = '', FApproverDate = ''`
    const sql = `update ${table} set ${col} = ?${auditSet}, FModifyTime = datetime('now','localtime') where FInterID = ? and deleted_at is null`
    this.db.exec('BEGIN IMMEDIATE')
    try {
      const before = this.db.prepare(`select * from ${table} where FInterID = ? and deleted_at is null`).get(Number(id))
      if (!before) throw new Error('所选单据已不存在或已被删除，请刷新列表后重试')
      if (auditing) this.db.prepare(sql).run(Number(value), String(auditor || ''), Number(id))
      else this.db.prepare(sql).run(Number(value), Number(id))
      this.applyBillAuditWriteBack(sf, before, auditing)
      this.db.exec('COMMIT')
    } catch (e) {
      try { this.db.exec('ROLLBACK') } catch { /* ignore */ }
      throw e
    }
  }

  applyBillAuditWriteBack(strFunc, row, auditing) {
    if (!row) return
    const today = new Date().toISOString().slice(0, 10)
    const findDev = (code) => {
      const c = String(code || '').trim()
      return c ? this.db.prepare('select FInterID, FDevStatus, used_hours, FDevPlace, FDept, FProdLine from T_ME_Equipment where FDevNumber = ? and deleted_at is null').get(c) : null
    }

    // 203045 设备使用汇报单：累加/扣回累计运行时长（小时）+ usage_log
    if (strFunc === '203045') {
      const d = findDev(row.FDevNumber)
      const delta = Number(row.FRptUseHours) || 0
      const tag = `设备使用汇报单:${String(row.FBillNo || row.FInterID)}`
      if (!d || delta <= 0) return
      if (auditing) {
        this.db.prepare('insert into usage_log(device_id, log_date, delta_hours, shift, remark) values (?,?,?,?,?)')
          .run(Number(d.FInterID), today, delta, String(row.FShift || ''), tag)
        this.db.prepare("update T_ME_Equipment set used_hours = round(used_hours + ?, 2), FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(delta, Number(d.FInterID))
      } else {
        this.db.prepare('delete from usage_log where device_id = ? and remark = ?').run(Number(d.FInterID), tag)
        this.db.prepare("update T_ME_Equipment set used_hours = max(0, round(used_hours - ?, 2)), FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(delta, Number(d.FInterID))
      }
      return
    }

    // 203047 设备停机单：审核 -> 停机；反审核 -> 恢复停机前状态
    if (strFunc === '203047') {
      const d = findDev(row.FDevNumber)
      if (!d) return
      if (auditing) {
        if (!row.FBeforeStatus) {
          this.db.prepare('update T_ME_PowerOffApply set FBeforeStatus = ? where FInterID = ?').run(String(d.FDevStatus || '正常'), Number(row.FInterID))
        }
        if (d.FDevStatus !== '报废') {
          this.db.prepare("update T_ME_Equipment set FDevStatus = '停机', FDevChargeDate = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
            .run(String(row.FApplyTime || '').trim() || today, Number(d.FInterID))
        }
      } else if (d.FDevStatus === '停机') {
        this.db.prepare("update T_ME_Equipment set FDevStatus = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(String(row.FBeforeStatus || '正常'), Number(d.FInterID))
      }
      return
    }

    // 203049 设备允产单：审核(合格) -> 运行中；反审核 -> 退回停机
    if (strFunc === '203049') {
      const d = findDev(row.FDevNumber)
      if (!d) return
      if (auditing) {
        if (row.FResult !== '不合格' && d.FDevStatus !== '报废') {
          this.db.prepare("update T_ME_Equipment set FDevStatus = '运行中', FDevChargeDate = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
            .run(String(row.FAllowTime || '').trim() || today, Number(d.FInterID))
        }
      } else if (d.FDevStatus === '运行中') {
        const backSt = String(row.FSourceBillNo || '').trim() ? '停机' : '正常'
        this.db.prepare("update T_ME_Equipment set FDevStatus = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(backSt, Number(d.FInterID))
      }
      return
    }

    // 203055 设备迁移单：审核 -> 更新存放地点/车间部门/生产中心；反审核 -> 恢复原位置
    if (strFunc === '203055') {
      const d = findDev(row.FDevNumber)
      if (!d) return
      if (auditing) {
        if (!row.FOldPlace && d.FDevPlace) this.db.prepare('update T_ME_Move set FOldPlace = ? where FInterID = ?').run(String(d.FDevPlace), Number(row.FInterID))
        if (!row.FOldDept && d.FDept) this.db.prepare('update T_ME_Move set FOldDept = ? where FInterID = ?').run(String(d.FDept), Number(row.FInterID))
        if (!row.FOldProdLine && d.FProdLine) this.db.prepare('update T_ME_Move set FOldProdLine = ? where FInterID = ?').run(String(d.FProdLine), Number(row.FInterID))
        this.db.prepare("update T_ME_Equipment set FDevPlace = coalesce(nullif(?, ''), FDevPlace), FDept = coalesce(nullif(?, ''), FDept), FProdLine = coalesce(nullif(?, ''), FProdLine), FDevChargeDate = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(String(row.FNewPlace || ''), String(row.FNewDept || ''), String(row.FNewProdLine || ''), String(row.FMoveDate || '').trim() || today, Number(d.FInterID))
      } else {
        this.db.prepare("update T_ME_Equipment set FDevPlace = ?, FDept = ?, FProdLine = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(String(row.FOldPlace || ''), String(row.FOldDept || ''), String(row.FOldProdLine || ''), Number(d.FInterID))
      }
      return
    }

    // 203042 设备报废单：审核 -> 报废 + 报废日期；反审核 -> 正常 + 清报废日期
    if (strFunc === '203042') {
      const d = findDev(row.FDevNumber)
      if (!d) return
      if (auditing) {
        this.db.prepare("update T_ME_Equipment set FDevStatus = '报废', FScrapDate = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(String(row.FApplyTime || '').trim() || today, Number(d.FInterID))
      } else if (d.FDevStatus === '报废') {
        this.db.prepare("update T_ME_Equipment set FDevStatus = '正常', FScrapDate = '', FModifyTime = datetime('now','localtime') where FInterID = ?")
          .run(Number(d.FInterID))
      }
      return
    }

    // 203024 设备保养任务单：审核 -> 保养中；反审核 -> 正常
    if (strFunc === '203024') {
      const d = findDev(row.FDevNumber)
      if (!d) return
      if (auditing) {
        if (d.FDevStatus !== '报废') {
          this.db.prepare("update T_ME_Equipment set FDevStatus = '保养中', FModifyTime = datetime('now','localtime') where FInterID = ?").run(Number(d.FInterID))
        }
      } else if (d.FDevStatus === '保养中') {
        this.db.prepare("update T_ME_Equipment set FDevStatus = '正常', FModifyTime = datetime('now','localtime') where FInterID = ?").run(Number(d.FInterID))
      }
      return
    }

    // 203016 点检记录 & 203026 保养记录：写 maintenance_log、备件库存扣减/回补、203026 反写上次保养时长与状态恢复
    if (strFunc === '203016' || strFunc === '203026') {
      const d = findDev(row.FDevNumber)
      const isMaint = strFunc === '203026'
      const logType = isMaint ? '保养' : '点检'
      const tag = `${logType}记录:${String(row.FBillNo || row.FInterID)}`
      const mtrlTbl = isMaint ? 'T_ME_MainRecordEntry_A' : 'T_ME_CheckRecordEntry_A'
      const mtrls = this.db.prepare(`select FMtrlNumber, FMtrlUseQty from ${mtrlTbl} where FInterID = ? and FMtrlNumber <> ''`).all(Number(row.FInterID))
      if (auditing) {
        if (d) {
          const dt = String((isMaint ? (row.FMainEndTime || row.FMainStartTime) : (row.FChkEndTime || row.FChkStartTime)) || '').trim() || today
          const op = String(row.FOperatEmp || row.FReceiverEmp || '').trim()
          const hrs = Number(d.used_hours) || 0
          this.db.prepare('insert into maintenance_log(device_id, log_type, log_date, items_json, result, cost, hours_at_log, operator, remark, image_ids_json) values (?,?,?,?,?,?,?,?,?,?)')
            .run(Number(d.FInterID), logType, dt, '[]', isMaint ? '已保养' : '已点检', 0, hrs, op, tag, '[]')
          if (isMaint) {
            const nextSt = d.FDevStatus === '保养中' ? '正常' : d.FDevStatus
            this.db.prepare("update T_ME_Equipment set last_maint_hours = ?, FDevStatus = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
              .run(hrs, nextSt, Number(d.FInterID))
          }
        }
        for (const item of mtrls) {
          const q = Number(item.FMtrlUseQty) || 0
          if (q > 0) this.db.prepare("update T_ME_Spare set qty = max(0, round(qty - ?, 4)), FModifyTime = datetime('now','localtime') where FSpareNumber = ? and deleted_at is null").run(q, String(item.FMtrlNumber))
        }
      } else {
        if (d) {
          this.db.prepare('delete from maintenance_log where device_id = ? and remark = ?').run(Number(d.FInterID), tag)
          if (isMaint) {
            const prev = this.db.prepare("select hours_at_log from maintenance_log where device_id = ? and log_type = '保养' order by id desc limit 1").get(Number(d.FInterID))
            const backSt = (String(row.FSourceBillNo || '').trim() && d.FDevStatus === '正常') ? '保养中' : d.FDevStatus
            this.db.prepare("update T_ME_Equipment set last_maint_hours = ?, FDevStatus = ?, FModifyTime = datetime('now','localtime') where FInterID = ?")
              .run(prev ? Number(prev.hours_at_log) || 0 : 0, backSt, Number(d.FInterID))
          }
        }
        for (const item of mtrls) {
          const q = Number(item.FMtrlUseQty) || 0
          if (q > 0) this.db.prepare("update T_ME_Spare set qty = round(qty + ?, 4), FModifyTime = datetime('now','localtime') where FSpareNumber = ? and deleted_at is null").run(q, String(item.FMtrlNumber))
        }
      }
      return
    }

    // 203031 设备维修任务单：审核 -> 报修单维修中 + 设备维修中；反审核双退回
    if (strFunc === '203031') {
      const d = findDev(row.FDevNumber)
      const rb = String(row.FRepairBillNo || '').trim()
      if (auditing) {
        if (rb) {
          this.db.prepare("update T_ME_Repair set FStatus = '维修中', FHandler = coalesce(nullif(FHandler,''), ?), FModifyTime = datetime('now','localtime') where FBillNo = ? and deleted_at is null and FStatus = '待处理'")
            .run(String(row.FReceiverEmp || ''), rb)
        }
        if (d && d.FDevStatus !== '报废') {
          this.db.prepare("update T_ME_Equipment set FDevStatus = '维修中', FModifyTime = datetime('now','localtime') where FInterID = ?").run(Number(d.FInterID))
        }
      } else {
        if (rb) {
          this.db.prepare("update T_ME_Repair set FStatus = '待处理', FModifyTime = datetime('now','localtime') where FBillNo = ? and deleted_at is null and FStatus = '维修中'").run(rb)
        }
        if (d && d.FDevStatus === '维修中') {
          this.db.prepare("update T_ME_Equipment set FDevStatus = '正常', FModifyTime = datetime('now','localtime') where FInterID = ?").run(Number(d.FInterID))
        }
      }
      return
    }

    // 203033 设备维修记录：写 maintenance_log、报修单已修复、设备恢复正常、部件扣库存；反审核全回退
    if (strFunc === '203033') {
      const d = findDev(row.FDevNumber)
      const tag = `维修记录:${String(row.FBillNo || row.FInterID)}`
      const srcTask = String(row.FSourceBillNo || '').trim()
      const taskRow = srcTask ? this.db.prepare('select FRepairBillNo from T_ME_ServerTask where FBillNo = ? and deleted_at is null').get(srcTask) : null
      const repairNo = taskRow ? String(taskRow.FRepairBillNo || '').trim() : ''
      const parts = this.db.prepare("select FPartNumber, FQty from T_ME_ServerEntry where FInterID = ? and FPartNumber <> ''").all(Number(row.FInterID))
      if (auditing) {
        if (d) {
          const dt = String(row.FCheckDate || row.FRepairDate || '').trim() || today
          const op = String(row.FOperatEmp || row.FPrincipal || '').trim()
          this.db.prepare('insert into maintenance_log(device_id, log_type, log_date, items_json, result, cost, hours_at_log, operator, remark, image_ids_json) values (?,?,?,?,?,?,?,?,?,?)')
            .run(Number(d.FInterID), '维修', dt, '[]', String(row.FResult || ''), Number(row.FCost) || 0, Number(d.used_hours) || 0, op, tag, '[]')
          if (row.FResult !== '不合格' && d.FDevStatus === '维修中') {
            this.db.prepare("update T_ME_Equipment set FDevStatus = '正常', FModifyTime = datetime('now','localtime') where FInterID = ?").run(Number(d.FInterID))
          }
        }
        for (const p of parts) {
          const q = Number(p.FQty) || 0
          if (q > 0) this.db.prepare("update T_ME_Part set qty = max(0, round(qty - ?, 4)), FModifyTime = datetime('now','localtime') where FPartNumber = ? and deleted_at is null").run(q, String(p.FPartNumber))
        }
        if (repairNo) {
          const nextSt = row.FResult === '不合格' ? '维修中' : '已修复'
          const finDate = String(row.FCheckDate || row.FRepairDate || '').trim()
          const handler = String(row.FPrincipal || row.FOperatEmp || '').trim()
          const cost = Number(row.FCost) || 0
          this.db.prepare("update T_ME_Repair set FStatus = ?, FFinishDate = coalesce(nullif(?, ''), FFinishDate), FResult = coalesce(nullif(?, ''), FResult), cost = case when ? > 0 then ? else cost end, FHandler = coalesce(nullif(?, ''), FHandler), FModifyTime = datetime('now','localtime') where FBillNo = ? and deleted_at is null")
            .run(nextSt, finDate, String(row.FResult || ''), cost, cost, handler, repairNo)
        }
      } else {
        if (d) {
          this.db.prepare('delete from maintenance_log where device_id = ? and remark = ?').run(Number(d.FInterID), tag)
          if (srcTask && d.FDevStatus === '正常') {
            this.db.prepare("update T_ME_Equipment set FDevStatus = '维修中', FModifyTime = datetime('now','localtime') where FInterID = ?").run(Number(d.FInterID))
          }
        }
        for (const p of parts) {
          const q = Number(p.FQty) || 0
          if (q > 0) this.db.prepare("update T_ME_Part set qty = round(qty + ?, 4), FModifyTime = datetime('now','localtime') where FPartNumber = ? and deleted_at is null").run(q, String(p.FPartNumber))
        }
        if (repairNo) {
          this.db.prepare("update T_ME_Repair set FStatus = '维修中', FFinishDate = '', FResult = '', FModifyTime = datetime('now','localtime') where FBillNo = ? and deleted_at is null and FStatus = '已修复'").run(repairNo)
        }
      }
    }
  }

  billLabel(strFunc, row) {
    if (!row) return ''
    const no = String(row.FBillNo ?? '')
    if (no !== '') return `「${no}」`
    const def = String(strFunc) === '203001' ? null : PAGE_DEFS[String(strFunc)]
    const codeCol = String(strFunc) === '203001' ? 'FDevNumber' : (def && def.codeCol) || ''
    const v = codeCol ? String(row[codeCol] ?? '') : ''
    if (v !== '') return `「${v}」`
    return `「${(def && def.name) || '设备档案'}#${Number(row.FInterID) || ''}」`
  }

  downstreamRefMsg(strFunc, row) {
    const sf = String(strFunc)
    const def = sf === '203001' ? null : PAGE_DEFS[sf]
    const codeCol = sf === '203001' ? 'FDevNumber' : (def && def.codeCol) || ''
    const code = codeCol ? String(row?.[codeCol] ?? '') : ''
    const billNo = String(row?.FBillNo ?? '')
    const hits = []
    for (const ref of BILL_DOWNSTREAM_REFS[sf] || []) {
      const v = ref.match === 'code' ? code : billNo
      if (v === '' || v == null) continue
      const sql = ref.entry
        ? `select count(*) c from ${ref.table} e join ${ref.head} h on h.FInterID = e.FInterID where e.${ref.col} = ? and h.deleted_at is null`
        : `select count(*) c from ${ref.table} where ${ref.col} = ? and deleted_at is null`
      const c = Number(this.db.prepare(sql).get(v)?.c || 0)
      if (c > 0) hits.push(`${BILL_TABLE_NAMES[ref.table] || ref.table} ${c} 张`)
    }
    if (!hits.length) return ''
    return `${this.billLabel(strFunc, row)}已生成下游单据（${hits.join('、')}），请先删除下游单据`
  }

  deleteBlockReason(strFunc, id) {
    const isDev = String(strFunc) === '203001'
    const def = isDev ? null : PAGE_DEFS[String(strFunc)]
    if (!isDev && !def) return { kind: 'missing', label: '', msg: `未知或未接入的页面 strFunc：${strFunc}` }
    const row = this.db.prepare(`select * from ${isDev ? 'T_ME_Equipment' : def.table} where FInterID = ? and deleted_at is null`).get(Number(id))
    if (!row) return { kind: 'missing', label: '', msg: '所选单据已不存在或已被删除，请刷新列表后重试' }
    const label = this.billLabel(strFunc, row)
    const stCol = auditableColOf(strFunc)
    if (stCol !== '' && String(row[stCol]) === '1') return { kind: 'audited', label, msg: `${label}已审核，不能删除，请先反审核` }
    const ref = this.downstreamRefMsg(strFunc, row)
    if (ref !== '') return { kind: 'downstream', label, msg: ref }
    return { kind: 'ok', label, msg: '' }
  }

  statusBlockReason(strFunc, id, targetStatus) {
    if (targetStatus !== '5' && targetStatus !== '1') {
      return { kind: 'unsupported', label: '', msg: `个人版审核仅受理 审核/反审核，收到 TargetStatus=${targetStatus}` }
    }
    const isDev = String(strFunc) === '203001'
    const def = isDev ? null : PAGE_DEFS[String(strFunc)]
    if (!isDev && !def) return { kind: 'missing', label: '', msg: `未知或未接入的页面 strFunc：${strFunc}` }
    const col = auditableColOf(strFunc)
    if (col === '') return { kind: 'noaudit', label: '', msg: `${(def && def.name) || strFunc}不支持审核操作` }
    const row = this.db.prepare(`select * from ${isDev ? 'T_ME_Equipment' : def.table} where FInterID = ? and deleted_at is null`).get(Number(id))
    if (!row) return { kind: 'missing', label: '', msg: '所选单据已不存在或已被删除，请刷新列表后重试' }
    const label = this.billLabel(strFunc, row)
    const audited = String(row[col]) === '1'
    if (targetStatus === '5' && audited) return { kind: 'repeat', label, msg: `${label}已审核，无需重复审核（如需改动请先反审核）` }
    if (targetStatus === '1' && !audited) return { kind: 'notaudited', label, msg: `${label}未审核，不能反审核（请先审核该单）` }
    if (targetStatus === '1') {
      const ref = this.downstreamRefMsg(strFunc, row)
      if (ref !== '') return { kind: 'downstream', label, msg: ref }
    }
    return { kind: 'ok', label, msg: '' }
  }

  // ---------- 运行时长 / 日志 / 图片 / 统计 / 备份 ----------
  addUsage(devId, { delta_hours, shift = '', remark = '', log_date } = {}) {
    const delta = Number(delta_hours)
    if (!Number.isFinite(delta) || delta <= 0) throw new Error('本次新增运行时长必须大于 0')
    const date = log_date || new Date().toISOString().slice(0, 10)
    this.db.exec('BEGIN')
    try {
      this.db.prepare('insert into usage_log(device_id, log_date, delta_hours, shift, remark) values (?,?,?,?,?)')
        .run(Number(devId), date, delta, shift, remark)
      const r = this.db.prepare("update T_ME_Equipment set used_hours = round(used_hours + ?, 2), FModifyTime = datetime('now','localtime') where FInterID = ? and deleted_at is null").run(delta, Number(devId))
      if (r.changes === 0) throw new Error(`设备 ${devId} 不存在或已删除`)
      this.db.exec('COMMIT')
    } catch (e) { this.db.exec('ROLLBACK'); throw e }
    const cur = this.db.prepare('select used_hours from T_ME_Equipment where FInterID = ?').get(Number(devId))
    return { ok: true, used_hours: Number(cur?.used_hours || 0) }
  }

  listLogs(devId, kind = 'usage') {
    const table = kind === 'maintenance' ? 'maintenance_log' : 'usage_log'
    return this.db.prepare(`select * from ${table} where device_id = ? order by log_date desc, id desc limit 200`).all(Number(devId))
  }

  saveImage(devId, { FImage, FThumbImage, isCover = false } = {}) {
    if (!FImage) throw new Error('图片数据为空')
    const buf = Buffer.from(String(FImage), 'base64')
    const mime = mimeOf(buf)
    if (!mime) throw new Error('无法识别的图片格式（PNG/JPEG/GIF/BMP/WEBP 之外不支持）')
    const ext = mime.split('/')[1].replace('jpeg', 'jpg')
    const relDir = join('images', `dev${Number(devId)}`)
    const absDir = join(this.dataDir, relDir)
    mkdirSync(absDir, { recursive: true })
    const stamp = `${Date.now()}_${Math.floor(Math.random() * 1e4)}`
    const file = `${stamp}.${ext}`
    writeFileSync(join(absDir, file), buf)
    let thumbRel = ''
    if (FThumbImage) {
      const tbuf = Buffer.from(String(FThumbImage), 'base64')
      const tmime = mimeOf(tbuf) || mime
      const tfile = `${stamp}_t.${tmime.split('/')[1].replace('jpeg', 'jpg')}`
      writeFileSync(join(absDir, tfile), tbuf)
      thumbRel = join(relDir, tfile)
    }
    const r = this.db.prepare('insert into equipment_image(device_id, file_path, thumb_path, mime, size_bytes, is_cover) values (?,?,?,?,?,?)')
      .run(Number(devId), join(relDir, file), thumbRel, mime, buf.length, isCover ? 1 : 0)
    const imageId = Number(r.lastInsertRowid)
    const dev = this.db.prepare('select cover_image_id from T_ME_Equipment where FInterID = ? and deleted_at is null').get(Number(devId))
    if (!dev) throw new Error(`设备 ${devId} 不存在或已删除`)
    if (isCover || dev.cover_image_id == null) {
      const prevCover = dev.cover_image_id == null ? null : Number(dev.cover_image_id)
      this.db.prepare('update T_ME_Equipment set cover_image_id = ? where FInterID = ?').run(imageId, Number(devId))
      if (isCover) {
        this.db.prepare('update equipment_image set is_cover = 0 where device_id = ? and id != ?').run(Number(devId), imageId)
        if (prevCover != null && prevCover !== imageId) this.purgeImageRow(prevCover)
      }
    }
    return { ok: true, imageId, mime, sizeBytes: buf.length }
  }

  getImage({ id, thumb = false } = {}) {
    const dev = this.db.prepare('select cover_image_id from T_ME_Equipment where FInterID = ? and deleted_at is null').get(Number(id))
    if (!dev || dev.cover_image_id == null) return { dataUrl: '' }
    const img = this.db.prepare('select file_path, thumb_path, mime from equipment_image where id = ?').get(Number(dev.cover_image_id))
    if (!img) return { dataUrl: '' }
    let rel = img.file_path
    if (thumb && img.thumb_path && existsSync(join(this.dataDir, img.thumb_path))) rel = img.thumb_path
    const abs = join(this.dataDir, rel)
    if (!existsSync(abs)) return { dataUrl: '' }
    const buf = readFileSync(abs)
    const mime = mimeOf(buf) || img.mime
    return { dataUrl: buf.length ? `data:${mime};base64,${buf.toString('base64')}` : '' }
  }

  deleteImage(devId) {
    const dev = this.db.prepare('select cover_image_id from T_ME_Equipment where FInterID = ? and deleted_at is null').get(Number(devId))
    if (!dev) throw new Error(`设备 ${devId} 不存在或已删除`)
    if (dev.cover_image_id == null) return { ok: true }
    this.purgeImageRow(Number(dev.cover_image_id))
    this.db.prepare('update T_ME_Equipment set cover_image_id = null where FInterID = ?').run(Number(devId))
    const dir = join(this.dataDir, 'images', `dev${Number(devId)}`)
    try { if (existsSync(dir) && readdirSync(dir).length === 0) rmdirSync(dir) } catch { /* ignore */ }
    return { ok: true }
  }

  purgeImageRow(imageId) {
    const img = this.db.prepare('select file_path, thumb_path from equipment_image where id = ?').get(Number(imageId))
    if (!img) return
    for (const rel of [img.file_path, img.thumb_path]) {
      if (!rel) continue
      try { rmSync(join(this.dataDir, rel), { force: true }) } catch { /* ignore */ }
    }
    this.db.prepare('delete from equipment_image where id = ?').run(Number(imageId))
  }

  stats() {
    const one = (sql, ...p) => Number(this.db.prepare(sql).get(...p).c)
    return {
      total: one('select count(*) c from T_ME_Equipment where deleted_at is null'),
      running: one("select count(*) c from T_ME_Equipment where deleted_at is null and FDevStatus in ('正常','运行中')"),
      abnormal: one("select count(*) c from T_ME_Equipment where deleted_at is null and FDevStatus in ('停机','维修中','保养中','报废')"),
      maintainDue: one('select count(*) c from T_ME_Equipment where deleted_at is null and maint_interval_hours > 0 and used_hours - last_maint_hours >= maint_interval_hours'),
      lifeLow: one('select count(*) c from T_ME_Equipment where deleted_at is null and FDesignLife > 0 and ((FLifeWarn > 0 and (FDesignLife - used_hours) <= FLifeWarn) or (FLifeWarn <= 0 and used_hours * 100 >= FDesignLife * 90))'),
    }
  }

  async backupTo(destPath) {
    const p = backup(this.db, destPath)
    if (p && typeof p.then === 'function') await p
    return { ok: true, destPath }
  }

  // ---------- 19 个业务/档案子页通用台账 ----------
  devNumbers() {
    return this.db.prepare("select FDevNumber from T_ME_Equipment where deleted_at is null and FStatus = 1 and FDevStatus <> '报废' order by FDevNumber").all().map((r) => r.FDevNumber)
  }

  pageDropdownCtx() {
    const itemOptions = {}
    for (const k of Object.keys(ITEM_DEFS)) {
      itemOptions[k] = getItemList(this.db, k, null, this.curOrgName()).data.filter((r) => r['状态'] === '启用').map((r) => r['名称'])
    }
    const refValues = {}
    const refRows = {}
    for (const def of Object.values(PAGE_DEFS)) {
      const allFields = [...def.fields, ...(def.bodies || []).flatMap((b) => b.fields)]
      for (const f of allFields) {
        if (!f.refOf || f.refOf in refValues) continue
        const t = PAGE_DEFS[f.refOf]
        const auditGate = t && auditableColOf(f.refOf) === 'FBillState' ? ' and FBillState = 1' : ''
        refValues[f.refOf] = t && t.codeCol
          ? this.db.prepare(`select ${t.codeCol} as c from ${t.table} where deleted_at is null${auditGate} order by 1`).all().map((r) => r.c)
          : []
        if (t) {
          const cols = t.fields.filter((x) => !x.hidden && String(x.dbCol) !== 'FInterID').map((x) => x.dbCol)
          refRows[f.refOf] = cols.length ? this.db.prepare(`select ${cols.join(', ')} from ${t.table} where deleted_at is null${auditGate}`).all() : []
        }
      }
    }
    const devRows = this.db.prepare("select FDevNumber, FName, used_hours, FDevStatus, FDevPlace, FDept, FProdLine from T_ME_Equipment where deleted_at is null and FStatus = 1 and FDevStatus <> '报废'").all()
    return { itemOptions, refValues, refRows, devRows }
  }

  listPage(strFunc, { keyword = '', page = 1, pageSize = 20, FilterList = [], filterForm = {} } = {}) {
    const def = PAGE_DEFS[String(strFunc)]
    if (!def) throw new Error(`未知子页 strFunc：${strFunc}`)
    const where = ['deleted_at IS NULL']
    const params = []
    const org = this.curOrgName()
    if (org) { where.push("(FORGID = '' OR FORGID IS NULL OR FORGID = ?)"); params.push(org) }
    const kw = String(keyword || '').trim()
    if (kw) {
      const textCols = def.fields.filter((f) => !f.hidden && !/^(int|decimal)$/.test(f.type) && f.dbCol).map((f) => f.dbCol)
      if (textCols.length) {
        where.push(`(${textCols.map((c) => `${c} LIKE ?`).join(' OR ')})`)
        for (let i = 0; i < textCols.length; i++) params.push(`%${kw}%`)
      }
    }
    for (const f of Array.isArray(FilterList) ? FilterList : []) {
      const col = pageFilterColOf(strFunc, f.name)
      const val = String(f.value ?? '').trim()
      if (!val) continue
      if (!col) { where.push('1 = 0'); continue }
      if (/_From$/i.test(String(f.name))) { where.push(`${col} >= ?`); params.push(val) }
      else if (/_To$/i.test(String(f.name))) { where.push(`${col} <= ?`); params.push(val.length === 10 ? `${val} 23:59:59` : val) }
      else { where.push(`${col} LIKE ?`); params.push(`%${val}%`) }
    }
    for (const [k, v0] of Object.entries(filterForm || {})) {
      const val = String(v0 ?? '').trim()
      if (!val) continue
      const col = pageFilterColOf(strFunc, k)
      if (!col) continue
      if (/_From$/i.test(k)) { where.push(`${col} >= ?`); params.push(val) }
      else if (/_To$/i.test(k)) { where.push(`${col} <= ?`); params.push(val.length === 10 ? `${val} 23:59:59` : val) }
      else { where.push(`${col} LIKE ?`); params.push(`%${val}%`) }
    }
    const w = where.join(' AND ')
    const total = Number(this.db.prepare(`select count(*) c from ${def.table} where ${w}`).get(...params).c)
    const lim = Math.max(1, Math.min(100000, Number(pageSize) || 20))
    const off = (Math.max(1, Number(page) || 1) - 1) * lim
    const rows = this.db.prepare(`select * from ${def.table} where ${w} order by FInterID desc limit ? offset ?`).all(...params, lim, off)
    return { head: rows.map((r) => pageRowToContract(strFunc, r)), totalCount: total }
  }

  getPage(strFunc, id) {
    const def = PAGE_DEFS[String(strFunc)]
    if (!def) throw new Error(`未知子页 strFunc：${strFunc}`)
    const r = this.db.prepare(`select * from ${def.table} where FInterID = ? and deleted_at is null`).get(Number(id))
    return r ? pageRowToContract(strFunc, r) : null
  }

  getPageBodies(strFunc, id) {
    const def = PAGE_DEFS[String(strFunc)]
    const out = {}
    for (const b of (def && def.bodies) || []) {
      const rows = this.db.prepare(`select * from ${b.table} where FInterID = ? order by FEntryID`).all(Number(id))
      out[b.tab] = rows.map((r) => pageBodyRowToContract(strFunc, b.tab, r))
    }
    return out
  }

  savePage(strFunc, contract, bodies = null) {
    const def = PAGE_DEFS[String(strFunc)]
    if (!def) throw new Error(`未知子页 strFunc：${strFunc}`)
    const bodyPlans = []
    if (bodies && typeof bodies === 'object' && Array.isArray(def.bodies)) {
      for (const b of def.bodies) {
        if (!Object.prototype.hasOwnProperty.call(bodies, b.tab)) continue
        const list = Array.isArray(bodies[b.tab]) ? bodies[b.tab] : []
        const rows = list.map((item) => pageBodyContractToRow(strFunc, b.tab, item))
        bodyPlans.push({ table: b.table, rows })
      }
    }
    const inTx = bodyPlans.length > 0
    if (inTx) this.db.exec('BEGIN IMMEDIATE')
    try {
      const result = this.savePageHead(def, strFunc, contract)
      for (const p of bodyPlans) {
        this.db.prepare(`delete from ${p.table} where FInterID = ?`).run(result.id)
        for (const phys of p.rows) {
          const cols = Object.keys(phys)
          this.db.prepare(`insert into ${p.table}(FInterID${cols.length ? ',' + cols.join(',') : ''}) values (?${cols.length ? ',' + cols.map(() => '?').join(',') : ''})`)
            .run(result.id, ...cols.map((c) => phys[c]))
        }
      }
      if (inTx) this.db.exec('COMMIT')
      return result
    } catch (e) {
      if (inTx) { try { this.db.exec('ROLLBACK') } catch { /* ignore */ } }
      throw e
    }
  }

  savePageHead(def, strFunc, contract) {
    const row = pageContractToRow(strFunc, contract)
    const id = Number(row.FInterID) || 0
    this.orgGate()
    row.FORGID = this.curOrgName()
    for (const f of def.fields) {
      if (!f.required) continue
      const provided = row[f.dbCol] !== undefined
      const val = row[f.dbCol]
      const empty = val === undefined || val === null || String(val).trim() === ''
      if (id ? (provided && empty) : empty) throw new Error(`${f.title || f.metaKey}不能为空`)
    }
    if (String(strFunc) === '203045') {
      const hasNum = row.FRptUseHours !== undefined && row.FRptUseHours !== null
      if ((!id && !hasNum) || (hasNum && !(Number(row.FRptUseHours) > 0))) {
        throw new Error('汇报使用时长必须大于 0')
      }
    }
    const cols = pageColsInsert(strFunc).filter((c) => row[c] !== undefined && row[c] !== null)
    if (id) {
      const stCol = auditableColOf(strFunc)
      if (stCol !== '' && stCol !== 'FStatus') {
        const st = this.db.prepare(`select * from ${def.table} where FInterID = ? and deleted_at is null`).get(id)
        if (st && String(st[stCol]) === '1') throw new Error(`${this.billLabel(strFunc, st)}已审核，不能修改，请先反审核`)
      }
      try {
        if (cols.length) {
          const sets = cols.map((c) => `${c} = ?`).join(', ')
          const r = this.db.prepare(`update ${def.table} set ${sets}, FModifyTime = datetime('now','localtime') where FInterID = ? and deleted_at is null`)
            .run(...cols.map((c) => row[c]), id)
          if (r.changes === 0) throw new Error(`${def.name} ${id} 不存在或已删除`)
        }
      } catch (e) {
        if (/UNIQUE/i.test(String(e.message)) && def.codeCol) throw new Error(`${def.codeLabel}「${row[def.codeCol]}」已存在`)
        throw e
      }
      return { ok: true, id, mode: 'update' }
    }
    let r
    try {
      r = this.db.prepare(`insert into ${def.table}(${cols.join(', ')}) values (${cols.map(() => '?').join(', ')})`)
        .run(...cols.map((c) => row[c]))
    } catch (e) {
      if (/UNIQUE/i.test(String(e.message)) && def.codeCol) throw new Error(`${def.codeLabel}「${row[def.codeCol]}」已存在`)
      throw e
    }
    const newId = Number(r.lastInsertRowid)
    if (def.billNoPrefix) {
      this.db.prepare(`update ${def.table} set FBillNo = ? where FInterID = ?`).run(pageBillNo(def, newId, new Date()), newId)
    }
    return { ok: true, id: newId, mode: 'add' }
  }

  deletePage(strFunc, id) {
    const def = PAGE_DEFS[String(strFunc)]
    if (!def) throw new Error(`未知子页 strFunc：${strFunc}`)
    const why = this.deleteBlockReason(strFunc, id)
    if (why.kind !== 'ok') throw new Error(why.msg)
    const r = this.db.prepare(`update ${def.table} set deleted_at = datetime('now','localtime'), FModifyTime = datetime('now','localtime') where FInterID = ? and deleted_at is null`).run(Number(id))
    if (r.changes === 0) throw new Error(`${def.name} ${id} 不存在或已删除`)
    return { ok: true, id: Number(id) }
  }

  listItem(strFunc, filterForm = null) { return getItemList(this.db, strFunc, filterForm, this.curOrgName()) }
  itemOperate(input) { return itemOperate(this.db, input, this.curOrgName()) }
  close() { this.db.close() }
}

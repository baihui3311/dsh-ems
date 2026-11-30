// server/sqlite/db.js —— 个人版设备连接与迁移（node:sqlite · raw ESM · 零外部依赖）
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readdirSync, readFileSync, unlinkSync, copyFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const MIGRATIONS_DIR = join(HERE, '..', 'migrations')
export const DB_FILENAME = 'device-personal.db'

export function resolveDataDir(explicit) {
  return explicit || process.env.M10_DEVICE_PERSONAL_DATADIR || join(homedir(), '.m10-device-personal')
}

export function getUserVersion(db) {
  return Number(db.prepare('pragma user_version').get().user_version) || 0
}

export function runMigrations(db) {
  const cur = getUserVersion(db)
  const files = readdirSync(MIGRATIONS_DIR)
    .filter((f) => /^\d+_.+\.sql$/.test(f))
    .sort((a, b) => Number(a.split('_')[0]) - Number(b.split('_')[0]))
  for (const f of files) {
    const ver = Number(f.split('_')[0])
    if (ver <= cur) continue
    const sql = readFileSync(join(MIGRATIONS_DIR, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.exec(`pragma user_version = ${ver}`)
      db.exec('COMMIT')
    } catch (e) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败: ${e.message}`)
    }
  }
  return getUserVersion(db)
}

export function openDatabase(dataDirOpt) {
  const dataDir = resolveDataDir(dataDirOpt)
  mkdirSync(dataDir, { recursive: true })
  mkdirSync(join(dataDir, 'images'), { recursive: true })
  mkdirSync(join(dataDir, 'backups'), { recursive: true })
  const dbPath = join(dataDir, DB_FILENAME)
  const db = new DatabaseSync(dbPath)
  db.exec('pragma journal_mode = WAL')
  db.exec('pragma foreign_keys = ON')
  db.exec('pragma busy_timeout = 5000')
  runMigrations(db)
  return { db, dataDir, dbPath }
}

const DEFAULT_DICTS = {
  device_type: ['注塑机', '冲压机', 'CNC加工中心', '压铸机', '机器人', '检测设备', '其他'],
  device_status: ['正常', '运行中', '停机', '保养中', '维修中', '闲置', '报废'],
  device_location: ['一车间A区', '一车间B区', '二车间A区', '维修区', '待报废区'],
  fault_level: ['一般', '重要', '紧急'],
  repair_status: ['待处理', '维修中', '已修复'],
  server_type: ['内部维修', '委外维修'],
  part_type: ['机械部件', '电气部件', '液压部件', '气动部件', '传感器'],
  spare_property: ['易损件', '标准件', '专用件', '耗材'],
  unit: ['个', '件', '套', '台', '米', '升', '千克'],
  currency: ['人民币', '美元', '欧元', '日元'],
  scrap_type: ['正常报废', '故障报废', '淘汰报废'],
}

export function seedDefaults(db, { dicts = true, sampleDevices = false } = {}) {
  if (dicts) {
    const ins = db.prepare('insert or ignore into dict_option(category, value, sort_order) values (?, ?, ?)')
    for (const [cat, arr] of Object.entries(DEFAULT_DICTS)) {
      arr.forEach((v, i) => ins.run(cat, v, i + 1))
    }
    const hasOrg = db.prepare("select count(*) c from T_ME_Item where FItemType = 'DevOrg' and deleted_at is null").get().c
    if (!hasOrg) {
      db.prepare("insert into T_ME_Item(FItemType, FNumber, FName, FStatus, FORGID) values ('DevOrg', 'ORG01', '总部', 0, '总部')").run()
    }
    const seedItems = [
      ['DevType', 'DT01', '注塑机'], ['DevType', 'DT02', 'CNC加工中心'], ['DevType', 'DT03', '冲压机'],
      ['DevLocation', 'LOC01', '一车间A区'], ['DevLocation', 'LOC02', '二车间B区'],
      ['DevDept', 'D01', '注塑车间'], ['DevDept', 'D02', '机加车间'],
      ['DevProdLine', 'PL01', '注塑1号线'], ['DevProdLine', 'PL02', 'CNC产线'],
      ['DevEmployee', 'E01', '张伟'], ['DevEmployee', 'E02', '李明'], ['DevEmployee', 'E03', '赵工'],
      ['DevUnit', 'U01', '个'], ['DevUnit', 'U02', '件'], ['DevUnit', 'U03', '套'],
      ['DevCurrency', 'CNY', '人民币'],
    ]
    const insItem = db.prepare("insert or ignore into T_ME_Item(FItemType, FNumber, FName, FStatus, FORGID) values (?, ?, ?, 0, '总部')")
    for (const [cls, no, name] of seedItems) insItem.run(cls, no, name)
  }
  if (sampleDevices) {
    const exists = db.prepare("select count(*) c from T_ME_Equipment where deleted_at is null").get().c
    if (!exists) {
      db.prepare(`insert into T_ME_Equipment(
        FDevNumber, FName, FModel, FType, FDevStatus, FDevPlace, FDept, FProdLine,
        FDesignLife, used_hours, FLifeWarn, maint_interval_hours, last_maint_hours, FStatus, FORGID, remark
      ) values ('DEV-SAMPLE-001', '示例注塑机（可删除）', 'HT-250T', '注塑机', '正常', '一车间A区', '注塑车间', '注塑1号线',
        20000, 0, 2000, 500, 0, 1, '总部', '开箱示例设备，可自由编辑或删除')`).run()
    }
  }
}

export function restoreFromBackup(curDb, backupFile, dataDirOpt) {
  const dataDir = resolveDataDir(dataDirOpt)
  const dbPath = join(dataDir, DB_FILENAME)
  try { curDb.close() } catch { /* ignore */ }
  for (const suffix of ['-wal', '-shm']) {
    try { unlinkSync(dbPath + suffix) } catch { /* ignore */ }
  }
  copyFileSync(backupFile, dbPath)
  return openDatabase(dataDirOpt)
}

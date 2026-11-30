// server/sqlite/personal.schema.js —— 个人版设备档案（203001）字段映射、契约翻译与派生计算
import { convertRulesFor } from './personal.push.js'

export const DEVICE_FIELDS = [
  { metaKey: '使用组织', dbCol: 'FORGID', title: '使用组织', type: 'dict', dict: 'org', itemRef: 'DevOrg', readonly: true, showLock: true },
  { metaKey: '单据内码', dbCol: 'FInterID', title: '内码', type: 'int', hidden: true },
  { metaKey: '设备编号', dbCol: 'FDevNumber', title: '设备编号', type: 'text', required: true },
  { metaKey: '设备名称', dbCol: 'FName', title: '设备名称', type: 'text', required: true },
  { metaKey: '设备简称', dbCol: 'FBriefName', title: '设备简称', type: 'text' },
  { metaKey: '规格型号', dbCol: 'FModel', title: '规格型号', type: 'text' },
  { metaKey: '类型', dbCol: 'FType', title: '设备类型', type: 'dict', dict: 'device_type', itemRef: 'DevType' },
  { metaKey: '设备小类', dbCol: 'FSmallType', title: '设备小类', type: 'text' },
  { metaKey: '状态', dbCol: 'FDevStatus', title: '设备状态', type: 'enum', enum: ['正常', '运行中', '停机', '保养中', '维修中', '闲置', '报废'], default: '正常' },
  { metaKey: '存放地点', dbCol: 'FDevPlace', title: '存放地点', type: 'dict', dict: 'device_location', itemRef: 'DevLocation' },
  { metaKey: '设备组', dbCol: 'FDevGroup', title: '设备组', type: 'dict', dict: 'device_group', itemRef: 'DevGroup' },
  { metaKey: '所属部门', dbCol: 'FDept', title: '车间/部门', type: 'dict', dict: 'dept', itemRef: 'DevDept' },
  { metaKey: '生产中心', dbCol: 'FProdLine', title: '生产中心', type: 'dict', dict: 'prod_line', itemRef: 'DevProdLine' },
  { metaKey: '存放仓库', dbCol: 'FStock', title: '存放仓库', type: 'dict', dict: 'stock', itemRef: 'DevStock' },
  { metaKey: '存放仓位', dbCol: 'FStorageLoc', title: '存放仓位', type: 'dict', dict: 'storage_loc', itemRef: 'DevLocation' },
  { metaKey: '保养方案', dbCol: 'FMainSche', title: '保养方案', type: 'text' },
  { metaKey: '点检方案', dbCol: 'FCheckSche', title: '点检方案', type: 'text' },
  { metaKey: '保养岗位', dbCol: 'FMainRole', title: '保养岗位', type: 'dict', dict: 'position', itemRef: 'DevPosition' },
  { metaKey: '点检岗位', dbCol: 'FCheckRole', title: '点检岗位', type: 'dict', dict: 'position', itemRef: 'DevPosition' },
  { metaKey: '供应商', dbCol: 'FSupplier', title: '供应商', type: 'dict', dict: 'supplier', itemRef: 'DevSupplier' },
  { metaKey: '客户', dbCol: 'FCust', title: '客户', type: 'dict', dict: 'customer', itemRef: 'DevCustomer' },
  { metaKey: '接收日期', dbCol: 'FReceiverDate', title: '接收日期', type: 'date' },
  { metaKey: '启用日期', dbCol: 'FEnableDate', title: '启用日期', type: 'date' },
  { metaKey: '报废日期', dbCol: 'FScrapDate', title: '报废日期', type: 'date' },
  { metaKey: '变更日期', dbCol: 'FDevChargeDate', title: '变更日期', type: 'date' },
  { metaKey: '标准周期', dbCol: 'FCycle', title: '标准周期(S)', type: 'decimal' },
  { metaKey: '设计产能', dbCol: 'FDESCY', title: '设计产能(8H)', type: 'decimal' },
  { metaKey: '标准产能', dbCol: 'FLevelCY', title: '标准产能(8H)', type: 'decimal' },
  { metaKey: '金额', dbCol: 'FDevCost', title: '设备金额', type: 'decimal' },
  { metaKey: '设计寿命', dbCol: 'FDesignLife', title: '设计寿命(小时)', type: 'decimal' },
  { metaKey: '寿命报警线', dbCol: 'FLifeWarn', title: '寿命报警线(小时)', type: 'decimal' },
  { metaKey: '累计运行时长', dbCol: 'used_hours', title: '累计运行时长(小时)', type: 'decimal', readonly: true, showReadonly: true },
  { metaKey: '剩余寿命', dbCol: 'FRemainLifeQty', title: '剩余寿命(小时)', type: 'decimal', readonly: true, showReadonly: true },
  { metaKey: '保养周期', dbCol: 'maint_interval_hours', title: '保养周期(小时)', type: 'decimal' },
  { metaKey: '上次保养时长', dbCol: 'last_maint_hours', title: '上次保养(小时)', type: 'decimal', readonly: true, showReadonly: true },
  { metaKey: '备注', dbCol: 'remark', title: '备注', type: 'memo' },
  { metaKey: '封面图', dbCol: '', title: '封面图', type: 'image', noList: true },
  { metaKey: '创建时间', dbCol: 'FCreateDate', title: '创建时间', type: 'datetime', readonly: true },
  { metaKey: '更新时间', dbCol: 'FModifyTime', title: '更新时间', type: 'datetime', readonly: true },
]

export const LIST_FIELDS = DEVICE_FIELDS.filter((f) => !f.hidden && !f.noList)
export const FORM_FIELDS = DEVICE_FIELDS.filter((f) => !f.hidden && (!f.readonly || f.showLock || f.showReadonly))
export const NUMERIC_METAKEYS = new Set(DEVICE_FIELDS.filter((f) => /^(int|decimal)$/i.test(f.type)).map((f) => f.metaKey))

const META2DB = new Map(DEVICE_FIELDS.map((f) => [f.metaKey, f.dbCol]))
const DB2META = new Map(DEVICE_FIELDS.map((f) => [f.dbCol, f.metaKey]))

export function toContractRow(row) {
  const out = {}
  for (const [dbCol, v] of Object.entries(row || {})) {
    const k = DB2META.get(dbCol)
    if (k) out[k] = v
  }
  if (row && row.FStatus !== undefined) {
    out['FStatus'] = String(row.FStatus)
    out['单据状态'] = ({ '1': '已审核', '6': '已关闭' })[String(row.FStatus)] || '创建'
  }
  if (row && row.FCreater !== undefined) out['FCreater'] = row.FCreater
  if (row && row.FApproverID !== undefined) out['FApproverID'] = row.FApproverID
  if (row && row.FApproverDate !== undefined) out['FApproverDate'] = row.FApproverDate
  return out
}

export function fromContractRow(contract) {
  const out = {}
  for (const [k, v] of Object.entries(contract || {})) {
    const dbCol = META2DB.get(k)
    if (dbCol) out[dbCol] = v === undefined ? null : v
  }
  if (Object.prototype.hasOwnProperty.call(contract || {}, 'FCreater')) out.FCreater = contract.FCreater
  return out
}

function dtypeOf(f) {
  switch (f.type) {
    case 'int': return { FDataType: 'Int', FInputType: '手工录入' }
    case 'decimal': return { FDataType: 'Decimal', FInputType: '手工录入' }
    case 'datetime': return { FDataType: 'DateTime', FInputType: '手工录入' }
    case 'date': return { FDataType: 'Date', FInputType: '手工录入' }
    case 'memo': return { FDataType: 'Varchar', FInputType: '手工录入' }
    case 'image': return { FDataType: 'Image', FInputType: '手工录入' }
    case 'dict':
    case 'enum': return { FDataType: 'Varchar', FInputType: '下拉查询选择' }
    default: return { FDataType: 'Varchar', FInputType: '手工录入' }
  }
}

export function buildFilterMeta(strFunc = '203001', dictOptions = {}, itemOptions = {}, curOrgName = '') {
  const infoRow = (f) => {
    const dt = dtypeOf(f)
    const row = {
      FField: f.metaKey,
      FFieldName: f.title || f.metaKey,
      FType: 'H',
      FTABNumber: 'H',
      FDataType: dt.FDataType,
      FInputType: dt.FInputType,
      FIsMust: f.required ? 1 : 0,
      FDefaultValue: f.showLock ? curOrgName : (f.metaKey === '状态' ? '正常' : (f.default || '')),
      FIsAlter: f.readonly ? 0 : 1,
      FIsAPAlter: 0,
      FDecPlaces: dt.FDataType === 'Decimal' ? 2 : (dt.FDataType === 'Int' ? 0 : -1),
      FLength: dt.FDataType === 'Varchar' ? 256 : 0,
    }
    const opts = (f.itemRef && Array.isArray(itemOptions[f.itemRef]))
      ? itemOptions[f.itemRef]
      : ((f.dict && Array.isArray(dictOptions[f.dict])) ? dictOptions[f.dict] : (Array.isArray(f.enum) ? f.enum : null))
    if (opts && opts.length) row._options = opts.map((v) => ({ value: String(v), label: String(v) }))
    else if (f.itemRef) row.FInputType = '手工录入'
    return row
  }
  const filterRow = (f) => {
    const dt = dtypeOf(f)
    return { 列名: f.title || f.metaKey, 数据类型: dt.FDataType, 类型: 'H', 数据字段: f.metaKey, FTABNumber: 'H' }
  }
  const byMeta = (k) => DEVICE_FIELDS.find((f) => f.metaKey === k)
  return {
    ok: true,
    strFunc,
    doc: {
      FName: '设备档案',
      FTableName: 'T_ME_Equipment',
      FIsBody: false,
      FBodyName: '',
      FIsBillStatus: true,
      FIsCloseStatus: false,
      FIsPrint: false,
      FIsBRPrint: false,
      FBRFuncNumber: '',
      FBRFilterStr: '',
      FBRFilterCol: '',
      FDefDatediffType: 'M',
      FDefDatediff: 0,
    },
    columnCount: FORM_FIELDS.length,
    info: FORM_FIELDS.map(infoRow),
    tabs: [
      { FTABNumber: 'H', FType: 'H', FTABName: '基本信息', FTableName: 'T_ME_Equipment', FIsMust: 0, FIsAlter: 1, FIndex: 1, FBodyIsDel: false, FBodyIsSave: true, FBodyIsVisable: true },
    ],
    filters: ['设备编号', '设备名称', '类型', '状态', '存放地点', '创建时间'].map((k) => filterRow(byMeta(k))),
    actions: [],
    convertRules: convertRulesFor(strFunc),
    printTemplates: [],
    tpList: [],
    message: '',
  }
}

export function buildBillInit(strFunc = '203001', dictOptions = {}, itemOptions = {}, curOrgName = '') {
  const meta = buildFilterMeta(strFunc, dictOptions, itemOptions, curOrgName)
  return {
    Info: meta.info,
    List: [meta.doc],
    Tab: meta.tabs,
    Action: [],
    BTF_ConvertRule: [],
    bodyheader: {},
    srcbtn: [],
    pageset: {},
    template: {},
  }
}

export function buildDataHead() {
  return LIST_FIELDS.map((f) => {
    const dt = dtypeOf(f)
    return {
      name: f.metaKey,
      title: f.title || f.metaKey,
      fix: '',
      type: 'normal',
      contentTip: true,
      must: f.required === true,
      edit: false,
      hide: false,
      valueType: dt.FDataType,
    }
  })
}

const LIST_COL_BY_FILTER = new Map([
  ...DEVICE_FIELDS.map((f) => [f.metaKey, f.dbCol]),
  ...DEVICE_FIELDS.map((f) => [`H_H_${f.metaKey}`, f.dbCol]),
  ['制单日期', 'FCreateDate'],
  ['FCreateDate', 'FCreateDate'],
])

export const DEVICE_DB_COLS = DEVICE_FIELDS.map((f) => f.dbCol)

export function filterColOf(key) {
  return LIST_COL_BY_FILTER.get(String(key)) || LIST_COL_BY_FILTER.get(String(key).replace(/^H_H_/, '').replace(/_(From|To)$/, '')) || ''
}

/** 派生字段：剩余寿命(小时)、剩余寿命百分比、距下次保养时长（概览/详情/卡片实时计算，不落库）。 */
export function withDerived(row) {
  const design = Number(row['设计寿命']) || 0
  const used = Number(row['累计运行时长']) || 0
  const interval = Number(row['保养周期']) || 0
  const lastMaint = Number(row['上次保养时长']) || 0
  return {
    ...row,
    剩余寿命: design > 0 ? Math.max(0, Number((design - used).toFixed(2))) : 0,
    剩余寿命百分比: design > 0 ? Math.max(0, Math.round(((design - used) / design) * 100)) : null,
    距下次保养时长: interval > 0 ? Math.max(0, Number((interval - Math.max(0, used - lastMaint)).toFixed(2))) : null,
  }
}

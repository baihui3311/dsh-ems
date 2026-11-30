// server/sqlite/personal.pages.js —— 个人版设备 19 个业务/档案子页 schema、元数据、表体与下游引用引擎
import { convertRulesFor } from './personal.push.js'

const ORG_F = { metaKey: '使用组织', dbCol: 'FORGID', title: '使用组织', type: 'dict', dict: 'org', itemRef: 'DevOrg', readonly: true, showLock: true }
const ID_F = { metaKey: '单据内码', dbCol: 'FInterID', title: '内码', type: 'int', hidden: true }
const BILLNO_F = { metaKey: '单据编号', dbCol: 'FBillNo', title: '单据编号', type: 'text', readonly: true }
const TIME_FS = [
  { metaKey: '创建时间', dbCol: 'FCreateDate', title: '创建时间', type: 'datetime', readonly: true },
  { metaKey: '更新时间', dbCol: 'FModifyTime', title: '更新时间', type: 'datetime', readonly: true },
]

export const PAGE_DEFS = {
  '203003': {
    strFunc: '203003', name: '设备部件档案', table: 'T_ME_Part', codeCol: 'FPartNumber', codeLabel: '部件编号',
    fields: [
      ORG_F, ID_F,
      { metaKey: '部件编号', dbCol: 'FPartNumber', title: '部件编号', type: 'text', required: true },
      { metaKey: '部件名称', dbCol: 'FName', title: '部件名称', type: 'text', required: true },
      { metaKey: '规格', dbCol: 'FModel', title: '规格型号', type: 'text' },
      { metaKey: '所属设备', dbCol: 'FDevNumber', title: '所属设备', type: 'text', devRef: true },
      { metaKey: '部件类型', dbCol: 'FPartType', title: '部件类型', type: 'dict', dict: 'part_type' },
      { metaKey: '部件分类', dbCol: 'FPartClass', title: '部件分类', type: 'item', itemRef: 'DevPartClass' },
      { metaKey: '数量', dbCol: 'qty', title: '库存数量', type: 'decimal' },
      { metaKey: '更换周期', dbCol: 'replace_cycle_hours', title: '更换周期(小时)', type: 'decimal' },
      { metaKey: '状态', dbCol: 'FDevStatus', title: '状态', type: 'enum', enum: ['正常', '停用', '报废'], default: '正常' },
      { metaKey: '备注', dbCol: 'remark', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['部件编号', '部件名称', '所属设备', '状态'],
  },
  '203004': {
    strFunc: '203004', name: '设备备件档案', table: 'T_ME_Spare', codeCol: 'FSpareNumber', codeLabel: '备件编号',
    fields: [
      ORG_F, ID_F,
      { metaKey: '备件编号', dbCol: 'FSpareNumber', title: '备件编号', type: 'text', required: true },
      { metaKey: '备件名称', dbCol: 'FName', title: '备件名称', type: 'text', required: true },
      { metaKey: '备件型号', dbCol: 'FModel', title: '备件型号', type: 'text' },
      { metaKey: '备件属性', dbCol: 'FProperty', title: '备件属性', type: 'dict', dict: 'spare_property' },
      { metaKey: '助记码', dbCol: 'FHelpCode', title: '助记码', type: 'text' },
      { metaKey: '基本单位', dbCol: 'FUnit', title: '基本单位', type: 'dict', dict: 'unit', itemRef: 'DevUnit' },
      { metaKey: '库存数量', dbCol: 'qty', title: '库存数量', type: 'decimal' },
      { metaKey: '单价', dbCol: 'FPrice', title: '单价', type: 'decimal' },
      { metaKey: '币别', dbCol: 'FCurrency', title: '币别', type: 'dict', dict: 'currency', itemRef: 'DevCurrency', default: '人民币' },
      { metaKey: '默认仓库', dbCol: 'FStock', title: '默认仓库', type: 'dict', dict: 'stock', itemRef: 'DevStock' },
      { metaKey: '默认仓位', dbCol: 'FStorageLoc', title: '默认仓位', type: 'dict', dict: 'storage_loc', itemRef: 'DevLocation' },
      { metaKey: '供应商', dbCol: 'FSupplier', title: '供应商', type: 'dict', dict: 'supplier', itemRef: 'DevSupplier' },
      { metaKey: '备注', dbCol: 'remark', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['备件编号', '备件名称', '备件属性', '币别'],
  },
  '203010': {
    strFunc: '203010', name: '点检项目', table: 'T_ME_ChkItem', codeCol: 'FNumber', codeLabel: '点检项目编码',
    fields: [
      ORG_F, ID_F,
      { metaKey: '点检项目编码', dbCol: 'FNumber', title: '点检项目编码', type: 'text', required: true },
      { metaKey: '点检项目类型', dbCol: 'FChkItemType', title: '点检项目类型', type: 'item', itemRef: 'DevChkItemType' },
      { metaKey: '点检项目', dbCol: 'FChkItem', title: '点检项目', type: 'text', required: true },
      { metaKey: '点检要求', dbCol: 'FChkAsk', title: '点检要求', type: 'text' },
      { metaKey: '说明', dbCol: 'FExplain', title: '说明', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['点检项目编码', '点检项目类型', '点检项目'],
  },
  '203011': {
    strFunc: '203011', name: '点检方案', table: 'T_ME_ChkSched', codeCol: 'FNumber', codeLabel: '点检方案编码',
    fields: [
      ORG_F, ID_F,
      { metaKey: '点检方案编码', dbCol: 'FNumber', title: '点检方案编码', type: 'text', required: true },
      { metaKey: '点检方案名称', dbCol: 'FName', title: '点检方案名称', type: 'text', required: true },
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', devRef: true },
      { metaKey: '适用产线', dbCol: 'FMach', title: '适用产线', type: 'dict', dict: 'prod_line', itemRef: 'DevProdLine' },
      { metaKey: '方案说明', dbCol: 'FExplain', title: '方案说明', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '点检项目明细', table: 'T_ME_ChkSchedEntry', fields: [
        { metaKey: '点检项目类型', dbCol: 'FChkItemType', title: '点检项目类型', type: 'item', itemRef: 'DevChkItemType' },
        { metaKey: '点检项目编码', dbCol: 'FChkItemNumber', title: '点检项目编码', type: 'text', required: true, refOf: '203010', attach: { 点检项目: 'FChkItem', 点检要求: 'FChkAsk', 点检项目类型: 'FChkItemType' } },
        { metaKey: '点检项目', dbCol: 'FChkItem', title: '点检项目', type: 'text' },
        { metaKey: '点检要求', dbCol: 'FChkAsk', title: '点检要求', type: 'text' },
        { metaKey: '点检标准', dbCol: 'FChkStandard', title: '点检标准', type: 'text' },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
    ],
    filterKeys: ['点检方案编码', '点检方案名称', '设备编码'],
  },
  '203014': {
    strFunc: '203014', name: '设备点检任务单', table: 'T_ME_CheckTask', billNoPrefix: 'DJ',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true, attach: { 设备名称: 'FName' } },
      { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
      { metaKey: '点检方案编码', dbCol: 'FScheNumber', title: '点检方案编码', type: 'text', refOf: '203011', attach: { 点检方案名称: 'FName' } },
      { metaKey: '点检方案名称', dbCol: 'FScheName', title: '点检方案名称', type: 'text' },
      { metaKey: '点检计划开始时间', dbCol: 'FChkPlanStartTime', title: '点检计划开始时间', type: 'date' },
      { metaKey: '点检计划结束时间', dbCol: 'FChkPlanEndTime', title: '点检计划结束时间', type: 'date' },
      { metaKey: '接收人', dbCol: 'FReceiverEmp', title: '接收人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '班制', dbCol: 'FShift', title: '班制', type: 'text' },
      { metaKey: '来源单据号', dbCol: 'FSourceBillNo', title: '来源单据号', type: 'text' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '点检项目明细', table: 'T_ME_CheckTaskEntry', fields: [
        { metaKey: '点检项目类型', dbCol: 'FChkItemType', title: '点检项目类型', type: 'item', itemRef: 'DevChkItemType' },
        { metaKey: '点检项目编码', dbCol: 'FChkItemNumber', title: '点检项目编码', type: 'text', required: true, refOf: '203010', attach: { 点检项目: 'FChkItem', 点检要求: 'FChkAsk', 点检项目类型: 'FChkItemType' } },
        { metaKey: '点检项目', dbCol: 'FChkItem', title: '点检项目', type: 'text' },
        { metaKey: '点检要求', dbCol: 'FChkAsk', title: '点检要求', type: 'text' },
        { metaKey: '点检数值', dbCol: 'FChkValue', title: '点检数值', type: 'text' },
        { metaKey: '点检结果', dbCol: 'FChkResult', title: '点检结果', type: 'enum', enum: ['合格', '不合格'] },
        { metaKey: '点检标准', dbCol: 'FChkStandard', title: '点检标准', type: 'text' },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
    ],
    filterKeys: ['单据编号', '设备编码', '点检方案编码'],
  },
  '203016': {
    strFunc: '203016', name: '设备点检记录', table: 'T_ME_CheckRecord', billNoPrefix: 'JL',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true },
      { metaKey: '来源任务单号', dbCol: 'FSourceBillNo', title: '来源任务单号', type: 'text' },
      { metaKey: '点检方案编码', dbCol: 'FScheNumber', title: '点检方案编码', type: 'text', refOf: '203011' },
      { metaKey: '点检开始时间', dbCol: 'FChkStartTime', title: '点检开始时间', type: 'date' },
      { metaKey: '点检结束时间', dbCol: 'FChkEndTime', title: '点检结束时间', type: 'date' },
      { metaKey: '执行时长', dbCol: 'FDuration', title: '执行时长(小时)', type: 'decimal' },
      { metaKey: '处理人', dbCol: 'FOperatEmp', title: '处理人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '接收人', dbCol: 'FReceiverEmp', title: '接收人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '班制', dbCol: 'FShift', title: '班制', type: 'text' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '点检记录项目', table: 'T_ME_CheckRecordEntry', fields: [
        { metaKey: '点检项目类型', dbCol: 'FChkItemType', title: '点检项目类型', type: 'item', itemRef: 'DevChkItemType' },
        { metaKey: '点检项目编码', dbCol: 'FChkItemNumber', title: '点检项目编码', type: 'text', required: true, refOf: '203010', attach: { 点检项目: 'FChkItem', 点检要求: 'FChkAsk', 点检项目类型: 'FChkItemType' } },
        { metaKey: '点检项目', dbCol: 'FChkItem', title: '点检项目', type: 'text' },
        { metaKey: '点检要求', dbCol: 'FChkAsk', title: '点检要求', type: 'text' },
        { metaKey: '点检数值', dbCol: 'FChkValue', title: '点检数值', type: 'text' },
        { metaKey: '点检结果', dbCol: 'FChkResult', title: '点检结果', type: 'enum', enum: ['合格', '不合格'] },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
      { tab: 'B2', name: '物资消耗', table: 'T_ME_CheckRecordEntry_A', fields: [
        { metaKey: '物资编码', dbCol: 'FMtrlNumber', title: '物资编码', type: 'text', required: true, refOf: '203004', attach: { 物资名称: 'FName', 单位: 'FUnit' } },
        { metaKey: '物资名称', dbCol: 'FMtrlName', title: '物资名称', type: 'text' },
        { metaKey: '物资用量', dbCol: 'FMtrlUseQty', title: '物资用量', type: 'decimal' },
        { metaKey: '单位', dbCol: 'FUnit', title: '单位', type: 'dict', dict: 'unit', itemRef: 'DevUnit' },
      ] },
    ],
    filterKeys: ['单据编号', '设备编码', '来源任务单号'],
  },
  '203020': {
    strFunc: '203020', name: '保养项目', table: 'T_ME_MainItem', codeCol: 'FNumber', codeLabel: '保养项目编码',
    fields: [
      ORG_F, ID_F,
      { metaKey: '保养项目编码', dbCol: 'FNumber', title: '保养项目编码', type: 'text', required: true },
      { metaKey: '保养项目类型', dbCol: 'FMainItemType', title: '保养项目类型', type: 'item', itemRef: 'DevMainItemType' },
      { metaKey: '保养项目', dbCol: 'FMainItem', title: '保养项目', type: 'text', required: true },
      { metaKey: '保养要求', dbCol: 'FMainAsk', title: '保养要求', type: 'text' },
      { metaKey: '说明', dbCol: 'FExplain', title: '说明', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['保养项目编码', '保养项目类型', '保养项目'],
  },
  '203021': {
    strFunc: '203021', name: '保养方案', table: 'T_ME_MainSched', codeCol: 'FNumber', codeLabel: '保养方案编码',
    fields: [
      ORG_F, ID_F,
      { metaKey: '保养方案编码', dbCol: 'FNumber', title: '保养方案编码', type: 'text', required: true },
      { metaKey: '保养方案名称', dbCol: 'FName', title: '保养方案名称', type: 'text', required: true },
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', devRef: true },
      { metaKey: '适用产线', dbCol: 'FMach', title: '适用产线', type: 'dict', dict: 'prod_line', itemRef: 'DevProdLine' },
      { metaKey: '预计周期', dbCol: 'FDueCycle', title: '预计周期(小时)', type: 'decimal' },
      { metaKey: '说明', dbCol: 'FExplain', title: '说明', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '保养项目明细', table: 'T_ME_MainSchedEntry', fields: [
        { metaKey: '保养项目类型', dbCol: 'FMainItemType', title: '保养项目类型', type: 'item', itemRef: 'DevMainItemType' },
        { metaKey: '保养项目编码', dbCol: 'FMainItemNumber', title: '保养项目编码', type: 'text', required: true, refOf: '203020', attach: { 保养项目: 'FMainItem', 保养要求: 'FMainAsk', 保养项目类型: 'FMainItemType' } },
        { metaKey: '保养项目', dbCol: 'FMainItem', title: '保养项目', type: 'text' },
        { metaKey: '保养要求', dbCol: 'FMainAsk', title: '保养要求', type: 'text' },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
    ],
    filterKeys: ['保养方案编码', '保养方案名称', '设备编码'],
  },
  '203024': {
    strFunc: '203024', name: '设备保养任务单', table: 'T_ME_MainTask', billNoPrefix: 'BY',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true, attach: { 设备名称: 'FName' } },
      { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
      { metaKey: '保养方案编码', dbCol: 'FScheNumber', title: '保养方案编码', type: 'text', refOf: '203021', attach: { 保养方案名称: 'FName' } },
      { metaKey: '保养方案名称', dbCol: 'FScheName', title: '保养方案名称', type: 'text' },
      { metaKey: '保养计划开始时间', dbCol: 'FMainPlanStartTime', title: '保养计划开始时间', type: 'date' },
      { metaKey: '保养计划结束时间', dbCol: 'FMainPlanEndTime', title: '保养计划结束时间', type: 'date' },
      { metaKey: '接收人', dbCol: 'FReceiverEmp', title: '接收人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '班制', dbCol: 'FShift', title: '班制', type: 'text' },
      { metaKey: '来源单据号', dbCol: 'FSourceBillNo', title: '来源单据号', type: 'text' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '保养记录项目', table: 'T_ME_MainTaskEntry', fields: [
        { metaKey: '保养项目类型', dbCol: 'FMainItemType', title: '保养项目类型', type: 'item', itemRef: 'DevMainItemType' },
        { metaKey: '保养项目编码', dbCol: 'FMainItemNumber', title: '保养项目编码', type: 'text', required: true, refOf: '203020', attach: { 保养项目: 'FMainItem', 保养要求: 'FMainAsk', 保养项目类型: 'FMainItemType' } },
        { metaKey: '保养项目', dbCol: 'FMainItem', title: '保养项目', type: 'text' },
        { metaKey: '保养要求', dbCol: 'FMainAsk', title: '保养要求', type: 'text' },
        { metaKey: '保养结果', dbCol: 'FMainResult', title: '保养结果', type: 'enum', enum: ['合格', '不合格'] },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
    ],
    filterKeys: ['单据编号', '设备编码', '保养方案编码'],
  },
  '203026': {
    strFunc: '203026', name: '设备保养记录', table: 'T_ME_MainRecord', billNoPrefix: 'BJ',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true },
      { metaKey: '来源任务单号', dbCol: 'FSourceBillNo', title: '来源任务单号', type: 'text' },
      { metaKey: '保养方案编码', dbCol: 'FScheNumber', title: '保养方案编码', type: 'text', refOf: '203021' },
      { metaKey: '保养开始时间', dbCol: 'FMainStartTime', title: '保养开始时间', type: 'date' },
      { metaKey: '保养结束时间', dbCol: 'FMainEndTime', title: '保养结束时间', type: 'date' },
      { metaKey: '执行时长', dbCol: 'FDuration', title: '执行时长(小时)', type: 'decimal' },
      { metaKey: '处理人', dbCol: 'FOperatEmp', title: '处理人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '接收人', dbCol: 'FReceiverEmp', title: '接收人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '班制', dbCol: 'FShift', title: '班制', type: 'text' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '保养记录项目', table: 'T_ME_MainRecordEntry', fields: [
        { metaKey: '保养项目类型', dbCol: 'FMainItemType', title: '保养项目类型', type: 'item', itemRef: 'DevMainItemType' },
        { metaKey: '保养项目编码', dbCol: 'FMainItemNumber', title: '保养项目编码', type: 'text', required: true, refOf: '203020', attach: { 保养项目: 'FMainItem', 保养要求: 'FMainAsk', 保养项目类型: 'FMainItemType' } },
        { metaKey: '保养项目', dbCol: 'FMainItem', title: '保养项目', type: 'text' },
        { metaKey: '保养要求', dbCol: 'FMainAsk', title: '保养要求', type: 'text' },
        { metaKey: '保养结果', dbCol: 'FMainResult', title: '保养结果', type: 'enum', enum: ['正常', '异常'] },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
      { tab: 'B2', name: '物资消耗', table: 'T_ME_MainRecordEntry_A', fields: [
        { metaKey: '物资编码', dbCol: 'FMtrlNumber', title: '物资编码', type: 'text', required: true, refOf: '203004', attach: { 物资名称: 'FName', 单位: 'FUnit' } },
        { metaKey: '物资名称', dbCol: 'FMtrlName', title: '物资名称', type: 'text' },
        { metaKey: '物资用量', dbCol: 'FMtrlUseQty', title: '物资用量', type: 'decimal' },
        { metaKey: '单位', dbCol: 'FUnit', title: '单位', type: 'dict', dict: 'unit', itemRef: 'DevUnit' },
      ] },
    ],
    filterKeys: ['单据编号', '设备编码', '来源任务单号'],
  },
  '203030': {
    strFunc: '203030', name: '设备报修单', table: 'T_ME_Repair', billNoPrefix: 'BX',
    fields: [
      ORG_F, ID_F,
      { metaKey: '报修单号', dbCol: 'FBillNo', title: '报修单号', type: 'text', readonly: true },
      { metaKey: '报修设备', dbCol: 'FDevNumber', title: '报修设备', type: 'text', required: true, devRef: true },
      { metaKey: '故障描述', dbCol: 'FFaultDesc', title: '故障描述', type: 'text', required: true },
      { metaKey: '故障级别', dbCol: 'FFaultLevel', title: '故障级别', type: 'dict', dict: 'fault_level', default: '一般' },
      { metaKey: '来源类型', dbCol: 'FScType', title: '来源类型', type: 'text' },
      { metaKey: '报修人', dbCol: 'FRPTRepairerEmp', title: '报修人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '报修日期', dbCol: 'FRepairDate', title: '报修日期', type: 'date' },
      { metaKey: '处理状态', dbCol: 'FStatus', title: '处理状态', type: 'enum', enum: ['待处理', '维修中', '已修复'], default: '待处理' },
      { metaKey: '维修负责人', dbCol: 'FHandler', title: '维修负责人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '完成日期', dbCol: 'FFinishDate', title: '完成日期', type: 'date' },
      { metaKey: '处理结果', dbCol: 'FResult', title: '处理结果', type: 'text' },
      { metaKey: '维修费用', dbCol: 'cost', title: '维修费用', type: 'decimal' },
      { metaKey: '备注', dbCol: 'remark', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['报修单号', '报修设备', '处理状态', '故障级别'],
  },
  '203031': {
    strFunc: '203031', name: '设备维修任务单', table: 'T_ME_ServerTask', billNoPrefix: 'RX',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true },
      { metaKey: '来源报修单号', dbCol: 'FRepairBillNo', title: '来源报修单号', type: 'text' },
      { metaKey: '报修内容', dbCol: 'FFaultDesc', title: '报修内容', type: 'text' },
      { metaKey: '要求完成日期', dbCol: 'FRequireDate', title: '要求完成日期', type: 'date' },
      { metaKey: '接收人', dbCol: 'FReceiverEmp', title: '接收人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '维修类型', dbCol: 'FServerType', title: '维修类型', type: 'dict', dict: 'server_type' },
      { metaKey: '维修单位', dbCol: 'FServerUnit', title: '维修单位', type: 'text' },
      { metaKey: '联系人', dbCol: 'FContactEmp', title: '联系人', type: 'text' },
      { metaKey: '联系方式', dbCol: 'FContactWay', title: '联系方式', type: 'text' },
      { metaKey: '班制', dbCol: 'FShift', title: '班制', type: 'text' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['单据编号', '设备编码', '来源报修单号'],
  },
  '203033': {
    strFunc: '203033', name: '设备维修记录', table: 'T_ME_Server', billNoPrefix: 'WX',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true },
      { metaKey: '来源任务单号', dbCol: 'FSourceBillNo', title: '来源任务单号', type: 'text' },
      { metaKey: '维修类型', dbCol: 'FServerType', title: '维修类型', type: 'dict', dict: 'server_type' },
      { metaKey: '维修内容', dbCol: 'FRepairContent', title: '维修内容', type: 'text' },
      { metaKey: '故障原因', dbCol: 'FReversoContext', title: '故障原因', type: 'text' },
      { metaKey: '报修人', dbCol: 'FRPTRepairerEmp', title: '报修人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '处理人', dbCol: 'FOperatEmp', title: '处理人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '负责人', dbCol: 'FPrincipal', title: '负责人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '维修日期', dbCol: 'FRepairDate', title: '维修日期', type: 'date' },
      { metaKey: '验收日期', dbCol: 'FCheckDate', title: '验收日期', type: 'date' },
      { metaKey: '维修结果', dbCol: 'FResult', title: '维修结果', type: 'enum', enum: ['合格', '不合格'], default: '合格' },
      { metaKey: '维修费用', dbCol: 'FCost', title: '维修费用', type: 'decimal' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '更换部件明细', table: 'T_ME_ServerEntry', fields: [
        { metaKey: '部件编码', dbCol: 'FPartNumber', title: '部件编码', type: 'text', required: true, refOf: '203003', attach: { 部件名称: 'FName', 规格型号: 'FModel' } },
        { metaKey: '部件名称', dbCol: 'FPartName', title: '部件名称', type: 'text' },
        { metaKey: '规格型号', dbCol: 'FModel', title: '规格型号', type: 'text' },
        { metaKey: '数量', dbCol: 'FQty', title: '数量', type: 'decimal' },
        { metaKey: '单位', dbCol: 'FUnit', title: '单位', type: 'dict', dict: 'unit', itemRef: 'DevUnit' },
        { metaKey: '领用仓库', dbCol: 'FStock', title: '领用仓库', type: 'dict', dict: 'stock', itemRef: 'DevStock' },
        { metaKey: '领用仓位', dbCol: 'FStorageLoc', title: '领用仓位', type: 'dict', dict: 'storage_loc', itemRef: 'DevLocation' },
        { metaKey: '领用人', dbCol: 'FPickEmp', title: '领用人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
    ],
    filterKeys: ['单据编号', '设备编码', '来源任务单号', '维修结果'],
  },
  '203047': {
    strFunc: '203047', name: '设备停机单', table: 'T_ME_PowerOffApply', billNoPrefix: 'TJ',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true, attach: { 设备名称: 'FName', 停机前状态: 'FDevStatus' } },
      { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
      { metaKey: '停机前状态', dbCol: 'FBeforeStatus', title: '停机前状态', type: 'text' },
      { metaKey: '停机原因', dbCol: 'FStopReason', title: '停机原因', type: 'text', required: true },
      { metaKey: '申请人', dbCol: 'FApplyEmp', title: '申请人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '停机时间', dbCol: 'FApplyTime', title: '停机时间', type: 'date' },
      { metaKey: '预计恢复时间', dbCol: 'FPlanResumeTime', title: '预计恢复时间', type: 'date' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['单据编号', '设备编码'],
  },
  '203049': {
    strFunc: '203049', name: '设备允产单', table: 'T_ME_AllowProd', billNoPrefix: 'YC',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true, attach: { 设备名称: 'FName' } },
      { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
      { metaKey: '来源停机单号', dbCol: 'FSourceBillNo', title: '来源停机单号', type: 'text' },
      { metaKey: '允产人', dbCol: 'FAllowEmp', title: '允产人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee', required: true },
      { metaKey: '允产时间', dbCol: 'FAllowTime', title: '允产时间', type: 'date' },
      { metaKey: '验证结果', dbCol: 'FResult', title: '验证结果', type: 'enum', enum: ['合格', '不合格'], default: '合格' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['单据编号', '设备编码', '来源停机单号'],
  },
  '203055': {
    strFunc: '203055', name: '设备迁移单', table: 'T_ME_Move', billNoPrefix: 'QY',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true, attach: { 设备名称: 'FName', 原存放地点: 'FDevPlace', 原车间部门: 'FDept', 原生产中心: 'FProdLine' } },
      { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
      { metaKey: '原存放地点', dbCol: 'FOldPlace', title: '原存放地点', type: 'text' },
      { metaKey: '原车间部门', dbCol: 'FOldDept', title: '原车间部门', type: 'text' },
      { metaKey: '原生产中心', dbCol: 'FOldProdLine', title: '原生产中心', type: 'text' },
      { metaKey: '新存放地点', dbCol: 'FNewPlace', title: '新存放地点', type: 'dict', dict: 'device_location', itemRef: 'DevLocation', required: true },
      { metaKey: '新车间部门', dbCol: 'FNewDept', title: '新车间部门', type: 'dict', dict: 'dept', itemRef: 'DevDept' },
      { metaKey: '新生产中心', dbCol: 'FNewProdLine', title: '新生产中心', type: 'dict', dict: 'prod_line', itemRef: 'DevProdLine' },
      { metaKey: '迁移负责人', dbCol: 'FMoveEmp', title: '迁移负责人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '迁移日期', dbCol: 'FMoveDate', title: '迁移日期', type: 'date' },
      { metaKey: '迁移原因', dbCol: 'FMoveReason', title: '迁移原因', type: 'text' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['单据编号', '设备编码'],
  },
  '203045': {
    strFunc: '203045', name: '设备使用汇报单', table: 'T_ME_UseReport', billNoPrefix: 'HB',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true, attach: { 设备名称: 'FName', 汇报前时长: 'used_hours' } },
      { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
      { metaKey: '汇报人', dbCol: 'FEmp', title: '汇报人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee', required: true },
      { metaKey: '汇报前时长', dbCol: 'FPreRptHours', title: '汇报前时长(小时)', type: 'decimal' },
      { metaKey: '汇报使用时长', dbCol: 'FRptUseHours', title: '汇报使用时长(小时)', type: 'decimal', required: true },
      { metaKey: '班制', dbCol: 'FShift', title: '班制', type: 'text' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['单据编号', '设备编码', '汇报人'],
  },
  '203046': {
    strFunc: '203046', name: '设备盘点记录单', table: 'T_ME_Stocktaking', billNoPrefix: 'PD',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '盘点日期', dbCol: 'FDate', title: '盘点日期', type: 'date' },
      { metaKey: '盘点人员', dbCol: 'FEmp', title: '盘点人员', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    bodies: [
      { tab: 'B1', name: '盘点明细', table: 'T_ME_StocktakingEntry', fields: [
        { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', devRef: true, required: true, attach: { 设备名称: 'FName' } },
        { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
        { metaKey: '帐存数量', dbCol: 'FAccountQty', title: '帐存数量', type: 'decimal' },
        { metaKey: '盘点数量', dbCol: 'FStocktakQty', title: '盘点数量', type: 'decimal' },
        { metaKey: '盈亏差额', dbCol: 'FDiffQty', title: '盈亏差额', type: 'decimal', readonly: true },
        { metaKey: '存放地点', dbCol: 'FPosition', title: '存放地点', type: 'dict', dict: 'device_location', itemRef: 'DevLocation' },
        { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ] },
    ],
    filterKeys: ['单据编号'],
  },
  '203042': {
    strFunc: '203042', name: '设备报废单', table: 'T_ME_Scrap', billNoPrefix: 'BF',
    fields: [
      ORG_F, ID_F, BILLNO_F,
      { metaKey: '设备编码', dbCol: 'FDevNumber', title: '设备编码', type: 'text', required: true, devRef: true, attach: { 设备名称: 'FName' } },
      { metaKey: '设备名称', dbCol: 'FDevName', title: '设备名称', type: 'text' },
      { metaKey: '报废原因', dbCol: 'FScrapReason', title: '报废原因', type: 'text', required: true },
      { metaKey: '说明', dbCol: 'FExplain', title: '说明', type: 'memo' },
      { metaKey: '单据类型', dbCol: 'FBillType', title: '单据类型', type: 'dict', dict: 'scrap_type', default: '正常报废' },
      { metaKey: '申请人', dbCol: 'FApplyEmp', title: '申请人', type: 'dict', dict: 'employee', itemRef: 'DevEmployee' },
      { metaKey: '申请时间', dbCol: 'FApplyTime', title: '申请时间', type: 'date' },
      { metaKey: '备注', dbCol: 'FNote', title: '备注', type: 'memo' },
      ...TIME_FS,
    ],
    filterKeys: ['单据编号', '设备编码'],
  },
}

export const isPageStrFunc = (strFunc) => Object.prototype.hasOwnProperty.call(PAGE_DEFS, String(strFunc))

export function auditableColOf(strFunc) {
  const sf = String(strFunc)
  if (sf === '203001') return 'FStatus'
  return PAGE_DEFS[sf] ? 'FBillState' : ''
}

function dtypeOf(f) {
  switch (f.type) {
    case 'int': return { FDataType: 'Int', FInputType: '手工录入' }
    case 'decimal': return { FDataType: 'Decimal', FInputType: '手工录入' }
    case 'datetime': return { FDataType: 'DateTime', FInputType: '手工录入' }
    case 'date': return { FDataType: 'Date', FInputType: '手工录入' }
    case 'memo': return { FDataType: 'Varchar', FInputType: '手工录入' }
    case 'dict':
    case 'enum':
    case 'item': return { FDataType: 'Varchar', FInputType: '下拉查询选择' }
    default: return { FDataType: 'Varchar', FInputType: '手工录入' }
  }
}

const LIST_FIELDS = (def) => def.fields.filter((f) => !f.hidden)
const FORM_FIELDS = (def) => def.fields.filter((f) => !f.hidden && (!f.readonly || f.showLock))

export function numericMetaKeys(strFunc) {
  const def = PAGE_DEFS[String(strFunc)]
  if (!def) return new Set()
  return new Set(def.fields.filter((f) => /^(int|decimal)$/.test(f.type)).map((f) => f.metaKey))
}

export function buildPageFilterMeta(strFunc, { dictOptions = {}, devNumbers = [], itemOptions = {}, refValues = {}, refRows = {}, devRows = [], curOrgName = '' } = {}) {
  const def = PAGE_DEFS[String(strFunc)]
  if (!def) return { ok: false, strFunc, message: `未知子页 strFunc：${strFunc}` }
  const headAttachTargets = new Set()
  for (const f of def.fields || []) {
    if (f.attach) for (const k of Object.keys(f.attach)) headAttachTargets.add(k)
  }
  const bodyAttachTargets = {}
  for (const b of def.bodies || []) {
    const s = new Set()
    for (const f of b.fields || []) {
      if (f.attach) for (const k of Object.keys(f.attach)) s.add(k)
    }
    bodyAttachTargets[b.tab] = s
  }
  const infoRow = (f, tab = 'H') => {
    const dt = dtypeOf(f)
    if (f.devRef || f.refOf) dt.FInputType = '下拉查询选择'
    const isAttachedTarget = tab === 'H' ? headAttachTargets.has(f.metaKey) : !!(bodyAttachTargets[tab] && bodyAttachTargets[tab].has(f.metaKey))
    const row = {
      FField: f.metaKey,
      FFieldName: f.title || f.metaKey,
      FType: tab === 'H' ? 'H' : 'B',
      FTABNumber: tab,
      FDataType: dt.FDataType,
      FInputType: dt.FInputType,
      FIsMust: f.required ? 1 : 0,
      FDefaultValue: f.showLock ? curOrgName : (f.default || ''),
      FIsAlter: (f.readonly || isAttachedTarget) ? 0 : 1,
      FIsAPAlter: 0,
      FDecPlaces: dt.FDataType === 'Decimal' ? 2 : (dt.FDataType === 'Int' ? 0 : -1),
      FLength: dt.FDataType === 'Varchar' ? 256 : 0,
    }
    let opts = null
    let force = false
    if (f.devRef) { opts = devNumbers; force = true }
    else if (f.itemRef) { opts = itemOptions[f.itemRef] || []; force = (opts || []).length > 0 }
    else if (f.refOf) { opts = refValues[f.refOf] || []; force = (opts || []).length > 0 }
    else if (f.dict && Array.isArray(dictOptions[f.dict])) opts = dictOptions[f.dict]
    else if (Array.isArray(f.enum)) opts = f.enum
    if (opts && (force || opts.length)) row._options = opts.map((v) => ({ value: String(v), label: String(v) }))
    else if (f.itemRef || f.refOf) row.FInputType = '手工录入'
    if (f.attach) {
      const srcTable = f.devRef ? 'T_ME_Equipment' : (PAGE_DEFS[f.refOf] && PAGE_DEFS[f.refOf].table) || ''
      const valueCol = f.devRef ? 'FDevNumber' : (PAGE_DEFS[f.refOf] && PAGE_DEFS[f.refOf].codeCol) || ''
      const rows = f.devRef ? devRows : (refRows[f.refOf] || [])
      if (srcTable && valueCol && Array.isArray(rows)) {
        const attach = {}
        for (const [tgtMeta, srcCol] of Object.entries(f.attach)) {
          attach[tgtMeta] = { FInputType: '已有列属性', FInputInfo: `[${srcTable}].[${srcCol}]`, name: tgtMeta }
        }
        row._attach = attach
        row._dropRows = rows
        row._dropValueName = valueCol
      }
    }
    return row
  }
  const bodyList = def.bodies || []
  const bodyFields = (b) => b.fields.filter((f) => !f.hidden)
  const info = [...FORM_FIELDS(def).map((f) => infoRow(f)), ...bodyList.flatMap((b) => bodyFields(b).map((f) => infoRow(f, b.tab)))]
  const filterRow = (f) => {
    const dt = dtypeOf(f)
    return { 列名: f.title || f.metaKey, 数据类型: dt.FDataType, 类型: 'H', 数据字段: f.metaKey, FTABNumber: 'H' }
  }
  const byMeta = (k) => def.fields.find((f) => f.metaKey === k)
  return {
    ok: true,
    strFunc,
    doc: {
      FName: def.name, FTableName: def.table, FIsBody: bodyList.length > 0, FBodyName: bodyList.map((b) => b.name).join(','),
      FIsBillStatus: true, FIsCloseStatus: false, FIsPrint: false, FIsBRPrint: false,
      FBRFuncNumber: '', FBRFilterStr: '', FBRFilterCol: '', FDefDatediffType: 'M', FDefDatediff: 0,
    },
    columnCount: info.length,
    info,
    tabs: [
      { FTABNumber: 'H', FType: 'H', FTABName: '基本信息', FTableName: def.table, FIsMust: 0, FIsAlter: 1, FIndex: 1, FBodyIsDel: false, FBodyIsSave: true, FBodyIsVisable: true },
      ...bodyList.map((b, i) => ({ FTABNumber: b.tab, FType: 'B', FTABName: b.name, FTableName: b.table, FIsMust: b.required ? 1 : 0, FIsAlter: 1, FIndex: i + 2, FBodyIsDel: false, FBodyIsSave: true, FBodyIsVisable: true })),
    ],
    filters: def.filterKeys.map((k) => byMeta(k)).filter(Boolean).map(filterRow),
    actions: [],
    convertRules: convertRulesFor(strFunc),
    printTemplates: [],
    tpList: [],
    message: '',
  }
}

export function buildPageBillInit(strFunc, ctx) {
  const meta = buildPageFilterMeta(strFunc, ctx)
  const def = PAGE_DEFS[String(strFunc)]
  const bodyheader = {}
  if (meta.ok && def) {
    for (const b of def.bodies || []) {
      bodyheader[b.tab] = b.fields.filter((f) => !f.hidden).map((f) => {
        const row = meta.info.find((it) => it.FType === 'B' && it.FTABNumber === b.tab && it.FField === f.metaKey) || {}
        return {
          name: f.metaKey, ffield: row.FFieldName || f.title || f.metaKey, title: row.FFieldName || f.title || f.metaKey,
          fix: '', type: 'edit', contentTip: 'true',
          edit: row.FIsAlter ?? (f.readonly ? 0 : 1), must: row.FIsMust ?? (f.required ? 1 : 0), hide: false,
          valueType: row.FDataType || dtypeOf(f).FDataType, FInputType: row.FInputType || dtypeOf(f).FInputType,
          FInputInfo: '', FDecPlaces: row.FDecPlaces ?? -1, FLength: row.FLength ?? 0, FIsAPAlter: 0,
          ...(row._options ? { _options: row._options } : {}),
        }
      })
    }
  }
  return {
    Info: meta.info || [], List: meta.doc ? [meta.doc] : [], Tab: meta.tabs || [],
    Action: [], BTF_ConvertRule: [], bodyheader, srcbtn: [], pageset: {}, template: {},
  }
}

export function buildPageDataHead(strFunc) {
  const def = PAGE_DEFS[String(strFunc)]
  if (!def) return []
  return LIST_FIELDS(def).map((f) => {
    const dt = dtypeOf(f)
    return { name: f.metaKey, title: f.title || f.metaKey, fix: '', type: 'normal', contentTip: true, must: f.required === true, edit: false, hide: false, valueType: dt.FDataType }
  })
}

export function pageRowToContract(strFunc, row) {
  const def = PAGE_DEFS[String(strFunc)]
  if (!def || !row) return {}
  const out = {}
  for (const f of def.fields) {
    if (Object.prototype.hasOwnProperty.call(row, f.dbCol)) out[f.metaKey] = row[f.dbCol]
  }
  if (row.FBillState !== undefined) {
    out['FStatus'] = String(row.FBillState)
    out['单据状态'] = String(row.FBillState) === '1' ? '已审核' : '创建'
  }
  if (row.FCreater !== undefined) out['FCreater'] = row.FCreater
  if (row.FApproverID !== undefined) out['FApproverID'] = row.FApproverID
  if (row.FApproverDate !== undefined) out['FApproverDate'] = row.FApproverDate
  return out
}

export function pageContractToRow(strFunc, contract) {
  const def = PAGE_DEFS[String(strFunc)]
  if (!def) return {}
  const out = {}
  for (const [k, v] of Object.entries(contract || {})) {
    const f = def.fields.find((x) => x.metaKey === k)
    if (!f) continue
    if (v === '' && /^(int|decimal)$/.test(f.type)) continue
    out[f.dbCol] = v === undefined ? null : v
  }
  if (Object.prototype.hasOwnProperty.call(contract || {}, 'FCreater')) out.FCreater = contract.FCreater
  return out
}

export function pageColsInsert(strFunc) {
  const def = PAGE_DEFS[String(strFunc)]
  if (!def) return []
  return [...def.fields.filter((f) => f.dbCol && f.dbCol !== 'FInterID' && f.dbCol !== 'FCreateDate' && f.dbCol !== 'FModifyTime' && f.dbCol !== 'FBillNo').map((f) => f.dbCol), 'FCreater']
}

export const BILL_DOWNSTREAM_REFS = {
  '203001': [
    { table: 'T_ME_Part', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_ChkSched', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_MainSched', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_CheckTask', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_CheckRecord', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_MainTask', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_MainRecord', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_Repair', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_ServerTask', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_Server', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_PowerOffApply', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_AllowProd', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_Move', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_UseReport', col: 'FDevNumber', match: 'code' },
    { table: 'T_ME_StocktakingEntry', head: 'T_ME_Stocktaking', col: 'FDevNumber', match: 'code', entry: true },
    { table: 'T_ME_Scrap', col: 'FDevNumber', match: 'code' },
  ],
  '203003': [{ table: 'T_ME_ServerEntry', head: 'T_ME_Server', col: 'FPartNumber', match: 'code', entry: true }],
  '203004': [
    { table: 'T_ME_CheckRecordEntry_A', head: 'T_ME_CheckRecord', col: 'FMtrlNumber', match: 'code', entry: true },
    { table: 'T_ME_MainRecordEntry_A', head: 'T_ME_MainRecord', col: 'FMtrlNumber', match: 'code', entry: true },
  ],
  '203010': [
    { table: 'T_ME_ChkSchedEntry', head: 'T_ME_ChkSched', col: 'FChkItemNumber', match: 'code', entry: true },
    { table: 'T_ME_CheckTaskEntry', head: 'T_ME_CheckTask', col: 'FChkItemNumber', match: 'code', entry: true },
    { table: 'T_ME_CheckRecordEntry', head: 'T_ME_CheckRecord', col: 'FChkItemNumber', match: 'code', entry: true },
  ],
  '203011': [
    { table: 'T_ME_CheckTask', col: 'FScheNumber', match: 'code' },
    { table: 'T_ME_CheckRecord', col: 'FScheNumber', match: 'code' },
  ],
  '203020': [
    { table: 'T_ME_MainSchedEntry', head: 'T_ME_MainSched', col: 'FMainItemNumber', match: 'code', entry: true },
    { table: 'T_ME_MainTaskEntry', head: 'T_ME_MainTask', col: 'FMainItemNumber', match: 'code', entry: true },
    { table: 'T_ME_MainRecordEntry', head: 'T_ME_MainRecord', col: 'FMainItemNumber', match: 'code', entry: true },
  ],
  '203021': [
    { table: 'T_ME_MainTask', col: 'FScheNumber', match: 'code' },
    { table: 'T_ME_MainRecord', col: 'FScheNumber', match: 'code' },
  ],
  '203030': [{ table: 'T_ME_ServerTask', col: 'FRepairBillNo', match: 'billNo' }],
  '203014': [{ table: 'T_ME_CheckRecord', col: 'FSourceBillNo', match: 'billNo' }],
  '203024': [{ table: 'T_ME_MainRecord', col: 'FSourceBillNo', match: 'billNo' }],
  '203031': [{ table: 'T_ME_Server', col: 'FSourceBillNo', match: 'billNo' }],
  '203047': [{ table: 'T_ME_AllowProd', col: 'FSourceBillNo', match: 'billNo' }],
}

export function pageFilterColOf(strFunc, key) {
  const def = PAGE_DEFS[String(strFunc)]
  const map = new Map()
  for (const f of def.fields) { map.set(f.metaKey, f.dbCol); map.set(`H_H_${f.metaKey}`, f.dbCol) }
  const k = String(key)
  const hit = map.get(k) || map.get(k.replace(/^H_H_/, '').replace(/_(From|To)$/, ''))
  if (hit) return hit
  if (k === '制单日期' || k === 'FCreateDate') return 'FCreateDate'
  return ''
}

export function pageBillNo(def, id, now) {
  if (!def.billNoPrefix) return ''
  const d = now instanceof Date ? now : new Date()
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  return `${def.billNoPrefix}${ymd}${String(id).padStart(4, '0')}`
}

export function getPageBodyDef(strFunc, tab) {
  const def = PAGE_DEFS[String(strFunc)]
  return ((def && def.bodies) || []).find((b) => b.tab === String(tab)) || null
}

export function pageBodyRowToContract(strFunc, tab, row) {
  const b = getPageBodyDef(strFunc, tab)
  if (!b) return {}
  const out = {}
  for (const f of b.fields) {
    if (f.dbCol === 'FInterID' || f.dbCol === 'FEntryID') continue
    if (Object.prototype.hasOwnProperty.call(row, f.dbCol)) out[f.metaKey] = row[f.dbCol]
  }
  if (String(strFunc) === '203046' && String(tab) === 'B1') {
    const acc = Number(out['帐存数量']) || 0
    const act = Number(out['盘点数量']) || 0
    out['盈亏差额'] = Number((act - acc).toFixed(4))
  }
  return out
}

export function pageBodyContractToRow(strFunc, tab, contract) {
  const b = getPageBodyDef(strFunc, tab)
  if (!b) throw new Error(`未知表体页签：${strFunc}/${tab}`)
  const out = {}
  for (const [k, v] of Object.entries(contract || {})) {
    const f = b.fields.find((x) => x.metaKey === k)
    if (!f || f.dbCol === 'FInterID' || f.dbCol === 'FEntryID') continue
    if (v === '' && /^(int|decimal)$/.test(f.type)) continue
    out[f.dbCol] = v === undefined ? null : v
  }
  if (String(strFunc) === '203046' && String(tab) === 'B1') {
    const acc = Number(out.FAccountQty) || 0
    const act = Number(out.FStocktakQty) || 0
    out.FDiffQty = Number((act - acc).toFixed(4))
  }
  return out
}

export function pageBodyRequired(strFunc, tab) {
  const b = getPageBodyDef(strFunc, tab)
  if (!b) return []
  return b.fields.filter((f) => f.required).map((f) => ({ metaKey: f.metaKey, title: f.title || f.metaKey, numeric: /^(int|decimal)$/.test(f.type) }))
}

export const BILL_TABLE_NAMES = (() => {
  const m = { T_ME_Equipment: '设备档案', T_ME_Item: '基础资料' }
  for (const def of Object.values(PAGE_DEFS)) {
    m[def.table] = def.name
    for (const b of def.bodies || []) m[b.table] = def.name
  }
  return m
})()

export const ITEM_BIZ_REFS = (() => {
  const m = {}
  const add = (itemRef, ref) => { if (!m[itemRef]) m[itemRef] = []; m[itemRef].push(ref) }
  const devCols = [
    ['DevType', 'FType'], ['DevLocation', 'FDevPlace'], ['DevGroup', 'FDevGroup'],
    ['DevDept', 'FDept'], ['DevProdLine', 'FProdLine'], ['DevStock', 'FStock'],
    ['DevSupplier', 'FSupplier'], ['DevCustomer', 'FCust'], ['DevPosition', 'FMainRole'],
  ]
  for (const [t, c] of devCols) add(t, { table: 'T_ME_Equipment', col: c })
  for (const def of Object.values(PAGE_DEFS)) {
    for (const f of def.fields || []) {
      if (f.itemRef && f.itemRef !== 'DevOrg') add(f.itemRef, { table: def.table, col: f.dbCol })
    }
    for (const b of def.bodies || []) {
      for (const f of b.fields || []) {
        if (f.itemRef && f.itemRef !== 'DevOrg') add(f.itemRef, { table: b.table, head: def.table, col: f.dbCol })
      }
    }
  }
  return m
})()

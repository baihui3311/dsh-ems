-- 001_init.sql —— AI设备管理·个人版完整 SQLite 建表脚本（零外部依赖，与模具个人版独立隔离）

CREATE TABLE IF NOT EXISTS T_ME_Equipment (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FDevNumber TEXT NOT NULL,
  FName TEXT NOT NULL DEFAULT '',
  FBriefName TEXT DEFAULT '',
  FModel TEXT DEFAULT '',
  FType TEXT DEFAULT '',
  FSmallType TEXT DEFAULT '',
  FDevStatus TEXT DEFAULT '正常',
  FDevPlace TEXT DEFAULT '',
  FDevGroup TEXT DEFAULT '',
  FDept TEXT DEFAULT '',
  FProdLine TEXT DEFAULT '',
  FStock TEXT DEFAULT '',
  FStorageLoc TEXT DEFAULT '',
  FMainSche TEXT DEFAULT '',
  FCheckSche TEXT DEFAULT '',
  FMainRole TEXT DEFAULT '',
  FCheckRole TEXT DEFAULT '',
  FSupplier TEXT DEFAULT '',
  FCust TEXT DEFAULT '',
  FReceiverDate TEXT DEFAULT '',
  FEnableDate TEXT DEFAULT '',
  FScrapDate TEXT DEFAULT '',
  FDevChargeDate TEXT DEFAULT '',
  FDevCost REAL NOT NULL DEFAULT 0,
  FCycle REAL NOT NULL DEFAULT 0,
  FDESCY REAL NOT NULL DEFAULT 0,
  FLevelCY REAL NOT NULL DEFAULT 0,
  FDesignLife REAL NOT NULL DEFAULT 0,
  used_hours REAL NOT NULL DEFAULT 0,
  FLifeWarn REAL NOT NULL DEFAULT 0,
  maint_interval_hours REAL NOT NULL DEFAULT 0,
  last_maint_hours REAL NOT NULL DEFAULT 0,
  remark TEXT DEFAULT '',
  cover_image_id INTEGER DEFAULT NULL,
  FStatus INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_equipment_no_active ON T_ME_Equipment(FDevNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_Item (
  FID INTEGER PRIMARY KEY AUTOINCREMENT,
  FItemType TEXT NOT NULL,
  FNumber TEXT NOT NULL,
  FName TEXT NOT NULL,
  FStatus INTEGER NOT NULL DEFAULT 0,
  FIsRoot INTEGER NOT NULL DEFAULT 0,
  FParentNumber TEXT DEFAULT '0',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_dev_item_cls_no ON T_ME_Item(FItemType, FNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_Part (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FPartNumber TEXT NOT NULL,
  FName TEXT NOT NULL DEFAULT '',
  FModel TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FPartType TEXT DEFAULT '',
  FPartClass TEXT DEFAULT '',
  qty REAL NOT NULL DEFAULT 0,
  replace_cycle_hours REAL NOT NULL DEFAULT 0,
  FDevStatus TEXT DEFAULT '正常',
  remark TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_dev_part_no ON T_ME_Part(FPartNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_Spare (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FSpareNumber TEXT NOT NULL,
  FName TEXT NOT NULL DEFAULT '',
  FModel TEXT DEFAULT '',
  FProperty TEXT DEFAULT '',
  FHelpCode TEXT DEFAULT '',
  FUnit TEXT DEFAULT '',
  qty REAL NOT NULL DEFAULT 0,
  FPrice REAL NOT NULL DEFAULT 0,
  FCurrency TEXT DEFAULT '人民币',
  FStock TEXT DEFAULT '',
  FStorageLoc TEXT DEFAULT '',
  FSupplier TEXT DEFAULT '',
  remark TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_dev_spare_no ON T_ME_Spare(FSpareNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_ChkItem (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FNumber TEXT NOT NULL,
  FChkItemType TEXT DEFAULT '',
  FChkItem TEXT NOT NULL DEFAULT '',
  FChkAsk TEXT DEFAULT '',
  FExplain TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_dev_chkitem_no ON T_ME_ChkItem(FNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_ChkSched (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FNumber TEXT NOT NULL,
  FName TEXT NOT NULL DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FMach TEXT DEFAULT '',
  FExplain TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_dev_chksched_no ON T_ME_ChkSched(FNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_ChkSchedEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FChkItemType TEXT DEFAULT '',
  FChkItemNumber TEXT DEFAULT '',
  FChkItem TEXT DEFAULT '',
  FChkAsk TEXT DEFAULT '',
  FChkStandard TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_chksched_entry ON T_ME_ChkSchedEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_CheckTask (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FScheNumber TEXT DEFAULT '',
  FScheName TEXT DEFAULT '',
  FChkPlanStartTime TEXT DEFAULT '',
  FChkPlanEndTime TEXT DEFAULT '',
  FReceiverEmp TEXT DEFAULT '',
  FShift TEXT DEFAULT '',
  FSourceBillNo TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_CheckTaskEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FChkItemType TEXT DEFAULT '',
  FChkItemNumber TEXT DEFAULT '',
  FChkItem TEXT DEFAULT '',
  FChkAsk TEXT DEFAULT '',
  FChkValue TEXT DEFAULT '',
  FChkResult TEXT DEFAULT '',
  FChkStandard TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_chktask_entry ON T_ME_CheckTaskEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_CheckRecord (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FSourceBillNo TEXT DEFAULT '',
  FScheNumber TEXT DEFAULT '',
  FChkStartTime TEXT DEFAULT '',
  FChkEndTime TEXT DEFAULT '',
  FDuration REAL NOT NULL DEFAULT 0,
  FOperatEmp TEXT DEFAULT '',
  FReceiverEmp TEXT DEFAULT '',
  FShift TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_CheckRecordEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FChkItemType TEXT DEFAULT '',
  FChkItemNumber TEXT DEFAULT '',
  FChkItem TEXT DEFAULT '',
  FChkAsk TEXT DEFAULT '',
  FChkValue TEXT DEFAULT '',
  FChkResult TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_chkrec_entry ON T_ME_CheckRecordEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_CheckRecordEntry_A (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FMtrlNumber TEXT DEFAULT '',
  FMtrlName TEXT DEFAULT '',
  FMtrlUseQty REAL NOT NULL DEFAULT 0,
  FUnit TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_chkrec_mtrl ON T_ME_CheckRecordEntry_A(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_MainItem (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FNumber TEXT NOT NULL,
  FMainItemType TEXT DEFAULT '',
  FMainItem TEXT NOT NULL DEFAULT '',
  FMainAsk TEXT DEFAULT '',
  FExplain TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_dev_mainitem_no ON T_ME_MainItem(FNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_MainSched (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FNumber TEXT NOT NULL,
  FName TEXT NOT NULL DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FMach TEXT DEFAULT '',
  FDueCycle REAL NOT NULL DEFAULT 0,
  FExplain TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_dev_mainsched_no ON T_ME_MainSched(FNumber) WHERE deleted_at IS NULL;

CREATE TABLE IF NOT EXISTS T_ME_MainSchedEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FMainItemType TEXT DEFAULT '',
  FMainItemNumber TEXT DEFAULT '',
  FMainItem TEXT DEFAULT '',
  FMainAsk TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_mainsched_entry ON T_ME_MainSchedEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_MainTask (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FScheNumber TEXT DEFAULT '',
  FScheName TEXT DEFAULT '',
  FMainPlanStartTime TEXT DEFAULT '',
  FMainPlanEndTime TEXT DEFAULT '',
  FReceiverEmp TEXT DEFAULT '',
  FShift TEXT DEFAULT '',
  FSourceBillNo TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_MainTaskEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FMainItemType TEXT DEFAULT '',
  FMainItemNumber TEXT DEFAULT '',
  FMainItem TEXT DEFAULT '',
  FMainAsk TEXT DEFAULT '',
  FMainResult TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_maintask_entry ON T_ME_MainTaskEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_MainRecord (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FSourceBillNo TEXT DEFAULT '',
  FScheNumber TEXT DEFAULT '',
  FMainStartTime TEXT DEFAULT '',
  FMainEndTime TEXT DEFAULT '',
  FDuration REAL NOT NULL DEFAULT 0,
  FOperatEmp TEXT DEFAULT '',
  FReceiverEmp TEXT DEFAULT '',
  FShift TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_MainRecordEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FMainItemType TEXT DEFAULT '',
  FMainItemNumber TEXT DEFAULT '',
  FMainItem TEXT DEFAULT '',
  FMainAsk TEXT DEFAULT '',
  FMainResult TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_mainrec_entry ON T_ME_MainRecordEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_MainRecordEntry_A (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FMtrlNumber TEXT DEFAULT '',
  FMtrlName TEXT DEFAULT '',
  FMtrlUseQty REAL NOT NULL DEFAULT 0,
  FUnit TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_mainrec_mtrl ON T_ME_MainRecordEntry_A(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_Repair (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FFaultDesc TEXT NOT NULL DEFAULT '',
  FFaultLevel TEXT DEFAULT '一般',
  FScType TEXT DEFAULT '',
  FRPTRepairerEmp TEXT DEFAULT '',
  FRepairDate TEXT DEFAULT '',
  FStatus TEXT DEFAULT '待处理',
  FHandler TEXT DEFAULT '',
  FFinishDate TEXT DEFAULT '',
  FResult TEXT DEFAULT '',
  cost REAL NOT NULL DEFAULT 0,
  remark TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_ServerTask (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FRepairBillNo TEXT DEFAULT '',
  FFaultDesc TEXT DEFAULT '',
  FRequireDate TEXT DEFAULT '',
  FReceiverEmp TEXT DEFAULT '',
  FServerType TEXT DEFAULT '',
  FServerUnit TEXT DEFAULT '',
  FContactEmp TEXT DEFAULT '',
  FContactWay TEXT DEFAULT '',
  FShift TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_Server (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FSourceBillNo TEXT DEFAULT '',
  FServerType TEXT DEFAULT '',
  FRepairContent TEXT DEFAULT '',
  FReversoContext TEXT DEFAULT '',
  FRPTRepairerEmp TEXT DEFAULT '',
  FOperatEmp TEXT DEFAULT '',
  FPrincipal TEXT DEFAULT '',
  FRepairDate TEXT DEFAULT '',
  FCheckDate TEXT DEFAULT '',
  FResult TEXT DEFAULT '',
  FCost REAL NOT NULL DEFAULT 0,
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_ServerEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FPartNumber TEXT DEFAULT '',
  FPartName TEXT DEFAULT '',
  FModel TEXT DEFAULT '',
  FQty REAL NOT NULL DEFAULT 0,
  FUnit TEXT DEFAULT '',
  FStock TEXT DEFAULT '',
  FStorageLoc TEXT DEFAULT '',
  FPickEmp TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_server_entry ON T_ME_ServerEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_PowerOffApply (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FBeforeStatus TEXT DEFAULT '',
  FStopReason TEXT DEFAULT '',
  FApplyEmp TEXT DEFAULT '',
  FApplyTime TEXT DEFAULT '',
  FPlanResumeTime TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_AllowProd (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FSourceBillNo TEXT DEFAULT '',
  FAllowEmp TEXT DEFAULT '',
  FAllowTime TEXT DEFAULT '',
  FResult TEXT DEFAULT '合格',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_Move (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FOldPlace TEXT DEFAULT '',
  FOldDept TEXT DEFAULT '',
  FOldProdLine TEXT DEFAULT '',
  FNewPlace TEXT DEFAULT '',
  FNewDept TEXT DEFAULT '',
  FNewProdLine TEXT DEFAULT '',
  FMoveEmp TEXT DEFAULT '',
  FMoveDate TEXT DEFAULT '',
  FMoveReason TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_UseReport (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FEmp TEXT DEFAULT '',
  FPreRptHours REAL NOT NULL DEFAULT 0,
  FRptUseHours REAL NOT NULL DEFAULT 0,
  FShift TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_Stocktaking (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDate TEXT DEFAULT '',
  FEmp TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS T_ME_StocktakingEntry (
  FEntryID INTEGER PRIMARY KEY AUTOINCREMENT,
  FInterID INTEGER NOT NULL,
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FAccountQty REAL NOT NULL DEFAULT 0,
  FStocktakQty REAL NOT NULL DEFAULT 0,
  FDiffQty REAL NOT NULL DEFAULT 0,
  FPosition TEXT DEFAULT '',
  FNote TEXT DEFAULT ''
);
CREATE INDEX IF NOT EXISTS idx_dev_stocktaking_entry ON T_ME_StocktakingEntry(FInterID);

CREATE TABLE IF NOT EXISTS T_ME_Scrap (
  FInterID INTEGER PRIMARY KEY AUTOINCREMENT,
  FBillNo TEXT DEFAULT '',
  FDevNumber TEXT DEFAULT '',
  FDevName TEXT DEFAULT '',
  FScrapReason TEXT DEFAULT '',
  FExplain TEXT DEFAULT '',
  FBillType TEXT DEFAULT '正常报废',
  FApplyEmp TEXT DEFAULT '',
  FApplyTime TEXT DEFAULT '',
  FNote TEXT DEFAULT '',
  FBillState INTEGER NOT NULL DEFAULT 0,
  FCreater TEXT DEFAULT '',
  FApproverID TEXT DEFAULT '',
  FApproverDate TEXT DEFAULT '',
  FORGID TEXT DEFAULT '',
  FCreateDate TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  FModifyTime TEXT NOT NULL DEFAULT (datetime('now','localtime')),
  deleted_at TEXT DEFAULT NULL
);

CREATE TABLE IF NOT EXISTS usage_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INTEGER NOT NULL,
  log_date TEXT NOT NULL,
  delta_hours REAL NOT NULL DEFAULT 0,
  shift TEXT DEFAULT '',
  remark TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_dev_usage_log ON usage_log(device_id);

CREATE TABLE IF NOT EXISTS maintenance_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INTEGER NOT NULL,
  log_type TEXT NOT NULL,
  log_date TEXT NOT NULL,
  items_json TEXT DEFAULT '[]',
  result TEXT DEFAULT '',
  cost REAL NOT NULL DEFAULT 0,
  hours_at_log REAL NOT NULL DEFAULT 0,
  operator TEXT DEFAULT '',
  remark TEXT DEFAULT '',
  image_ids_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);
CREATE INDEX IF NOT EXISTS idx_dev_maint_log ON maintenance_log(device_id);

CREATE TABLE IF NOT EXISTS equipment_image (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  device_id INTEGER NOT NULL,
  file_path TEXT NOT NULL,
  thumb_path TEXT DEFAULT '',
  mime TEXT DEFAULT 'image/jpeg',
  size_bytes INTEGER NOT NULL DEFAULT 0,
  is_cover INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

CREATE TABLE IF NOT EXISTS dict_option (
  category TEXT NOT NULL,
  value TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (category, value)
);

CREATE TABLE IF NOT EXISTS app_setting (
  key TEXT PRIMARY KEY,
  value TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS promo_event (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slot_id TEXT NOT NULL,
  creative_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  page_key TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now','localtime'))
);

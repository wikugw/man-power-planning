/**
 * Master reference data: every Department + Jabatan (position) combination
 * tracked by the workforce plan. Order is significant — it defines the row
 * order shown in the Input tab and exported spreadsheets.
 */

export type DeptGroup = [dept: string, jabatans: string[]];

export const DEPT_GROUPS: DeptGroup[] = 
[
["DIRECTORS", ["President Director","Direktur","Operational Director","Kepala Divisi"]],
["OPERATION", ["Ka Dep Operation Area 2 (Sumatera)","Operation Manager","Kepala Seksi Teknikal Support DB","Kepala Seksi Teknikal Road","Kepala Seksi Teknikal Dewatering","Kepala Seksi Teknikal Analis","Kepala Seksi Teknikal Analis 2","Sekretariat BOM","Staff Operation","Talenta Kepala Proyek","Talenta Wakil Kepala Proyek","Kepala Proyek","Wakil Kepala Proyek"]],
["BUSDEV", ["Kepala Departemen Busdev","Kepala Bagian Busdev","Kepala Seksi Busdev","Kepala Seksi Technical Project","Talenta Kepala Bagian Busdev","Kepala Seksi Intelligent & Buss. Strategy","Staff Busdev"]],
["ENGINEERING", ["Kepala Departemen Engineering","Kepala Bagian Engineering","Kepala Seksi Long Term Engineering","Kepala Seksi Short Term Engineering","Kepala Seksi MIG & Dewatering Engineering","Kepala Seksi Dispatch Monitoring & Control","Surveyor","Drill Blast Engineering","Geotechnical Engineering","Mine Infra Engineer","Mine Plan Engineer","Pit Control","Production Control","Dewatering Engineer","Expert Geologi","Asisten Surveyor","Helper Survey Engineering","Helper Survey Drill Blast Engineering","Talenta Kepala Departemen Engineering","Talenta Kepala Bagian Engineering","Talenta Kepala Seksi Long Term Engineering","Talenta Kepala Seksi Short Term Engineering","Talenta Kepala Seksi MIG & Dewatering Engineering","Talenta Surveyor","Talenta Drill Blast Engineering","Talenta Geotechnical Engineering","Talenta Mine Infra Engineer","Talenta Mine Plan Engineer","Talenta Pit Control","Talenta Production Control","Talenta Dewatering Engineer","Talenta Asisten Surveyor"]],
["ACCOUNTING & TAX", ["Kepala Departemen Accounting & Tax","Kepala Bagian Accounting & Tax","Kepala Seksi Accounting & Tax","Kepala Seksi Tax","Staff Accounting","Staff Tax","Talenta Kepala Bagian Accounting & Tax","Talenta Kepala Seksi Accounting & Tax","Talenta Staff Tax","Talenta Staff Accounting"]],
["FINANCE", ["Kepala Departemen Finance","Kepala Bagian Finance","Kepala Seksi Finance","Kepala Seksi Account Payable","Staff Finance","Staff Treasury","Staff Account Payable","Admin Finance","Admin Account Payable","Talenta Kepala Departemen Finance","Talenta Kepala Bagian Finance","Talenta Kepala Seksi Finance Site","Talenta Kepala Seksi Account Payable","Talenta Staff Finance","Talenta Staff Account Payable"]],
["ICGS", ["Kepala Departemen ICGS","Kepala Bagian ICGS","Kepala Bagian IC","Kepala Bagian GS","Kepala Seksi ICGS","Kepala Seksi IC","Kepala Seksi C&B","Kepala Seksi GS","Staff ICGS","Staff IC","Staff GS","GS Eksternal","Driver Sarana","Helper Umum","Admin IC Development","Security","GS Instrumen","Talenta Kepala Departemen ICGS","Talenta Kepala Bagian ICGS","Talenta Kepala Bagian IC","Talenta Kepala Bagian GS","Talenta Kepala Seksi ICGS","Talenta Kepala Seksi IC","Talenta Kepala Seksi GS","Talenta Staff ICGS","Talenta Staff IC","Talenta Staff GS","Talenta GS Eksternal"]],
["CIVIL", ["Kepala Bagian Civil","Kepala Seksi Quality Assurance & Quality Surveyor","Kepala Seksi Building Engineering","Kepala Seksi Implementation Project","Staff Scheduler & Cost Controller","Staff Planning Production Inventory Control","Staff Structure & Architecture Engineer","Pengawas Architecture Engineer","Pengawas Mechanical Electrical and Plumbing Engineer","Civil Field Engineer","Staff Drafter","Helper Civil","Kepala Tukang Civil","Operator Loader","Operator Mixer","Talenta Kepala Seksi Building Engineering","Talenta Kepala Seksi Implementation Project","Talenta Staff Scheduler & Cost Controller","Talenta Staff Planning Production Inventory Control","Talenta Staff Structure & Architecture Engineer","Talenta Pengawas Architecture Engineer","Talenta Pengawas Mechanical Electrical and Plumbing Engineer","Talenta Civil Field Engineer"]],
["DATA CENTER", ["Kepala Departement Data Center","Kepala Bagian Data Center","Kepala Seksi Cost Control","Kepala Seksi Data Administrasi","Staff Cost Control","Pengawas Data Administrasi","Staff Data Administrasi","Admin Produksi","Room Produksi","Room Plant","Admin Plant","Admin Tyre","Admin Trainer","Admin Logistik","Admin SHE","Admin IC","Admin GS","Admin ICGS","Admin Engineering","Talenta Kepala Departement Data Center","Talenta Kepala Bagian Data Center","Talenta Kepala Seksi Cost Control","Talenta Kepala Seksi Data Administrasi","Talenta Staff Cost Control","Talenta Pengawas Data Administrasi","Talenta Staff Data Administrasi"]],
["IT", ["Kepala Departemen IT","Kepala Bagian IT","Kepala Seksi IT Operation","Kepala Seksi IT Development","Pengawas IT Operasional","Staff IT Support","Staff IT Asset and Infrastructure","Staff IT Security & Network","Staff IT Operation","Staff IT Database & Administrator","Staff IT Implementor","Staff IT Development","Teknisi IOT","Talenta Kepala Departemen IT","Talenta Kepala Bagian IT","Talenta Kepala Seksi IT Operation","Talenta Kepala Seksi IT Development","Talenta Pengawas IT Operasional","Talenta Staff IT Support","Talenta Staff IT Asset and Infrastructure","Talenta Staff IT Security & Network","Talenta Staff IT Asset","Talenta Staff IT Database & Administrator","Talenta Staff IT Implementor","Talenta Staff IT Development"]],
["LOGISTIK", ["Kepala Departemen Logistik","Kepala Bagian Logistik","Kepala Seksi Development","Kepala Seksi Logistik","Kepala Seksi FOGC","Kepala Seksi Inventory","Kepala Seksi Warehouse","Staff Logistik","Staff FOGC","Staff Warehouse","Staff Inventory","Staff Catalogue","Driver Fuel Truck","Fuelman","Oilman","Storeman","Teknisi Hose","Talenta Kepala Seksi Logistik","Talenta Kepala Seksi FOGC","Talenta Kepala Seksi Inventory","Talenta Kepala Seksi Warehouse","Talenta Kepala Bagian Logistik","Talenta Staff FOGC","Talenta Staff Warehouse","Talenta Staff Inventory"]],
["PRODUKSI", ["Kepala Departemen Produksi","Kepala Bagian Produksi","Kepala Seksi Drill & Blasting","Kepala Seksi Produksi","Kepala Seksi Pit Service","Kepala Seksi Trainer Produksi","Trainer Produksi","Pengawas Produksi","Pengawas Road Maintenance","Pengawas Disposal","Pengawas Dewatering","Pengawas Drill","Pengawas Blasting","Pengawas Manpower","Drill & Blasting Technical","Staff Operation Control","Blaster","Operator Excavator","Operator Dozer","Operator Drilling","Operator CMT","Operator HD","Operator RTH","Driver Dump Truck","Operator Grader","Operator Water Truck","Operator Compactor","Driver Lowboy","Checker","Dumpman","Pumpman","Helper Drill & Blasting","Driver Sarana","Trafficman","Pengawas Landclearing","Staff Manpower Integrated System","Talenta Kepala Departemen Produksi","Talenta Kepala Bagian Produksi","Talenta Kepala Seksi Drill & Blasting","Talenta Kepala Seksi Produksi","Talenta Kepala Seksi Pit Service","Talenta Kepala Seksi Trainer Produksi","Talenta Trainer Produksi","Talenta Pengawas Produksi","Talenta Pengawas Road Maintenance","Talenta Pengawas Disposal","Talenta Pengawas Dewatering","Talenta Pengawas Drill","Talenta Pengawas Blasting","Talenta Pengawas Manpower","Talenta Drill & Blasting Technical","Talenta Staff Operation Control","Technical Expert"]],
["PLANT", ["Kepala Departemen Plant","Kepala Bagian Plant","Kepala Bagian Planner","Technical Expert Plant","Kepala Seksi Plant","Kepala Seksi Trainer Plant","Kepala Seksi System Development","Staff Plant Equipment Mgt & Adm","Kepala Seksi Planner","Trainer Plant","People Development Plant","Specialist Comex","Pengawas Support","Pengawas Track A2B","Pengawas Wheel A2B","Pengawas Wheel DT","Pengawas Hybrid","Pengawas Tyre","Pengawas Welder","Planner","Advisor","Plant Scheduller","Advisor Plant","Staff Hybrid","Plant Engineer","Tyre Analyst & Planning","Mekanik Bubut","Mekanik Comex","Mekanik Support","Mekanik Track A2B","Mekanik Wheel A2B","Mekanik Wheel DT","Mekanik Hybrid","Tyreman","Welder","Helper Mekanik","Operator Crane Truck","Operator Lube Truck","Operator Washing Truck","Rigger","Washingman","Mekanik Vita","Tools Keeper","Talenta Kepala Departemen Plant","Talenta Kepala Bagian Plant","Talenta Kepala Bagian Planner","Talenta Technical Expert Plant","Talenta Kepala Seksi Plant","Talenta Kepala Seksi Trainer Plant","Talenta Staff Plant Equipment Mgt & Adm","Talenta Kepala Seksi Planner","Talenta Trainer Plant","Talenta People Development Plant","Talenta Specialist Comex","Talenta Pengawas Support","Talenta Pengawas Track A2B","Talenta Pengawas Wheel A2B","Talenta Pengawas Wheel DT","Talenta Pengawas Tyre","Talenta Pengawas Welder","Talenta Planner","Talenta Staff Planner","Talenta Advisor Plant","Talenta Staff Hybrid","Talenta Plant Engineer","Talenta Tyre Analyst & Planning"]],
["SHE", ["Kepala Departemen SHE","Kepala Bagian SHE","Kepala Seksi SHE Operation","Kepala Seksi SHE System","Kepala Seksi SHE Enviro","Dokter Site","Staff SHE Operation","Staff SHE Plant, Warehouse & Support","Staff SHE System, Training & Reporting","Staff SHE Enviro","Staff Paramedis","Helper SHE","ERT Leader","ERT Captain","ERT Member","Talenta Kepala Departemen SHE","Talenta Kepala Bagian SHE","Talenta Kepala Seksi SHE Operation","Talenta Kepala Seksi SHE System","Talenta Kepala Seksi SHE Enviro","Talenta Dokter Site","Talenta Staff SHE Operation","Talenta Staff SHE Plant, Warehouse & Support","Talenta Staff SHE System, Training & Reporting","Talenta Staff SHE Enviro","Talenta Staff Paramedis","Talenta ERT Leader","Talenta ERT Captain","Talenta ERT Member"]],
["SM", ["Kepala Departemen SM","Kepala Bagian Purchasing","Kepala Seksi Procurement","Kepala Seksi Purchasing","Staff Purchasing","Staff Expediting","Staff Supplier Resource","Staff Buyer Equipment and Rent Services","Staff Importasi","Staff Buyer Fuel and Explosives","Staff Procurement","Advisor SM","Talenta Kepala Departemen SM","Talenta Kepala Bagian Purchasing","Talenta Kepala Seksi Procurement","Talenta Kepala Seksi Purchasing","Talenta Staff Purchasing","Talenta Staff Expediting","Talenta Staff Supplier Resource","Talenta Staff Buyer Equipment and Rent Services","Talenta Staff Importasi","Talenta Staff Buyer Fuel and Explosives","Delivery"]],
["ORGANIZATION DEVELOPMENT", ["Kepala Departemen Organization Development","Kepala Bagian Organization Development","Kepala Seksi Organization Development","Staff Organization Development","Talenta Kepala Departemen Organization Development","Talenta Kepala Bagian Organization Development","Talenta Kepala Seksi Organization Development","Talenta Staff Organization Development"]],
["INTERNAL AUDIT", ["Kepala Departemen Internal Audit","Kepala Bagian Internal Audit","Kepala Seksi Internal Audit","People System & Quality Assurance Internal Audit","Staff Internal Audit","Talenta Kepala Departemen Internal Audit","Talenta Kepala Bagian Internal Audit","Talenta Kepala Seksi Internal Audit","Talenta People System & Quality Assurance Internal Audit","Talenta Staff Internal Audit"]],
["LEGAL", ["Kepala Departemen Legal","Kepala Bagian Non Litigasi","Kepala Seksi Litigasi","Talenta Kepala Seksi Litigasi","Staff Non Litigasi","Staff Litigasi","Talenta Staff Litigasi","Admin Legal"]],
["SINERGY INSTITUTE", ["Program Development Training Center"]]
];

export interface MasterRow {
  dept: string;
  jabatan: string;
}

export const MASTER_DATA: MasterRow[] = DEPT_GROUPS.flatMap(([dept, jabatans]) =>
  jabatans.map((jabatan) => ({ dept, jabatan }))
);

export const MASTER_ROW_COUNT = MASTER_DATA.length;

function normText(s: string | null | undefined): string {
  return String(s ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function normKey(dept: string, jabatan: string): string {
  return normText(dept) + "||" + normText(jabatan);
}

/** "dept||jabatan" -> row index */
export const MASTER_KEY_MAP: Map<string, number> = new Map();
/** "jabatan" -> row index, or 'AMBIGUOUS' when the jabatan name is not unique across departments */
export const MASTER_JABATAN_MAP: Map<string, number | "AMBIGUOUS"> = new Map();

MASTER_DATA.forEach((item, idx) => {
  MASTER_KEY_MAP.set(normKey(item.dept, item.jabatan), idx);
  const jKey = normText(item.jabatan);
  if (MASTER_JABATAN_MAP.has(jKey)) {
    MASTER_JABATAN_MAP.set(jKey, "AMBIGUOUS");
  } else {
    MASTER_JABATAN_MAP.set(jKey, idx);
  }
});

export { normText };

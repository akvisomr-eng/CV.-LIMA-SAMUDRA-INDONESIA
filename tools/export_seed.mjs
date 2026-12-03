import fs from 'fs';
const code = fs.readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
globalThis.window = {};
eval(code);
const DB = globalThis.window.DB;
const clean = o => JSON.parse(JSON.stringify(o, (k, v) => typeof v === 'function' ? undefined : v));
const out = {
  COMPANY: clean(DB.COMPANY), DIVISIONS: clean(DB.DIVISIONS), EMPLOYEES: clean(DB.EMPLOYEES),
  CUSTOMERS: clean(DB.CUSTOMERS), LEADS: clean(DB.LEADS), ACTIVITIES: clean(DB.ACTIVITIES),
  PROJECTS: clean(DB.PROJECTS), RAB_TEMPLATE_ITEMS: clean(DB.RAB_TEMPLATE_ITEMS),
  WAREHOUSES: clean(DB.WAREHOUSES), MATERIALS: clean(DB.MATERIALS), SUPPLIERS: clean(DB.SUPPLIERS),
  PURCHASE_ORDERS: clean(DB.PURCHASE_ORDERS), GR_LIST: clean(DB.GR_LIST), INVOICES: clean(DB.INVOICES),
  EXPENSES: clean(DB.EXPENSES), BUDGET_COSTS: clean(DB.BUDGET_COSTS), LEAVE_REQUESTS: clean(DB.LEAVE_REQUESTS),
  OVERTIME: clean(DB.OVERTIME), PAYROLL_RUNS: clean(DB.PAYROLL_RUNS), RECRUITMENT: clean(DB.RECRUITMENT),
  TRAINING: clean(DB.TRAINING), SAFETY_OBS: clean(DB.SAFETY_OBS), SAFETY_STATS: clean(DB.SAFETY_STATS),
  ASSETS: clean(DB.ASSETS), FLEET: clean(DB.FLEET), RISKS: clean(DB.RISKS), CASH: clean(DB.CASH)
};
fs.writeFileSync(new URL('./seed.json', import.meta.url), JSON.stringify(out, null, 1));
console.log('seed.json ok');

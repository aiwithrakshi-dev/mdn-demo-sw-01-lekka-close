// Project credit: Designed and developed by https://www.mydesignnexus.in/ | mydesignnexus
import bcrypt from "bcryptjs";
import { randomUUID, createHash } from "node:crypto";
import { query, run } from "./db";
import { gstinChecksum } from "./domain";

const names1: [string,string][] = [
 ["Annapoorna Provision Stores","FMCG wholesale"],["Hoysala Silks and Sarees","Textiles"],["Malnad Spice Traders","Spice wholesaler"],["Kadamba Veg Restaurant","Restaurant"],["Sri Raghavendra Pharma Distributors","Pharma distribution"],["NimbusByte IT Services LLP","IT services"],["Belur Constructions","Building contractor"],["Chamundi Auto Spares","Auto parts"],["Kaveri Agro Foods Pvt Ltd","Food manufacturing"],["Sharada Electricals","Retail"],["Nandi Dairy and Foods","Dairy"],["Hemavathi Hardware Mart","Hardware"],["Siri Home Appliances","Retail"],["Bharani Coffee Works","Food manufacturing"],["Vijaya Medical Agency","Pharma distribution"],["Mysore Road Logistics","Transport"],["Tungabhadra Machine Tools","Manufacturing"],["Sampige Flower Market","Wholesale"],["Bhadra Furniture House","Retail"],["Cauvery Book Depot","Books"],["Karnataka Safety Systems","Services"],["Sandalwood Organics","FMCG"],["Deccan Industrial Fasteners","Manufacturing"],["Mitra Hospitality Group","Hospitality"],["Kudremukh Minerals Supply","Wholesale"],["Swarna Gold Plating Works","Manufacturing"],["Vani Textiles and Readymades","Textiles"],["Pragathi Farm Inputs","Agriculture"],["Hasiru Packaging Solutions","Packaging"],["Shree Ganesh Electrical Contractors","Contracting"],["Malenadu Coffee Exports","Food exports"],["Vishal Paints and Plywood","Building materials"]
];
const names2: [string,string][] = [
 ["Mysuru Fresh Mart","FMCG wholesale"],["Kaveri Silk Emporium","Textiles"],["Namma Oota Kitchens","Restaurant"],["Vega Pharma Link","Pharma distribution"],["BlueOak Digital Solutions","IT services"],["Madhura Builders","Building contractor"],["Royal Auto Components","Auto parts"],["Mysore Millet Foods","Food manufacturing"],["Lakshmi Hardware and Sanitary","Hardware"],["Vishranti Resorts","Hospitality"],["Prerana Electricals","Retail"],["Saraswati Medical Hall","Pharma retail"],["Coorg Valley Coffee","Coffee"],["Hunsur Timber and Boards","Building materials"],["Netravati Pumps and Motors","Manufacturing"],["Sanjeevini Diagnostics","Healthcare"],["Vijayanagar Office Supplies","Retail"],["Sattva Solar Systems","Energy services"]
];
const ids = { sahyadri:"00000000-0000-4000-8000-000000000001", kaveri:"00000000-0000-4000-8000-000000000002" };
const accountSeeds = [
 {email:"admin@lekka.demo",name:"Lekka Platform Admin",role:"admin",org:null,client:null},
 {email:"partner@sahyadri.demo",name:"Vikram Rao",role:"partner",org:ids.sahyadri,client:null},
 {email:"manager@sahyadri.demo",name:"Meera Hegde",role:"manager",org:ids.sahyadri,client:null},
 {email:"associate@sahyadri.demo",name:"Arjun Shetty",role:"associate",org:ids.sahyadri,client:null},
 {email:"partner@kaveriledger.demo",name:"Kavya Narayan",role:"partner",org:ids.kaveri,client:null},
 {email:"owner@annapoorna.demo",name:"Annapoorna Owner",role:"client",org:ids.sahyadri,client:"10000000-0000-4000-8000-000000000001"},
 {email:"owner@hoysalasilks.demo",name:"Hoysala Owner",role:"client",org:ids.sahyadri,client:"10000000-0000-4000-8000-000000000002"},
];
export const demoAccountInfo = accountSeeds.map(({email,name,role})=>({email,name,role}));
function makeGstin(index:number): string { const pan=`ZZ${String.fromCharCode(65+(index%26))}${String.fromCharCode(65+((index+7)%26))}${String.fromCharCode(65+((index+13)%26))}${String(index+1).padStart(4,"0")}${String.fromCharCode(65+(index%26))}`; const prefix=`29${pan}${(index%9)+1}Z`; return prefix+gstinChecksum(prefix); }
function yyyymm(date:Date) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,"0")}`; }
function monthOffset(offset:number):string { const d=new Date(); d.setDate(1); d.setMonth(d.getMonth()+offset); return yyyymm(d); }
function due(period:string, frequency:string) { const [year,month]=period.split("-").map(Number); const dt=new Date(year!,month!-1, frequency==="QRMP"?22:20); return dt.toISOString().slice(0,10); }

async function seedFirm(orgId:string,name:string,city:string,clients:[string,string][],startIndex:number) {
 const existing=await query("SELECT version FROM lc_seed_versions WHERE org_id=?",[orgId]); if(existing.length) return;
 await run("INSERT IGNORE INTO lc_organizations (id,name,slug,city,is_demo) VALUES (?,?,?,?,true)",[orgId,name,orgId,city]);
 const partner=(await query("SELECT id FROM lc_users WHERE email=?",[orgId===ids.sahyadri?"partner@sahyadri.demo":"partner@kaveriledger.demo"]))[0]?.id;
 const manager=(await query("SELECT id FROM lc_users WHERE email=?",["manager@sahyadri.demo"]))[0]?.id;
 const associate=(await query("SELECT id FROM lc_users WHERE email=?",["associate@sahyadri.demo"]))[0]?.id;
 for(const item of accountSeeds.filter(a=>a.org===orgId)) {
   const clientId=item.client??null;
   await run("INSERT IGNORE INTO lc_memberships(id,user_id,org_id,role,client_id) VALUES(?,?,?,?,?)",[randomUUID(),(await query("SELECT id FROM lc_users WHERE email=?",[item.email]))[0]?.id,orgId,item.role,clientId]);
 }
 const isSahyadri=orgId===ids.sahyadri; const staffOwner=isSahyadri?"Meera Hegde":"Kavya Narayan";
 const allClients=await Promise.all(clients.map(async ([clientName,industry],i)=>{
   const email=`accounts${String(startIndex+i+1).padStart(3,"0")}@client.demo`;
   const prior=(await query("SELECT id FROM lc_clients WHERE org_id=? AND email=? LIMIT 1",[orgId,email]))[0];
   const id=prior?.id??(isSahyadri&&i===0?"10000000-0000-4000-8000-000000000001":isSahyadri&&i===1?"10000000-0000-4000-8000-000000000002":randomUUID());
   const actualOwner=(i%4===0&&associate)?"Arjun Shetty":staffOwner;
   const gst=makeGstin(startIndex+i);
   const isMonthly=i%10<7;
   const lang=i%20<11?"en":i%20<18?"kn":"hi";
   return {id,clientName,industry,gst,owner:actualOwner,ownerUser:actualOwner==="Arjun Shetty"?associate:(isSahyadri?manager:partner),frequency:isMonthly?"Monthly":"QRMP",lang,email};
 }));
 for(const c of allClients) await run("INSERT IGNORE INTO lc_clients(id,org_id,legal_name,trade_name,gstin,industry,frequency,owner,owner_user_id,email,phone,language,software,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'active')",[c.id,orgId,c.clientName,c.clientName,c.gst,c.industry,c.frequency,c.owner,c.ownerUser,c.email,`+91 90000 2${String(startIndex+allClients.indexOf(c)).padStart(4,"0")}`,c.lang,["Tally","Zoho Books","Busy","Excel"][allClients.indexOf(c)%4]]);
 const checklist=[{id:"documents",label:"Collect bank, purchase and 2B files",done:false,auto:true},{id:"reconciliation",label:"Review purchase to GSTR-2B reconciliation",done:false,auto:false},{id:"bank",label:"Categorise bank transactions",done:false,auto:false},{id:"exceptions",label:"Resolve or explain exceptions",done:false,auto:false},{id:"worksheet",label:"Prepare draft GSTR-3B worksheet",done:false,auto:false}];
 for(const c of allClients) {
  for(let monthsAgo=6;monthsAgo>=0;monthsAgo--) {
   const period=monthOffset(-monthsAgo); const index=6-monthsAgo; let status="filed";
   if(index===5) { const sequence=["data_received","data_received","data_received","reconciling","reconciling","reconciling","prepared","prepared","reviewed","ready_to_file"]; status=sequence[allClients.indexOf(c)%10]!; }
   if(index===6) status=allClients.indexOf(c)%3===0?"data_received":"not_started";
   const periodId=randomUUID(); const cl=checklist.map(item=>({...item,done:status==="filed"||item.id==="documents"&&(status!=="not_started"),}));
   const preparedBy=["prepared","reviewed","ready_to_file","filed"].includes(status)?(associate??manager):null;
   const reviewedBy=["reviewed","ready_to_file","filed"].includes(status)?manager:null;
   const arn=status==="filed"?`DEMO${String(startIndex+allClients.indexOf(c)+1).padStart(4,"0")}${period.replace("-","")}`:null;
   await run("INSERT IGNORE INTO lc_periods(id,org_id,client_id,yyyymm,status,prepared_by,reviewed_by,arn,checklist_json) VALUES(?,?,?,?,?,?,?,?,?)",[periodId,orgId,c.id,period,status,preparedBy,reviewedBy,arn,JSON.stringify(cl)]);
   if(index===5){const prior=await query("SELECT id FROM lc_rows WHERE period_id=? LIMIT 1",[periodId]);if(!prior.length)await seedMonthWork(orgId,c,periodId,allClients.indexOf(c));}
  }
 }
 if(orgId===ids.sahyadri){
  const demoClient=allClients[17];const demoPeriod=monthOffset(-1);const pr=(await query("SELECT id FROM lc_periods WHERE client_id=? AND yyyymm=?",[demoClient!.id,demoPeriod]))[0];const ex=(await query("SELECT id FROM lc_exceptions WHERE client_id=? AND period_id=? ORDER BY created_at LIMIT 1",[demoClient!.id,pr?.id]))[0];const queryId="20000000-0000-4000-8000-000000000001";const publicToken="lekka-demo-kannada-query-v1-7f2c9a1d";
  if(pr) await run("INSERT IGNORE INTO lc_queries(id,org_id,client_id,period_id,subject,body,channel,language,status,token_hash,expires_at,exception_ids_json) VALUES(?,?,?,?,?,?, 'whatsapp','kn','sent',?,?,?)",[queryId,orgId,demoClient!.id,pr.id,"ದಯವಿಟ್ಟು ಖರೀದಿ ಬಿಲ್ ಹಂಚಿಕೊಳ್ಳಿ","ಮಲ್ನಾಡ್ ಪ್ಯಾಕೇಜಿಂಗ್ ಇನ್‌ವಾಯ್ಸ್ ಕುರಿತು ಖರೀದಿ ಬಿಲ್ ಅಥವಾ ಒಂದು ಚಿಕ್ಕ ವಿವರಣೆಯನ್ನು ದಯವಿಟ್ಟು ಹಂಚಿಕೊಳ್ಳಿ.",createHash("sha256").update(publicToken).digest("hex"),new Date(Date.now()+30*86400_000),JSON.stringify(ex?[ex.id]:[])]);
  await run("INSERT IGNORE INTO lc_outbox(id,org_id,recipient,channel,body,status) VALUES(?,?,?,'whatsapp',?,'simulated')",["30000000-0000-4000-8000-000000000001",orgId,demoClient!.email,`ದಯವಿಟ್ಟು ಖರೀದಿ ಬಿಲ್ ಹಂಚಿಕೊಳ್ಳಿ /q/${publicToken}`]);
 }
 const rules=[ ["SWIGGY","Meals & staff welfare","debit"],["UBER","Travel","debit"],["BESCOM","Utilities","debit"],["GST","GST payments","debit"],["TDS","TDS payable","debit"],["BANK CHARGES","Bank charges","debit"],["SALARY","Salaries","debit"],["RENT","Rent","debit"],["AIRTEL","Telephone","debit"],["FUEL","Vehicle expenses","debit"],["INSURANCE","Insurance","debit"],["NEFT","Bank transfer","any"] ];
 for(const [pattern,ledger,direction] of rules) await run("INSERT IGNORE INTO lc_rules(id,org_id,client_id,pattern,ledger,direction,hits,enabled) VALUES(?,?,NULL,?,?,?,0,true)",[randomUUID(),orgId,pattern,ledger,direction]);
 await run("INSERT INTO lc_settings(org_id,settings_json) VALUES(?,?) ON DUPLICATE KEY UPDATE org_id=org_id",[orgId,JSON.stringify({amountTolerancePaise:100,percentTolerance:0.1,dateWindowDays:45,queryReminderDays:3,gstr1Day:11,gstr3bDay:20,theme:"light",blockedCreditKeywords:["restaurant","car repair","club fee"]})]);
 await run("INSERT INTO lc_activity(id,org_id,actor,action,client_name,type) VALUES(?,?,?,?,?,'system')",[randomUUID(),orgId,"Lekka Close","Demo workspace prepared with version 1 seed",""]);
 await run("INSERT INTO lc_seed_versions(org_id,version) VALUES(?,1)",[orgId]);
}
async function seedMonthWork(orgId:string,c:any,periodId:string,index:number) {
 const now=new Date(); const date=new Date(now.getFullYear(),now.getMonth()-1,Math.min(10+(index%12),27)).toISOString().slice(0,10);
 const desired=index<41?"exact":index<46?"with_differences":index<48?"books_only":index===48?"gstr2b_only":"duplicate";
 const invoice=`INV/${String(now.getFullYear()-1).slice(-2)}-${String(now.getFullYear()).slice(-2)}/${String(index+1).padStart(4,"0")}`;
 const gstin=c.gst;
 const book={id:randomUUID(),supplier:"Malnad Packaging Traders",gstin,supplierName:"Malnad Packaging Traders",invoiceNo:desired==="gstr2b_only"?`2B-${index+1}`:invoice,date,booksPaise:desired==="gstr2b_only"?0:188800,taxPaise:28800,gstr2bPaise:desired==="books_only"?0:desired==="with_differences"?188600:188800,status:desired,decided:false};
 if(desired==="duplicate") book.supplier="Possible duplicate — Malnad Packaging Traders";
 await run("INSERT INTO lc_rows(id,org_id,client_id,period_id,kind,payload) VALUES(?,?,?,?,'recon',?)",[book.id,orgId,c.id,periodId,JSON.stringify(book)]);
 const txs=[{date,narration:"UPI/412345678901/SWIGGY/MALNAD",counterparty:"SWIGGY",debitPaise:124500,creditPaise:0,ledger:"Meals & staff welfare",status:"categorised"},{date,narration:`NEFT/IN/${c.clientName.slice(0,12)}/SUPPLIER`,counterparty:"SUPPLIER",debitPaise:421000,creditPaise:0,ledger:"",status:"unexplained"}];
 for(const tx of txs) await run("INSERT INTO lc_rows(id,org_id,client_id,period_id,kind,payload) VALUES(?,?,?,?,'bank',?)",[randomUUID(),orgId,c.id,periodId,JSON.stringify({id:randomUUID(),...tx})]);
 if(index%3===0 || desired==="books_only" || desired==="gstr2b_only" || desired==="with_differences") {
  const kind=desired==="books_only"?"books_only":desired==="gstr2b_only"?"gstr2b_only":desired==="with_differences"?"amount_difference":"unexplained_bank";
  await run("INSERT INTO lc_exceptions(id,org_id,client_id,period_id,kind,title,amount_paise,status,owner,invoice_no,refs_json) VALUES(?,?,?,?,?,?,?,?,?,?,?)",[randomUUID(),orgId,c.id,periodId,kind,kind==="unexplained_bank"?"Bank payment needs a ledger category":`Invoice ${invoice} needs reconciliation review`,kind==="unexplained_bank"?421000:28800,"open",c.owner,invoice,JSON.stringify([book.id])]);
 }
}

export async function seedDemo() {
 const hash=await bcrypt.hash("Demo@12345",12);
 for(const acc of accountSeeds) await run("INSERT IGNORE INTO lc_users(id,email,password_hash,name,is_platform_admin) VALUES(?,?,?,?,?)",[randomUUID(),acc.email,hash,acc.name,acc.role==="admin"]);
 await run("INSERT IGNORE INTO lc_organizations(id,name,slug,city,is_demo) VALUES(?,?,?,?,true)",[ids.sahyadri,"Sahyadri and Co., Chartered Accountants",ids.sahyadri,"Hassan"]);
 await run("INSERT IGNORE INTO lc_organizations(id,name,slug,city,is_demo) VALUES(?,?,?,?,true)",[ids.kaveri,"Kaveri Ledger Associates",ids.kaveri,"Mysuru"]);
 for(const acc of accountSeeds) {
  const orgId=acc.org??ids.sahyadri; const uid=(await query("SELECT id FROM lc_users WHERE email=?",[acc.email]))[0]!.id;
  if(acc.role!=="admin") await run("INSERT IGNORE INTO lc_memberships(id,user_id,org_id,role,client_id) VALUES(?,?,?,?,?)",[randomUUID(),uid,orgId,acc.role,acc.client]);
 }
 await seedFirm(ids.sahyadri,"Sahyadri and Co., Chartered Accountants","Hassan",names1,1);
 await seedFirm(ids.kaveri,"Kaveri Ledger Associates","Mysuru",names2,101);
}
export async function resetDemoFirm(orgId:string) {
 for(const table of ["lc_outbox","lc_activity","lc_queries","lc_exceptions","lc_documents","lc_rows","lc_periods","lc_rules"]) await run(`DELETE FROM ${table} WHERE org_id=?`,[orgId]);
 await run("DELETE FROM lc_seed_versions WHERE org_id=?",[orgId]);
 const org= (await query("SELECT id,name,city FROM lc_organizations WHERE id=?",[orgId]))[0];
 if(!org) return;
 await seedFirm(org.id,org.name,org.city,orgId===ids.sahyadri?names1:names2,orgId===ids.sahyadri?1:101);
}

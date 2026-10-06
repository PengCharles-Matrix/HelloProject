require('dotenv').config();
const { Sequelize } = require('sequelize');
const db = new Sequelize(process.env.DB_NAME, process.env.DB_USER, process.env.DB_PASSWORD, {host:process.env.DB_HOST,dialect:'mysql',logging:false});
(async()=>{
  const qi=db.getQueryInterface();
  const tables=await qi.showAllTables();
  const keep = new Set(['accounts','Accounts']);
  await db.query('SET FOREIGN_KEY_CHECKS=0');
  for(const t of tables){
    if(keep.has(t)) continue;
    await qi.bulkDelete(t,null,{truncate:true,restartIdentity:true,cascade:true});
  }
  await db.query('SET FOREIGN_KEY_CHECKS=1');
  console.log('RESET NON-ACCOUNT DATA COMPLETE');
  await db.close();
})().catch(async e=>{
  console.error(e.message);
  try{await db.query('SET FOREIGN_KEY_CHECKS=1')}catch{}
  await db.close();
  process.exit(1)
});

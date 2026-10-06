require('dotenv').config({path:__dirname+'/.env'});
const mysql=require('mysql2/promise');
(async()=>{
 const c=await mysql.createConnection({host:process.env.DB_HOST,port:process.env.DB_PORT,user:process.env.DB_USER,password:process.env.DB_PASSWORD,database:process.env.DB_NAME});
 const [rows]=await c.query('SHOW TABLES');
 const key=Object.keys(rows[0]||{})[0];
 await c.query('SET FOREIGN_KEY_CHECKS=0');
 for(const row of rows){const t=row[key]; if(t!=='accounts') await c.query('TRUNCATE TABLE `'+t+'`');}
 await c.query('SET FOREIGN_KEY_CHECKS=1');
 const [a]=await c.query('SELECT COUNT(*) n FROM accounts');
 console.log('CLEAR COMPLETE accounts kept:',a[0].n);
 await c.end();
})().catch(e=>{console.error(e.message);process.exit(1)});

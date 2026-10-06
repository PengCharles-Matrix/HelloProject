const router = require('express').Router();
const { trialBalance, incomeStatement, balanceSheet, balances, accountLedger } = require('../services/reportService');

const dates = req => ({ from:req.query.from || null, to:req.query.to || null });

router.get('/trial-balance', async (req,res,next)=>{
  try { const {from,to}=dates(req); res.json(await trialBalance(from,to)); } catch(e){next(e);}
});
router.get('/income-statement', async (req,res,next)=>{
  try { const {from,to}=dates(req); res.json(await incomeStatement(from,to)); } catch(e){next(e);}
});
router.get('/balance-sheet', async (req,res,next)=>{
  try { const {from,to}=dates(req); res.json(await balanceSheet(from,to)); } catch(e){next(e);}
});
router.get('/account-balances', async (req,res,next)=>{
  try { const {from,to}=dates(req); res.json(await balances(from,to)); } catch(e){next(e);}
});
router.get('/account-ledger/:accountId', async (req,res,next)=>{
  try { const {from,to}=dates(req); res.json(await accountLedger(req.params.accountId,from,to)); } catch(e){next(e);}
});
module.exports=router;

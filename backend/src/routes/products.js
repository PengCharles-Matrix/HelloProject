const router=require('express').Router();
const {Product}=require('../models');
router.get('/',async(req,res,next)=>{try{const where={};if(req.query.active!==undefined)where.is_active=req.query.active!=='false';res.json(await Product.findAll({where,order:[['name','ASC']]}));}catch(e){next(e);}});
router.post('/',async(req,res,next)=>{try{const {sku,name,description,unit='unit',sale_price=0,purchase_price=0,tax_rate=0,is_service=false}=req.body;if(!sku||!name)return res.status(400).json({error:'sku and name are required'});if(Number(sale_price)<0||Number(purchase_price)<0||Number(tax_rate)<0)return res.status(400).json({error:'prices and tax rate cannot be negative'});res.status(201).json(await Product.create({sku,name,description,unit,sale_price,purchase_price,tax_rate,is_service}));}catch(e){next(e);}});
router.patch('/:id',async(req,res,next)=>{try{const p=await Product.findByPk(req.params.id);if(!p)return res.status(404).json({error:'Product not found'});delete req.body.id;delete req.body.sku;res.json(await p.update(req.body));}catch(e){next(e);}});
module.exports=router;

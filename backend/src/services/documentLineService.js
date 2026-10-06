const { Product, OrderLine, PurchaseLine } = require('../models');
const { Op } = require('sequelize');

async function normalizeLines(rawLines, kind, transaction) {
  if (!Array.isArray(rawLines) || rawLines.length === 0) return null;
  const out=[];
  for (const raw of rawLines) {
    const qty=Number(raw.quantity), price=Number(raw.unit_price), discount=Number(raw.discount||0), taxRate=Number(raw.tax_rate||0);
    if (!Number.isFinite(qty)||qty<=0||!Number.isFinite(price)||price<0||!Number.isFinite(discount)||discount<0||!Number.isFinite(taxRate)||taxRate<0||taxRate>100) throw Object.assign(new Error('Each line requires positive quantity, non-negative price/discount and tax rate from 0 to 100'),{statusCode:400});
    let product=null;
    if(raw.product_id){product=await Product.findByPk(raw.product_id,{transaction});if(!product)throw Object.assign(new Error('Product not found: '+raw.product_id),{statusCode:400});}
    const description=String(raw.description||product?.name||'').trim(); if(!description)throw Object.assign(new Error('Each line requires a description or product'),{statusCode:400});
    const subtotal=Math.max(0,qty*price-discount); const tax=Number((subtotal*taxRate/100).toFixed(2)); const total=Number((subtotal+tax).toFixed(2));
    out.push({product_id:raw.product_id||null,description,quantity:qty,unit_price:price,discount:Number(discount.toFixed(2)),tax_rate:taxRate,tax_amount:tax,line_subtotal:Number(subtotal.toFixed(2)),line_total:total});
  }
  return {lines:out,subtotal:Number(out.reduce((s,x)=>s+x.line_subtotal,0).toFixed(2)),tax:Number(out.reduce((s,x)=>s+x.tax_amount,0).toFixed(2)),total:Number(out.reduce((s,x)=>s+x.line_total,0).toFixed(2))};
}
async function loadLines(document, kind) { const Model=kind==='order'?OrderLine:PurchaseLine; return Model.findAll({where:{[kind+'_id']:document.id},include:[{model:Product,required:false}],order:[['created_at','ASC']]}); }
module.exports={normalizeLines,loadLines};

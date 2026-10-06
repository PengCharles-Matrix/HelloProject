const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const PurchaseLine = sequelize.define('PurchaseLine', {
  id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
  purchase_id:{type:DataTypes.UUID,allowNull:false}, product_id:{type:DataTypes.UUID,allowNull:true},
  description:{type:DataTypes.STRING(300),allowNull:false}, quantity:{type:DataTypes.DECIMAL(18,4),allowNull:false},
  unit_price:{type:DataTypes.DECIMAL(18,2),allowNull:false}, discount:{type:DataTypes.DECIMAL(18,2),allowNull:false,defaultValue:0},
  tax_rate:{type:DataTypes.DECIMAL(7,4),allowNull:false,defaultValue:0}, tax_amount:{type:DataTypes.DECIMAL(18,2),allowNull:false,defaultValue:0},
  line_subtotal:{type:DataTypes.DECIMAL(18,2),allowNull:false,defaultValue:0}, line_total:{type:DataTypes.DECIMAL(18,2),allowNull:false,defaultValue:0},
},{tableName:'purchase_lines',underscored:true});
module.exports=PurchaseLine;

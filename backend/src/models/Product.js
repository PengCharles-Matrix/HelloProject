const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const Product = sequelize.define('Product', {
  id:{type:DataTypes.UUID,defaultValue:DataTypes.UUIDV4,primaryKey:true},
  sku:{type:DataTypes.STRING(80),allowNull:false,unique:true},
  name:{type:DataTypes.STRING(200),allowNull:false},
  description:{type:DataTypes.TEXT,allowNull:true},
  unit:{type:DataTypes.STRING(30),allowNull:false,defaultValue:'unit'},
  sale_price:{type:DataTypes.DECIMAL(18,2),allowNull:false,defaultValue:0},
  purchase_price:{type:DataTypes.DECIMAL(18,2),allowNull:false,defaultValue:0},
  tax_rate:{type:DataTypes.DECIMAL(7,4),allowNull:false,defaultValue:0},
  is_service:{type:DataTypes.BOOLEAN,allowNull:false,defaultValue:false},
  is_active:{type:DataTypes.BOOLEAN,allowNull:false,defaultValue:true},
},{tableName:'products',underscored:true});
module.exports=Product;

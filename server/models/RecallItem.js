const mongoose = require("mongoose");
const fields = { name:[String], picture:String, audio:[String] };
const schema = new mongoose.Schema({
  patientId:{type:mongoose.Schema.Types.ObjectId, required:true, index:true},
  kind:{type:String,enum:["kitchen","objects","basket"],required:true},
  ...fields, category:Number, purpose:[String],
  steps:[new mongoose.Schema(fields,{_id:false})],
  assets:{type:[{key:String,mime:String,data:Buffer}],select:false},
}, {timestamps:true});
module.exports = mongoose.model("RecallItem",schema);

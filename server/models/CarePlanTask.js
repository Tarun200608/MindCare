const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  patientId: {type: mongoose.Schema.Types.ObjectId, ref:"Patient", required:true},
  date: {type:String, required:true},
  key: {type:String, required:true},
  title: {type:String, maxlength:100},
  instructions: {type:String, maxlength:500},
  time: String,
  insight: mongoose.Schema.Types.Mixed, // Server-generated evidence at confirmation
  dismissed: Boolean,
  updatedBy: {type:mongoose.Schema.Types.ObjectId, ref:"User", required:true},
}, {timestamps:true});
schema.index({patientId:1,date:1,key:1},{unique:true});
module.exports = mongoose.model("CarePlanTask",schema);

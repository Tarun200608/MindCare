const mongoose = require("mongoose");
const schema = new mongoose.Schema({
  patientId: {type:mongoose.Schema.Types.ObjectId,ref:"Patient",required:true},
  title: {type:String,trim:true,maxlength:100,default:""},
  seconds: {type:Number,required:true,min:1,max:120},
  mime: {type:String,required:true},
  audio: {type:Buffer,required:true,select:false}
},{timestamps:true});
schema.index({patientId:1,createdAt:-1});
module.exports=mongoose.model("VoiceNote",schema);

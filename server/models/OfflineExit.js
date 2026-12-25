const mongoose = require("mongoose");

// Historical reports never update the live GPS fix or open a second alarm.
const schema = new mongoose.Schema({
  patientId:{type:mongoose.Schema.Types.ObjectId,required:true,ref:"Patient"},
  eventId:{type:String,required:true},
  capturedAt:{type:Date,required:true},
  latitude:Number, longitude:Number, accuracy:Number, radius:Number, distance:Number,
  attempts:Number, revision:Number,
  status:{type:String,enum:["sending","sent","delivered","failed","no_service","undelivered"]}
},{timestamps:true});
schema.index({patientId:1,eventId:1},{unique:true});
schema.index({patientId:1,capturedAt:-1});
module.exports=mongoose.model("OfflineExit",schema);

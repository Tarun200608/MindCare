const mongoose = require("mongoose");
const { Schema } = mongoose;
const point = new Schema({
  latitude: Number, longitude: Number, accuracyMeters: Number, capturedAt: Date,
}, { _id:false });
const journey = new Schema({
  eventId: Schema.Types.ObjectId, start: point, destination: point, startedAt: Date,
  status: String, confirmedAt: Date, lastUpdate: Date, movedAt: Date, anchor: point,
  deviations: { type:Number, default:0 }, offRoute:Boolean, inactive:Boolean,
  route: Schema.Types.Mixed, failure:String,
});
const safety = new Schema({
  patientId: { type: Schema.Types.ObjectId, required:true, unique:true, ref:"Patient" },
  home: {
    name:String, address:String, latitude:Number, longitude:Number,
    primary:String, backup:String, independent:{type:Boolean,default:false},
    staleSeconds:{type:Number,default:90}, inactivitySeconds:{type:Number,default:180},
    wrongTurns:{type:Number,default:3}, photo:{type:String,select:false}, hasPhoto:Boolean,
  },
  language:String, location:point, gps:String, zoneState:String,
  eventId:Schema.Types.ObjectId, journey, lastNotice:String, noticeAt:Date,
  assistanceAt:Date,
}, {timestamps:true, optimisticConcurrency:true});
safety.index({gps:1, "location.capturedAt":1});
module.exports = mongoose.model("HomeSafety", safety);

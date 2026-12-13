const mongoose = require("mongoose");

const engagement = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
  mode: { type: String, enum: ["rememberTogether", "music", "memoryLane","kitchenLearn","kitchenRecall","objectsLearn","objectsFind","basket","guidedRoutine","sequenceRoutine","extendedRoutine"], required: true },
  totalSteps:Number,stepsCompleted:Number,routineCategory:Number,
  gameType:String, sessionId:String, difficulty:Number, language:String, topic:[String],
  startedAt:Date, endedAt:Date, totalQuestions:Number, correctAnswers:Number, answered:Number,
  attempts:Number, hints:Number, skippedQuestions:Number, stepsViewed:Number, completed:Boolean, accuracy:Number,
  durationSeconds: { type: Number, min: 1, max: 86400, required: true },
}, { timestamps: true });
engagement.index({ patientId: 1, createdAt: -1 });

engagement.index({patientId:1,sessionId:1},{unique:true,partialFilterExpression:{sessionId:{$type:"string"}}});
module.exports = mongoose.model("MindActivityEngagement", engagement);

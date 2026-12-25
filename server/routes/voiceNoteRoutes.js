const express = require("express");
const multer = require("multer");
const {isObjectIdOrHexString} = require("mongoose");
const {protect} = require("../middleware/authMiddleware");
const User = require("../models/User");
const VoiceNote = require("../models/VoiceNote");
const voiceFormat = require("../services/voiceFormat");
const router = express.Router();
const upload = multer({storage:multer.memoryStorage(),limits:{
  files:1,fields:3,fileSize:5*1024*1024,fieldSize:1024
}}).single("audio");

router.use(protect,async (req,res,next)=>{
  res.set("Cache-Control","private, no-store");
  if(req.user.role!=="patient") return res.sendStatus(403);
  const account=await User.findById(req.user.userId).select("role patientId");
  if(account?.role!=="patient" || !account.patientId) return res.sendStatus(403);
  req.owner={patientId:account.patientId};
  next();
});
router.param("id",(req,res,next,id)=>{
  if(!isObjectIdOrHexString(id))return res.sendStatus(404);
  req.owner._id=id;
  next();
});
const fields="_id title seconds createdAt";
router.get("/",async(req,res)=>{
  const notes=await VoiceNote.find(req.owner).select(fields).sort({createdAt:-1}).lean();
  res.json({notes});
});
router.post("/",upload,async(req,res)=>{
  const {title="",seconds}=req.body||{};
  const duration=Number(seconds);
  const mime=req.file && voiceFormat(req.file.buffer);
  if(!mime || typeof title!=="string" || title.length>100 || !Number.isInteger(duration) ||
     duration<1 || duration>120) return res.sendStatus(400);
  const {clientId}=req.body;
  if(clientId!==undefined && (typeof clientId!=="string" || !/^[0-9a-f]{24}$/.test(clientId)))
    return res.sendStatus(400);
  let note;
  try {
    note=await VoiceNote.create({...req.owner,...(clientId?{_id:clientId}:{}),title,seconds:duration,mime,audio:req.file.buffer});
  } catch(error) {
    if(!clientId || error.code!==11000) throw error;
    // A retry after a lost response must never overwrite another recording.
    note=await VoiceNote.findOne({...req.owner,_id:clientId}).select("+audio");
    if(!note || !note.audio.equals(req.file.buffer)) return res.sendStatus(409);
  }
  res.status(201).json({_id:note._id,title:note.title,seconds:duration,createdAt:note.createdAt});
});
router.get("/:id/audio",async(req,res)=>{
  const note=await VoiceNote.findOne(req.owner).select("+audio");
  if(!note)return res.sendStatus(404);
  res.set("X-Content-Type-Options","nosniff").type(note.mime).send(note.audio);
});
router.patch("/:id",async(req,res)=>{
  const title=req.body?.title;
  if(typeof title!=="string" || !title.trim() || title.length>100)return res.sendStatus(400);
  const note=await VoiceNote.findOneAndUpdate(req.owner,{$set:{title:title.trim()}},{returnDocument:"after",runValidators:true}).select(fields);
  if(!note)return res.sendStatus(404);
  res.json(note);
});
router.delete("/:id",async(req,res)=>{
  const result=await VoiceNote.deleteOne(req.owner);
  res.sendStatus(result.deletedCount?204:404);
});
router.use((err,req,res,next)=>{
  if(res.headersSent)return next(err);
  res.sendStatus(err instanceof multer.MulterError?400:500);
});
module.exports=router;

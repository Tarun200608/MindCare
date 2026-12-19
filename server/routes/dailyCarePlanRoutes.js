const express = require("express");
const DailyCarePlanCompletion = require("../models/DailyCarePlanCompletion");
const { protect, authorizePatient } = require("../middleware/authMiddleware");
const { getDailyCarePlan } = require("../services/dailyCarePlanService");
const Task = require("../models/CarePlanTask");
const { randomUUID } = require("node:crypto");
const { emitPatientEvent } = require("../sockets/socketServer");
const router = express.Router();

async function saveTask(req,res) {
  if(req.user.role !== "caregiver") return res.sendStatus(403);
  const {patientId,itemKey} = req.params;
  const {date,title="",instructions="",time=""} = req.body || {};
  if(typeof date !== "string" || !/^\d{4}-\d\d-\d\d$/.test(date) ||
    !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date ||
    typeof title!=="string" || title.length>100 || typeof instructions!=="string" ||
    instructions.length>500 || typeof time!=="string" || (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)))
    return res.sendStatus(400);
  try {
    const account = await require("../models/User").findById(req.user.userId);
    if(account?.role!=="caregiver") return res.sendStatus(403);
    if (req.body.insightId !== undefined) {
      const { getDailyInsights, today } = require("../services/caregiverActionPlanService");
      const { insightId, version, dismiss = false, timeZone } = req.body;
      if (itemKey || typeof insightId !== "string" || typeof dismiss !== "boolean" ||
          date !== today(timeZone) || (!dismiss && !title.trim())) return res.sendStatus(400);
      const cards = await getDailyInsights(patientId, date);
      if (!cards) return res.sendStatus(404);
      const insight = cards.find(card => card.date === date && card.id === insightId);
      if (!insight || insight.status !== "suggested" || version !== insight.version) return res.sendStatus(409);
      // One atomic slot per patient, day and suggestion, even across linked caregivers.
      const key = "custom-insight-" + insight.id;
      try {
        await Task.create({ patientId, date, key, insight, dismissed:dismiss,
          title:dismiss ? "" : title.trim(), instructions:dismiss ? "" : instructions.trim(),
          time:dismiss ? "" : time, updatedBy:req.user.userId });
      } catch (error) {
        if (error.code === 11000) return res.sendStatus(409);
        throw error;
      }
      emitPatientEvent(req.app.get("io"), patientId, "plan:changed", {date});
      return res.status(201).json({success:true});
    }
    const plan = await getDailyCarePlan(patientId,date,req.body.timeZone);
    const item = plan.items.find(i=>i.key===itemKey);
    if(itemKey && !item) return res.sendStatus(404);
    const custom = !itemKey || item.type==="custom";
    if((custom && !title.trim()) || (!custom && title) || (item?.type==="reminder" && time))
      return res.sendStatus(400);
    const key = itemKey || "custom-"+randomUUID();
    await Task.findOneAndUpdate({patientId,date,key},{$set:{
      title:custom?title.trim():"", instructions:instructions.trim(), time, updatedBy:req.user.userId
    }},{upsert:true,runValidators:true});
    emitPatientEvent(req.app.get("io"),patientId,"plan:changed",{date});
    res.json({success:true});
  } catch { res.status(500).json({success:false}); }
}
router.post("/:patientId/items",protect,authorizePatient,saveTask);
router.put("/:patientId/items/:itemKey",protect,authorizePatient,saveTask);

router.get("/:patientId", protect, authorizePatient, async (req, res) => {
  try { res.json({ success: true, plan: await getDailyCarePlan(req.params.patientId, req.query.date, req.query.timeZone) }); }
  catch (error) { res.status(500).json({ success: false, message: "Failed to load daily care plan", error: error.message }); }
});

router.put("/:patientId/items/:itemKey/complete", protect, authorizePatient, async (req, res) => {
  try {
    if (req.user.role !== "patient") return res.status(403).json({ success: false, message: "Only the patient can complete daily care plan items" });
    const plan = await getDailyCarePlan(req.params.patientId, req.body.date, req.body.timeZone);
    const item = plan.items.find((candidate) => candidate.key === req.params.itemKey);
    if (!item?.canComplete) return res.status(400).json({ success: false, message: "This plan item is completed by its existing activity or reminder workflow" });
    const completion = await DailyCarePlanCompletion.findOneAndUpdate(
      { patientId: req.params.patientId, date: plan.date, itemKey: item.key },
      { $setOnInsert: { patientId: req.params.patientId, date: plan.date, itemKey: item.key, completedBy: req.user.userId, completedAt: new Date() } },
      { returnDocument: "after", upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    emitPatientEvent(req.app.get("io"),req.params.patientId,"plan:changed",{date:plan.date});
    res.json({ success: true, completion });
  } catch (error) { res.status(500).json({ success: false, message: "Failed to complete daily care plan item", error: error.message }); }
});

module.exports = router;

const router = require("express").Router();
const { protect } = require("../middleware/authMiddleware");
const Device = require("../models/PushDevice");
const User = require("../models/User");
const push = require("../services/androidPush");

router.use(protect);
router.put("/", async (req, res) => {
  const { token, installation } = req.body || {};
  if (typeof token !== "string" || !/^[A-Za-z0-9_:-]{30,4096}$/.test(token) ||
      typeof installation !== "string" || !/^[a-f0-9-]{36}$/.test(installation)) return res.sendStatus(400);
  const user = await User.findById(req.user.userId).select("role");
  if (!user || user.role !== req.user.role) return res.sendStatus(403);
  try {
    await Device.deleteOne({token, installation: {$ne: installation}});
    await Device.updateOne({installation}, {$set:{token,userId:user._id,role:user.role}}, {upsert:true});
    res.json({enabled:push.enabled()});
  } catch { res.sendStatus(503); }
});
router.delete("/:installation", async (req,res) => {
  await Device.deleteOne({userId:req.user.userId,installation:req.params.installation});
  res.sendStatus(204);
});
module.exports = router;

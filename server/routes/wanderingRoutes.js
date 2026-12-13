const safety = require("../services/homeSafety");
const Safety = require("../models/HomeSafety");
const express = require("express");
const Patient = require("../models/Patient");
const User = require("../models/User");
const CaregiverPatientConnection = require("../models/CaregiverPatientConnection");
const WanderingAlert = require("../models/WanderingAlert");
const { protect } = require("../middleware/authMiddleware");
const { emitPatientEvent } = require("../sockets/socketServer");
const { notifyCaregivers } = require("../services/wanderingEmail");

const router = express.Router();

const isCoordinate = (value, min, max) => Number.isFinite(value) && value >= min && value <= max;
const distanceInMeters = (fromLat, fromLng, toLat, toLng) => {
  const earthRadius = 6371000;
  const radians = (value) => (value * Math.PI) / 180;
  const dLat = radians(toLat - fromLat);
  const dLng = radians(toLng - fromLng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(fromLat)) * Math.cos(radians(toLat)) * Math.sin(dLng / 2) ** 2;
  return earthRadius * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const canAccessPatient = async (user, patientId) => {
  if (user.role === "patient") return String(user.patientId) === String(patientId);
  if (user.role === "caregiver") {
    return Boolean(await CaregiverPatientConnection.exists({ caregiverId: user._id, patientId, status: "accepted" }));
  }
  return false;
};

const loadUser = (id) => User.findById(id).select("_id role patientId");

const updateSafeZone = async (req, res) => {
  try {
    const user = await loadUser(req.user.userId);
    if (user?.role !== "caregiver" || !(await canAccessPatient(user, req.params.patientId))) {
      return res.status(403).json({ success: false, message: "Only a connected caregiver can configure the safe zone" });
    }
    const { enabled, latitude, longitude, radiusMeters } = req.body || {};
    const settingsOnly = req.method === "PATCH";
    if (typeof enabled !== "boolean" || (!settingsOnly && (!isCoordinate(latitude, -90, 90) || !isCoordinate(longitude, -180, 180) || !Number.isFinite(radiusMeters) || radiusMeters < 25 || radiusMeters > 100000))) {
      return res.status(400).json({ success: false, message: "A valid safe-zone location and radius (25–100000 metres) are required" });
    }
    const filter = { _id: req.params.patientId };
    if (settingsOnly && enabled) {
      filter["safeZone.latitude"] = { $gte: -90, $lte: 90 };
      filter["safeZone.longitude"] = { $gte: -180, $lte: 180 };
      filter["safeZone.radiusMeters"] = { $gte: 25, $lte: 100000 };
    }
    const updatedAt = new Date();
    const update = settingsOnly
      ? { $set: { "safeZone.enabled": enabled, "safeZone.updatedAt": updatedAt } }
      : { $set: { safeZone: { enabled, latitude, longitude, radiusMeters, updatedAt } } };
    const patient = await Patient.findOneAndUpdate(filter, update, { returnDocument: "after", runValidators: true });
    if (!patient) {
      if (settingsOnly && enabled && await Patient.exists({ _id: req.params.patientId })) {
        return res.status(400).json({ success: false, message: "Save a valid safe-zone location and radius before enabling monitoring" });
      }
      return res.status(404).json({ success: false, message: "Patient not found" });
    }
    emitPatientEvent(req.app.get("io"), patient._id, "safety:changed", { notices: ["settings"] });
    res.json({ success: true, safeZone: patient.safeZone });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update safe zone", error: error.message });
  }
};

router.put("/:patientId/safe-zone", protect, updateSafeZone);
router.patch("/:patientId/safe-zone", protect, updateSafeZone);

router.get("/:patientId/alerts", protect, async (req, res) => {
  try {
    const user = await loadUser(req.user.userId);
    if (!user || !(await canAccessPatient(user, req.params.patientId))) return res.status(403).json({ success: false, message: "Not authorized to view these alerts" });
    const alerts = await WanderingAlert.find({ patientId: req.params.patientId }).sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, alerts });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to load emergency alerts", error: error.message });
  }
});

router.post("/:patientId/location", protect, async (req, res) => {
  try {
    const user = await loadUser(req.user.userId);
    if (!user || user.role !== "patient" || String(user.patientId) !== String(req.params.patientId)) return res.status(403).json({ success: false, message: "Only the patient app can report its location" });
    const { latitude, longitude, accuracyMeters, capturedAt } = req.body;
    if (!isCoordinate(latitude, -90, 90) || !isCoordinate(longitude, -180, 180) || (accuracyMeters != null && (!Number.isFinite(accuracyMeters) || accuracyMeters < 0))) return res.status(400).json({ success: false, message: "Invalid location data" });
    const patient = await Patient.findById(req.params.patientId).select("safeZone name");
    if (!patient) return res.status(404).json({ success: false, message: "Patient not found" });
    const location = { latitude, longitude, accuracyMeters: accuracyMeters ?? null, capturedAt: capturedAt ? new Date(capturedAt) : new Date() };
    const age = Date.now() - location.capturedAt.getTime();
    if (!Number.isFinite(age) || age > 60000 || age < -10000) return res.status(400).json({success:false});
    const prior = await Safety.findOne({patientId: patient._id}).select("location.capturedAt home.staleSeconds");
    if (prior?.location?.capturedAt >= location.capturedAt || age > (prior?.home?.staleSeconds || 90)*1000)
      return res.json({success:true,ignored:true});
    const track = async (status,event) => {
      try { await safety.recordFix(patient._id,location,status,event,req.app.get("io"),req.body.language); }
      catch { console.warn("Could not synchronize navigation fix"); }
    };
    const zone = patient.safeZone;
    if (!zone?.enabled || zone.latitude == null || zone.longitude == null) {
      await track("unmonitored");
      return res.json({ success: true, monitored: false });
    }
    const distance = distanceInMeters(zone.latitude, zone.longitude, latitude, longitude);
    const outsideDistance = Math.max(0, distance - zone.radiusMeters);
    const side = safety.boundary(distance,zone.radiusMeters,accuracyMeters);
    if (side === "uncertain") {
      const current = await WanderingAlert.findOneAndUpdate(
        {patientId:patient._id,status:safety.active},
        {$set:{lastKnownLocation:location,distanceFromSafeZoneMeters:outsideDistance}},
        {returnDocument:"after"});
      if (current) emitPatientEvent(req.app.get("io"),patient._id,"wandering:alertUpdated",{alert:current});
      await track(side,current);
      return res.json({success:true,monitored:true,uncertain:true,alert:current});
    }
    if (side === "inside") {
      // A return to the safe zone completes any ongoing wandering incident.
      // Caregivers can still manually resolve an alert at any earlier point.
      const returnedAlert = await WanderingAlert.findOneAndUpdate(
        { patientId: patient._id, status: { $in: ["active", "acknowledged"] } },
        { $set: { status: "resolved", resolvedAt: new Date(), resolvedBy: null, resolutionReason:"returned", lastKnownLocation:location, distanceFromSafeZoneMeters:0 }, $unset: { openFor: 1 } },
        { returnDocument: "after" },
      );
      if (returnedAlert) {

        emitPatientEvent(req.app.get("io"), patient._id, "wandering:alertUpdated", { alert: returnedAlert });
      }
      await track("inside",returnedAlert);
      return res.json({ success: true, monitored: true, outsideSafeZone: false, distanceFromSafeZoneMeters: 0, returnedAlert });
    }

    // One open alert is maintained per patient to avoid an alert for every GPS sample.
    const open = { patientId: patient._id, status: { $in: ["active", "acknowledged"] } };
    const update = {
      $set: { lastKnownLocation: location, distanceFromSafeZoneMeters: outsideDistance },
      $setOnInsert: {
        openFor: patient._id, status: "active", initialLocation:location,
        safeZone: { latitude: zone.latitude, longitude: zone.longitude, radiusMeters: zone.radiusMeters },
      },
    };
    const options = { returnDocument: "after", runValidators: true, includeResultMetadata: true };
    let result;
    try {
      result = await WanderingAlert.findOneAndUpdate(open, update, { ...options, upsert: true });
    } catch (error) {
      // Another GPS request inserted this incident first.
      if (error.code !== 11000 || !error.keyPattern?.openFor) throw error;
      result = await WanderingAlert.findOneAndUpdate(open, { $set: update.$set }, options);
      if (!result.value) throw error;
    }
    const alert = result.value;
    const created = Boolean(result.lastErrorObject.upserted);
    emitPatientEvent(req.app.get("io"), patient._id, created ? "wandering:alertCreated" : "wandering:alertUpdated", { alert });
    if (created) {
      notifyCaregivers(req.app.get("wanderingMailer"), patient, alert)
        .catch(() => console.error("Unable to prepare wandering alert email."));
    }
    await track("outside",alert);
    res.status(created ? 201 : 200).json({ success: true, monitored: true, outsideSafeZone: true, alert });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to process location", error: error.message });
  }
});

router.put("/:patientId/alerts/:alertId/:action", protect, async (req, res) => {
  try {
    if (!["acknowledge", "resolve"].includes(req.params.action)) return res.status(400).json({ success: false, message: "Unknown alert action" });
    const user = await loadUser(req.user.userId);
    if (user?.role !== "caregiver" || !(await canAccessPatient(user, req.params.patientId))) return res.status(403).json({ success: false, message: "Only a connected caregiver can update alerts" });
    const patch = req.params.action === "acknowledge" ? { status: "acknowledged", acknowledgedAt: new Date(), acknowledgedBy: user._id } : { $set: { status: "resolved", resolvedAt: new Date(), resolutionReason:"manual", resolvedBy: user._id }, $unset: { openFor: 1 } };
    const alert = await WanderingAlert.findOneAndUpdate({ _id: req.params.alertId, patientId: req.params.patientId, ...(req.params.action === "acknowledge" ? { status: "active" } : { status: { $in: ["active", "acknowledged"] } }) }, patch, { returnDocument: "after" });
    if (!alert) return res.status(404).json({ success: false, message: "Alert not found or already updated" });
    emitPatientEvent(req.app.get("io"), req.params.patientId, "wandering:alertUpdated", { alert });
    res.json({ success: true, alert });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update alert", error: error.message });
  }
});

module.exports = router;

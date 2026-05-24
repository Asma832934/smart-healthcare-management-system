const prescriptionsService = require('../services/prescriptions.service');

async function createBasePrescription(req, res) {
  const data = await prescriptionsService.createBasePrescription(req.user, req.body || {});
  res.status(201).json({ success: true, ...data });
}

async function addPrescriptionVersion(req, res) {
  const { prescriptionId } = req.params;
  const data = await prescriptionsService.addPrescriptionVersion(req.user, prescriptionId, req.body || {});
  res.status(201).json({ success: true, ...data });
}

async function getLatestPrescription(req, res) {
  const { prescriptionId } = req.params;
  const data = await prescriptionsService.getLatestPrescription(req.user, prescriptionId);
  res.json({ success: true, data });
}

async function getPrescriptionHistory(req, res) {
  const { prescriptionId } = req.params;
  const data = await prescriptionsService.getPrescriptionHistory(req.user, prescriptionId);
  res.json({ success: true, data });
}

module.exports = {
  createBasePrescription,
  addPrescriptionVersion,
  getLatestPrescription,
  getPrescriptionHistory,
};


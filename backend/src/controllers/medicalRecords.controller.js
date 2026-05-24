const medicalRecordsService = require('../services/medicalRecords.service');

async function createMedicalRecord(req, res) {
  const data = await medicalRecordsService.createMedicalRecord(req.user, req.body || {});
  res.status(201).json({ success: true, ...data });
}

async function getPatientMedicalRecords(req, res) {
  const { patientUserId } = req.params;
  const data = await medicalRecordsService.getPatientMedicalRecords(req.user, patientUserId);
  res.json({ success: true, data });
}

module.exports = { createMedicalRecord, getPatientMedicalRecords };


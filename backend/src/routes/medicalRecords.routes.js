const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { authMiddleware } = require('../middleware/auth.middleware');
const { roleMiddleware } = require('../middleware/role.middleware');
const medicalRecordsController = require('../controllers/medicalRecords.controller');

const router = express.Router();

router.use(authMiddleware);

router.post('/', roleMiddleware('Doctor', 'Admin'), asyncHandler(medicalRecordsController.createMedicalRecord));
router.get(
  '/patients/:patientUserId',
  roleMiddleware('Patient', 'Doctor', 'Admin'),
  asyncHandler(medicalRecordsController.getPatientMedicalRecords)
);

module.exports = router;


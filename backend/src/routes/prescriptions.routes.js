const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { authMiddleware } = require('../middleware/auth.middleware');
const { roleMiddleware } = require('../middleware/role.middleware');
const prescriptionsController = require('../controllers/prescriptions.controller');

const router = express.Router();

router.use(authMiddleware);

router.post('/base', roleMiddleware('Doctor', 'Admin'), asyncHandler(prescriptionsController.createBasePrescription));
router.post(
  '/:prescriptionId/versions',
  roleMiddleware('Doctor', 'Admin'),
  asyncHandler(prescriptionsController.addPrescriptionVersion)
);

router.get(
  '/:prescriptionId/latest',
  roleMiddleware('Patient', 'Doctor', 'Admin'),
  asyncHandler(prescriptionsController.getLatestPrescription)
);
router.get(
  '/:prescriptionId/history',
  roleMiddleware('Patient', 'Doctor', 'Admin'),
  asyncHandler(prescriptionsController.getPrescriptionHistory)
);

module.exports = router;


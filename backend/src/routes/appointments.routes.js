const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { authMiddleware } = require('../middleware/auth.middleware');
const { roleMiddleware } = require('../middleware/role.middleware');
const appointmentsController = require('../controllers/appointments.controller');

const router = express.Router();

router.use(authMiddleware);

router.post('/', roleMiddleware('Patient'), asyncHandler(appointmentsController.createAppointment));
router.get('/', roleMiddleware('Patient', 'Doctor', 'Admin'), asyncHandler(appointmentsController.getAppointments));
router.patch(
  '/:appointmentId/status',
  roleMiddleware('Doctor', 'Admin'),
  asyncHandler(appointmentsController.updateAppointmentStatus)
);

module.exports = router;


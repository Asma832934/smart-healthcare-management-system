const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { authMiddleware } = require('../middleware/auth.middleware');
const { roleMiddleware } = require('../middleware/role.middleware');
const billingController = require('../controllers/billing.controller');

const router = express.Router();

router.use(authMiddleware);

router.post('/', roleMiddleware('Doctor', 'Admin'), asyncHandler(billingController.createInvoice));
router.get(
  '/patients/:patientUserId',
  roleMiddleware('Patient', 'Doctor', 'Admin'),
  asyncHandler(billingController.getInvoicesByPatient)
);
router.patch(
  '/:invoiceId/status',
  roleMiddleware('Doctor', 'Admin'),
  asyncHandler(billingController.updateBillingStatus)
);

module.exports = router;


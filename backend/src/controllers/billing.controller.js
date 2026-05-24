const billingService = require('../services/billing.service');

async function createInvoice(req, res) {
  const data = await billingService.createInvoice(req.user, req.body || {});
  res.status(201).json({ success: true, ...data });
}

async function getInvoicesByPatient(req, res) {
  const { patientUserId } = req.params;
  const data = await billingService.getInvoiceByPatient(req.user, patientUserId);
  res.json({ success: true, data });
}

async function updateBillingStatus(req, res) {
  const { invoiceId } = req.params;
  const data = await billingService.updateBillingStatus(req.user, invoiceId, req.body || {});
  res.json({ success: true, ...data });
}

module.exports = { createInvoice, getInvoicesByPatient, updateBillingStatus };


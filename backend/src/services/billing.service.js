const { AppError } = require('../utils/AppError');
const db = require('../database/jsonDB');

function getBillingStatusId(statusName) {
  const row = db.findAll('billing_statuses').find((s) => String(s.status_name).toLowerCase() === String(statusName).toLowerCase());
  if (!row) throw new AppError(`Invalid billing status: ${statusName}`, 400);
  return row.status_id;
}

async function createInvoice(user, payload) {
  if (!payload?.appointment_id) throw new AppError('appointment_id is required', 400);
  if (!Array.isArray(payload?.line_items) || payload.line_items.length === 0) throw new AppError('line_items must be a non-empty array', 400);
  if (!['Doctor', 'Admin'].includes(user.role_name)) throw new AppError('Forbidden', 403);

  const appt = db.findById('appointments', payload.appointment_id);
  if (!appt) throw new AppError('Appointment not found', 404);
  if (user.role_name === 'Doctor' && Number(appt.doctor_id) !== Number(user.user_id)) throw new AppError('Forbidden', 403);

  const billing_status_id = getBillingStatusId(payload.billing_status_name || 'unpaid');

  const invoice = db.insert('billing_invoices', {
    patient_user_id: appt.patient_user_id,
    appointment_id: appt.appointment_id,
    billing_status_id,
    currency_code: payload.currency_code || 'USD',
    issued_at: db.now(),
    due_at: payload.due_at || null,
    paid_at: null,
    notes: payload.notes || null,
    created_by_user_id: user.user_id,
    created_at: db.now(),
    updated_at: db.now(),
  });

  for (const li of payload.line_items) {
    const quantity = Number(li.quantity);
    const unit_price = Number(li.unit_price);
    const tax_amount = Number(li.tax_amount || 0);
    db.insert('billing_line_items', {
      invoice_id: invoice.invoice_id,
      item_code: li.item_code || null,
      description: li.description,
      quantity,
      unit_price,
      tax_amount,
      line_total_amount: (quantity * unit_price) + tax_amount,
      created_at: db.now(),
    });
  }

  return { invoice_id: invoice.invoice_id };
}

async function getInvoiceByPatient(user, patientUserId) {
  if (!patientUserId) throw new AppError('patientUserId is required', 400);
  if (user.role_name === 'Patient' && Number(patientUserId) !== Number(user.user_id)) throw new AppError('Forbidden', 403);

  const appointments = db.findAll('appointments');
  const statuses = db.findAll('billing_statuses');
  let invoices = db.findAll('billing_invoices').filter((i) => Number(i.patient_user_id) === Number(patientUserId));

  if (user.role_name === 'Doctor') {
    invoices = invoices.filter((i) => {
      const appt = appointments.find((a) => Number(a.appointment_id) === Number(i.appointment_id));
      return appt && Number(appt.doctor_id) === Number(user.user_id);
    });
  }

  return invoices
    .sort((a, b) => String(b.issued_at || '').localeCompare(String(a.issued_at || '')))
    .slice(0, 50)
    .map((inv) => ({
      ...inv,
      billing_status_name: statuses.find((s) => Number(s.status_id) === Number(inv.billing_status_id))?.status_name || null,
      line_items: db.findAll('billing_line_items').filter((li) => Number(li.invoice_id) === Number(inv.invoice_id)),
    }));
}

async function updateBillingStatus(user, invoiceId, payload) {
  if (!invoiceId) throw new AppError('invoiceId is required', 400);
  const { billing_status_name } = payload || {};
  if (!billing_status_name) throw new AppError('billing_status_name is required', 400);
  if (!['Doctor', 'Admin'].includes(user.role_name)) throw new AppError('Forbidden', 403);

  const invoice = db.findById('billing_invoices', invoiceId);
  if (!invoice) throw new AppError('Invoice not found', 404);

  if (user.role_name === 'Doctor') {
    const appt = db.findById('appointments', invoice.appointment_id);
    if (!appt || Number(appt.doctor_id) !== Number(user.user_id)) throw new AppError('Invoice not found', 404);
  }

  const billing_status_id = getBillingStatusId(billing_status_name);
  db.update('billing_invoices', invoiceId, {
    billing_status_id,
    paid_at: String(billing_status_name).toLowerCase() === 'paid' ? db.now() : invoice.paid_at,
    updated_at: db.now(),
  });

  return { invoice_id: Number(invoiceId), billing_status_name };
}

module.exports = { createInvoice, getInvoiceByPatient, updateBillingStatus };

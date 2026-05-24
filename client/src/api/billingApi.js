import { httpClient } from './httpClient';

export function createInvoice(payload) {
  return httpClient.post('/billing', payload).then((r) => r.data);
}

export function getInvoicesByPatient(patientUserId) {
  return httpClient.get(`/billing/patients/${patientUserId}`).then((r) => r.data);
}

export function updateBillingStatus(invoiceId, payload) {
  return httpClient.patch(`/billing/${invoiceId}/status`, payload).then((r) => r.data);
}


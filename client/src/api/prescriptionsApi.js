import { httpClient } from './httpClient';

export function createBasePrescription(payload) {
  return httpClient.post('/prescriptions/base', payload).then((r) => r.data);
}

export function addPrescriptionVersion(prescriptionId, payload) {
  return httpClient.post(`/prescriptions/${prescriptionId}/versions`, payload).then((r) => r.data);
}

export function getLatestPrescription(prescriptionId) {
  return httpClient.get(`/prescriptions/${prescriptionId}/latest`).then((r) => r.data);
}

export function getPrescriptionHistory(prescriptionId) {
  return httpClient.get(`/prescriptions/${prescriptionId}/history`).then((r) => r.data);
}


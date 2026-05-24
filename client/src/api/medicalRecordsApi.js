import { httpClient } from './httpClient';

export function createMedicalRecord(payload) {
  return httpClient.post('/medical-records', payload).then((r) => r.data);
}

export function getPatientMedicalRecords(patientUserId) {
  return httpClient.get(`/medical-records/patients/${patientUserId}`).then((r) => r.data);
}


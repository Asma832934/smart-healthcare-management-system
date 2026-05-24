import { httpClient } from './httpClient';

export function createAppointment(payload) {
  return httpClient.post('/appointments', payload).then((r) => r.data);
}

export function getAppointments() {
  return httpClient.get('/appointments').then((r) => r.data);
}

export function updateAppointmentStatus(appointmentId, payload) {
  return httpClient.patch(`/appointments/${appointmentId}/status`, payload).then((r) => r.data);
}


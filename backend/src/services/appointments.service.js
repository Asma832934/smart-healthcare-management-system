const { AppError } = require('../utils/AppError');
const db = require('../database/jsonDB');

function getStatusIdByName(statusName) {
  const status = db.findAll('appointment_statuses').find((s) => String(s.status_name).toLowerCase() === String(statusName).toLowerCase());
  if (!status) throw new AppError(`Invalid appointment status: ${statusName}`, 400);
  return status.status_id;
}

async function createAppointment(user, payload) {
  const { doctor_id, scheduled_start, scheduled_end, reason, notes } = payload || {};
  if (!doctor_id || !scheduled_start || !scheduled_end) throw new AppError('doctor_id, scheduled_start, scheduled_end are required', 400);

  const doctor = db.findAll('doctor_profiles').find((d) => Number(d.doctor_id) === Number(doctor_id));
  if (!doctor) throw new AppError('Doctor not found', 404);

  const status_id = getStatusIdByName(payload.status_name || 'pending');
  const row = db.insert('appointments', {
    patient_user_id: user.user_id,
    doctor_id: Number(doctor_id),
    status_id,
    scheduled_start,
    scheduled_end,
    reason: reason || null,
    notes: notes || null,
    created_by_user_id: user.user_id,
    status_changed_at: db.now(),
    created_at: db.now(),
    updated_at: db.now(),
  });

  return { appointment_id: row.appointment_id };
}

async function getAppointments(user) {
  let rows = db.findAll('appointments');
  if (user.role_name === 'Patient') rows = rows.filter((a) => Number(a.patient_user_id) === Number(user.user_id));
  if (user.role_name === 'Doctor') rows = rows.filter((a) => Number(a.doctor_id) === Number(user.user_id));

  const statuses = db.findAll('appointment_statuses');
  const patients = db.findAll('patient_profiles');
  const doctors = db.findAll('doctor_profiles');

  return rows
    .map((a) => {
      const status = statuses.find((s) => Number(s.status_id) === Number(a.status_id));
      const pp = patients.find((p) => Number(p.patient_user_id) === Number(a.patient_user_id));
      const dp = doctors.find((d) => Number(d.doctor_id) === Number(a.doctor_id));
      return {
        appointment_id: a.appointment_id,
        patient_user_id: a.patient_user_id,
        doctor_id: a.doctor_id,
        scheduled_start: a.scheduled_start,
        scheduled_end: a.scheduled_end,
        reason: a.reason,
        notes: a.notes,
        status_name: status?.status_name || null,
        status_id: a.status_id,
        patient_first_name: pp?.first_name || null,
        patient_last_name: pp?.last_name || null,
        doctor_first_name: dp?.first_name || null,
        doctor_last_name: dp?.last_name || null,
      };
    })
    .sort((a, b) => String(b.scheduled_start || '').localeCompare(String(a.scheduled_start || '')));
}

async function updateAppointmentStatus(user, appointmentId, payload) {
  const { status_name } = payload || {};
  if (!status_name) throw new AppError('status_name is required', 400);

  const appt = db.findById('appointments', appointmentId);
  if (!appt) throw new AppError('Appointment not found', 404);
  if (user.role_name === 'Doctor' && Number(appt.doctor_id) !== Number(user.user_id)) throw new AppError('Appointment not found', 404);
  if (!['Doctor', 'Admin'].includes(user.role_name)) throw new AppError('Forbidden', 403);

  const status_id = getStatusIdByName(status_name);
  db.update('appointments', appointmentId, { status_id, status_changed_at: db.now(), updated_at: db.now() });

  return { appointment_id: Number(appointmentId), status_name };
}

module.exports = { createAppointment, getAppointments, updateAppointmentStatus };

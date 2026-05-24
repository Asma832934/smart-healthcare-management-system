const { AppError } = require('../utils/AppError');
const db = require('../database/jsonDB');

function getPrescriptionStatusId(statusName) {
  const st = db.findAll('prescription_statuses').find((s) => String(s.status_name).toLowerCase() === String(statusName).toLowerCase());
  if (!st) throw new AppError(`Invalid prescription status: ${statusName}`, 400);
  return st.status_id;
}

function hasAppointmentAccess(role, userId, appointment) {
  if (!appointment) return false;
  if (role === 'Admin') return true;
  if (role === 'Patient') return Number(appointment.patient_user_id) === Number(userId);
  if (role === 'Doctor') return Number(appointment.doctor_id) === Number(userId);
  return false;
}

async function createBasePrescription(user, payload) {
  if (!payload?.appointment_id || !payload?.medication_name) throw new AppError('appointment_id and medication_name are required', 400);
  if (!['Doctor', 'Admin'].includes(user.role_name)) throw new AppError('Forbidden', 403);

  const appt = db.findById('appointments', payload.appointment_id);
  if (!hasAppointmentAccess(user.role_name, user.user_id, appt)) throw new AppError('Appointment not found', 404);

  const existing = db.findAll('prescriptions').find((p) => Number(p.appointment_id) === Number(payload.appointment_id) && String(p.medication_name) === String(payload.medication_name));
  if (existing) return { prescription_id: existing.prescription_id, created: false };

  const row = db.insert('prescriptions', {
    appointment_id: Number(payload.appointment_id),
    medication_name: payload.medication_name,
    current_version_number: 0,
    created_at: db.now(),
    updated_at: db.now(),
  });
  return { prescription_id: row.prescription_id, created: true };
}

async function addPrescriptionVersion(user, prescriptionId, payload) {
  if (!prescriptionId) throw new AppError('prescriptionId is required', 400);
  for (const k of ['prescription_status_name', 'dosage', 'frequency']) if (!payload?.[k]) throw new AppError(`${k} is required`, 400);
  if (!['Doctor', 'Admin'].includes(user.role_name)) throw new AppError('Forbidden', 403);

  const p = db.findById('prescriptions', prescriptionId);
  if (!p) throw new AppError('Prescription not found', 404);
  const appt = db.findById('appointments', p.appointment_id);
  if (!hasAppointmentAccess(user.role_name, user.user_id, appt)) throw new AppError('Prescription not found', 404);

  const maxVersion = db
    .findAll('prescription_versions')
    .filter((v) => Number(v.prescription_id) === Number(prescriptionId))
    .reduce((m, v) => Math.max(m, Number(v.version_number || 0)), 0);

  const nextVersion = maxVersion + 1;
  const row = db.insert('prescription_versions', {
    prescription_id: Number(prescriptionId),
    version_number: nextVersion,
    prescription_status_id: getPrescriptionStatusId(payload.prescription_status_name),
    dosage: payload.dosage,
    frequency: payload.frequency,
    duration_days: payload.duration_days ?? null,
    instructions: payload.instructions ?? null,
    created_by_user_id: user.user_id,
    created_at: db.now(),
  });

  db.update('prescriptions', prescriptionId, { current_version_number: nextVersion, updated_at: db.now() });
  return { prescription_version_id: row.prescription_version_id, version_number: nextVersion };
}

async function getLatestPrescription(user, prescriptionId) {
  const p = db.findById('prescriptions', prescriptionId);
  if (!p) throw new AppError('Prescription not found', 404);
  const appt = db.findById('appointments', p.appointment_id);
  if (!hasAppointmentAccess(user.role_name, user.user_id, appt)) throw new AppError('Prescription not found', 404);

  const versions = db.findAll('prescription_versions').filter((v) => Number(v.prescription_id) === Number(prescriptionId));
  if (!versions.length) throw new AppError('Prescription not found', 404);
  const latest = versions.sort((a, b) => Number(b.version_number) - Number(a.version_number))[0];
  const status = db.findById('prescription_statuses', latest.prescription_status_id);

  return {
    prescription_id: p.prescription_id,
    appointment_id: p.appointment_id,
    medication_name: p.medication_name,
    version_number: latest.version_number,
    prescription_status_name: status?.status_name || null,
    dosage: latest.dosage,
    frequency: latest.frequency,
    duration_days: latest.duration_days,
    instructions: latest.instructions,
    created_at: latest.created_at,
    created_by_user_id: latest.created_by_user_id,
  };
}

async function getPrescriptionHistory(user, prescriptionId) {
  const p = db.findById('prescriptions', prescriptionId);
  if (!p) throw new AppError('Prescription not found', 404);
  const appt = db.findById('appointments', p.appointment_id);
  if (!hasAppointmentAccess(user.role_name, user.user_id, appt)) throw new AppError('Prescription not found', 404);

  const statuses = db.findAll('prescription_statuses');
  const rows = db
    .findAll('prescription_versions')
    .filter((v) => Number(v.prescription_id) === Number(prescriptionId))
    .sort((a, b) => Number(a.version_number) - Number(b.version_number))
    .map((v) => ({
      prescription_version_id: v.prescription_version_id,
      version_number: v.version_number,
      prescription_status_name: statuses.find((s) => Number(s.status_id) === Number(v.prescription_status_id))?.status_name || null,
      dosage: v.dosage,
      frequency: v.frequency,
      duration_days: v.duration_days,
      instructions: v.instructions,
      created_at: v.created_at,
      created_by_user_id: v.created_by_user_id,
    }));

  if (!rows.length) throw new AppError('Prescription not found', 404);
  return rows;
}

module.exports = { createBasePrescription, addPrescriptionVersion, getLatestPrescription, getPrescriptionHistory };

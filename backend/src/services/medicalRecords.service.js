const { AppError } = require('../utils/AppError');
const db = require('../database/jsonDB');

function getMedicalRecordTypeId(recordTypeName) {
  const t = db.findAll('medical_record_types').find((r) => String(r.record_type_name).toLowerCase() === String(recordTypeName).toLowerCase());
  if (!t) throw new AppError(`Invalid record_type_name: ${recordTypeName}`, 400);
  return t.record_type_id;
}

async function createMedicalRecord(user, payload) {
  if (!payload?.patient_user_id || !payload?.record_type_name || !payload?.record_content) {
    throw new AppError('patient_user_id, record_type_name, and record_content are required', 400);
  }
  if (!['Doctor', 'Admin'].includes(user.role_name)) throw new AppError('Forbidden', 403);

  if (user.role_name === 'Doctor') {
    const hasAccess = db
      .findAll('appointments')
      .some((a) => Number(a.patient_user_id) === Number(payload.patient_user_id) && Number(a.doctor_id) === Number(user.user_id) && (!payload.appointment_id || Number(a.appointment_id) === Number(payload.appointment_id)));
    if (!hasAccess) throw new AppError('Forbidden', 403);
  }

  const row = db.insert('medical_records', {
    patient_user_id: Number(payload.patient_user_id),
    appointment_id: payload.appointment_id ? Number(payload.appointment_id) : null,
    record_type_id: getMedicalRecordTypeId(payload.record_type_name),
    record_title: payload.record_title || null,
    record_content: payload.record_content,
    created_by_user_id: user.user_id,
    recorded_at: db.now(),
    updated_at: null,
  });

  return { medical_record_id: row.medical_record_id };
}

async function getPatientMedicalRecords(user, patientUserId) {
  if (!patientUserId) throw new AppError('patientUserId is required', 400);

  if (user.role_name === 'Patient' && Number(patientUserId) !== Number(user.user_id)) throw new AppError('Forbidden', 403);

  let canAccess = true;
  if (user.role_name === 'Doctor') {
    canAccess = db
      .findAll('appointments')
      .some((a) => Number(a.patient_user_id) === Number(patientUserId) && Number(a.doctor_id) === Number(user.user_id));
  }
  if (!canAccess) throw new AppError('Forbidden', 403);

  const types = db.findAll('medical_record_types');
  return db
    .findAll('medical_records')
    .filter((mr) => Number(mr.patient_user_id) === Number(patientUserId))
    .map((mr) => ({
      medical_record_id: mr.medical_record_id,
      patient_user_id: mr.patient_user_id,
      appointment_id: mr.appointment_id,
      record_type_name: types.find((t) => Number(t.record_type_id) === Number(mr.record_type_id))?.record_type_name || null,
      record_title: mr.record_title,
      record_content: mr.record_content,
      recorded_at: mr.recorded_at,
      updated_at: mr.updated_at,
    }))
    .sort((a, b) => String(b.recorded_at || '').localeCompare(String(a.recorded_at || '')))
    .slice(0, 200);
}

module.exports = { createMedicalRecord, getPatientMedicalRecords };

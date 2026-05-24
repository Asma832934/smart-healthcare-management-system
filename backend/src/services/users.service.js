const { AppError } = require('../utils/AppError');
const db = require('../database/jsonDB');

function pick(obj, keys) {
  const out = {};
  for (const k of keys) if (Object.prototype.hasOwnProperty.call(obj, k)) out[k] = obj[k];
  return out;
}

async function getMe({ user_id, role_name }) {
  const user = db.findById('users', user_id);
  const role = user ? db.findById('roles', user.role_id) : null;
  if (!user || !role || role.role_name !== role_name) throw new AppError('User not found', 404);

  const base = {
    user_id: user.user_id,
    email: user.email,
    username: user.username,
    is_active: user.is_active,
    last_login_at: user.last_login_at,
    created_at: user.created_at,
    updated_at: user.updated_at,
    role_id: role.role_id,
    role_name: role.role_name,
  };

  if (role_name === 'Patient') {
    const pp = db.findAll('patient_profiles').find((r) => Number(r.patient_user_id) === Number(user_id)) || null;
    return { ...base, patient_profile: pp };
  }

  if (role_name === 'Doctor') {
    const dp = db.findAll('doctor_profiles').find((r) => Number(r.doctor_id) === Number(user_id)) || null;
    const sp = dp ? db.findById('medical_specializations', dp.specialization_id) : null;
    return { ...base, doctor_profile: dp ? { ...dp, specialization_name: sp?.specialization_name || null } : null };
  }

  return base;
}

async function updateMe({ user_id, role_name }, payload) {
  const updateUserFields = pick(payload, ['email', 'username', 'is_active']);
  if (Object.keys(updateUserFields).length) {
    const user = db.findById('users', user_id);
    if (!user) throw new AppError('User not found', 404);
    const safe = { ...updateUserFields };
    if (role_name !== 'Admin') delete safe.is_active;
    db.update('users', user_id, { ...safe, updated_at: db.now() });
  }

  if (role_name === 'Patient') {
    const patientFields = pick(payload, [
      'mrn', 'first_name', 'last_name', 'date_of_birth', 'gender', 'phone_number',
      'emergency_contact_name', 'emergency_contact_phone', 'address_line1', 'address_line2',
      'city', 'state_province', 'postal_code', 'country',
    ]);
    if (Object.keys(patientFields).length) {
      const current = db.findAll('patient_profiles').find((r) => Number(r.patient_user_id) === Number(user_id));
      if (current) db.update('patient_profiles', user_id, { ...patientFields, updated_at: db.now() });
    }
  }

  if (role_name === 'Doctor') {
    const doctorFields = pick(payload, ['license_number', 'specialization_id', 'first_name', 'last_name', 'phone_number', 'bio']);
    if (Object.keys(doctorFields).length) {
      const current = db.findAll('doctor_profiles').find((r) => Number(r.doctor_id) === Number(user_id));
      if (current) db.update('doctor_profiles', user_id, { ...doctorFields, updated_at: db.now() });
    }
  }

  return getMe({ user_id, role_name });
}

module.exports = { getMe, updateMe };

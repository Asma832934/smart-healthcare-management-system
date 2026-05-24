const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { env } = require('../../config/env');
const { AppError } = require('../utils/AppError');
const db = require('../database/jsonDB');

function signToken({ user_id, role_id, role_name }) {
  return jwt.sign({ user_id, role_id, role_name }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

function getRoleByName(roleName) {
  return db.findAll('roles').find((r) => String(r.role_name).toLowerCase() === String(roleName).toLowerCase()) || null;
}

async function register({ email, username, password, role_name, profile }) {
  if (!email || !password || !role_name) throw new AppError('email, password, role_name are required', 400);

  const role = getRoleByName(role_name);
  if (!role) throw new AppError(`Invalid role: ${role_name}`, 400);

  const existing = db.findAll('users').find((u) => String(u.email).toLowerCase() === String(email).toLowerCase());
  if (existing) throw new AppError('Duplicate entry', 409);

  const passwordHash = await bcrypt.hash(password, 12);
  const user = db.insert('users', {
    role_id: role.role_id,
    email,
    username: username || null,
    password_hash: passwordHash,
    is_active: 1,
    last_login_at: null,
    created_at: db.now(),
    updated_at: db.now(),
  });

  if (role.role_name === 'Patient') {
    const requiredFields = ['mrn', 'first_name', 'last_name'];
    for (const f of requiredFields) if (!profile?.[f]) throw new AppError(`Missing patient profile field: ${f}`, 400);
    db.insert('patient_profiles', {
      patient_user_id: user.user_id,
      mrn: profile.mrn,
      first_name: profile.first_name,
      last_name: profile.last_name,
      date_of_birth: profile.date_of_birth || null,
      gender: profile.gender || null,
      phone_number: profile.phone_number || null,
      emergency_contact_name: profile.emergency_contact_name || null,
      emergency_contact_phone: profile.emergency_contact_phone || null,
      address_line1: profile.address_line1 || null,
      address_line2: profile.address_line2 || null,
      city: profile.city || null,
      state_province: profile.state_province || null,
      postal_code: profile.postal_code || null,
      country: profile.country || null,
      created_at: db.now(),
      updated_at: db.now(),
    });
  } else if (role.role_name === 'Doctor') {
    const requiredFields = ['license_number', 'first_name', 'last_name'];
    for (const f of requiredFields) if (!profile?.[f]) throw new AppError(`Missing doctor profile field: ${f}`, 400);

    let specialization_id = profile?.specialization_id || null;
    if (!specialization_id && profile?.specialization_name) {
      const sp = db.findAll('medical_specializations').find((s) => String(s.specialization_name).toLowerCase() === String(profile.specialization_name).toLowerCase());
      specialization_id = sp ? sp.specialization_id : null;
    }

    db.insert('doctor_profiles', {
      doctor_id: user.user_id,
      license_number: profile.license_number,
      specialization_id,
      first_name: profile.first_name,
      last_name: profile.last_name,
      phone_number: profile.phone_number || null,
      bio: profile.bio || null,
      created_at: db.now(),
      updated_at: db.now(),
    });
  }

  return signToken({ user_id: user.user_id, role_id: role.role_id, role_name: role.role_name });
}

async function login({ email, password }) {
  console.log('[auth.login] incoming email:', email);
  if (!email || !password) throw new AppError('email and password are required', 400);

  const users = db.findAll('users');
  const roles = db.findAll('roles');
  const user = users.find((u) => String(u.email).toLowerCase() === String(email).toLowerCase()) || null;
  const role = user ? roles.find((r) => Number(r.role_id) === Number(user.role_id)) : null;

  console.log('[auth.login] user fetched from DB:', user ? { user_id: user.user_id, email: user.email, role_id: user.role_id } : null);

  if (!user || !role) throw new AppError('Invalid email or password', 401);
  if (!user.password_hash || typeof user.password_hash !== 'string') throw new AppError('Invalid account credentials', 500);
  if (!user.is_active) throw new AppError('Account is inactive', 403);

  let passwordMatched = false;
  try {
    passwordMatched = await bcrypt.compare(password, user.password_hash);
    console.log('[auth.login] password match result:', passwordMatched);
  } catch (err) {
    console.error('[auth.login] bcrypt compare failed:', err);
    throw new AppError('Password verification failed', 500);
  }

  if (!passwordMatched) throw new AppError('Invalid email or password', 401);

  try {
    return signToken({ user_id: user.user_id, role_id: role.role_id, role_name: role.role_name });
  } catch (err) {
    console.error('[auth.login] JWT generation failed:', err);
    throw new AppError('Token generation failed', 500);
  }
}

module.exports = { register, login };

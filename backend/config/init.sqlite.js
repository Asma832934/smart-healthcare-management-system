const { pool } = require('./db');

async function createTables() {
  await pool.execute(`
    CREATE TABLE IF NOT EXISTS roles (
      role_id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_name TEXT NOT NULL UNIQUE
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS users (
      user_id INTEGER PRIMARY KEY AUTOINCREMENT,
      role_id INTEGER NOT NULL,
      email TEXT NOT NULL UNIQUE,
      username TEXT,
      password_hash TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      last_login_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (role_id) REFERENCES roles(role_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS medical_specializations (
      specialization_id INTEGER PRIMARY KEY AUTOINCREMENT,
      specialization_name TEXT NOT NULL UNIQUE
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS patient_profiles (
      patient_user_id INTEGER PRIMARY KEY,
      mrn TEXT NOT NULL UNIQUE,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      date_of_birth TEXT,
      gender TEXT,
      phone_number TEXT,
      emergency_contact_name TEXT,
      emergency_contact_phone TEXT,
      address_line1 TEXT,
      address_line2 TEXT,
      city TEXT,
      state_province TEXT,
      postal_code TEXT,
      country TEXT,
      FOREIGN KEY (patient_user_id) REFERENCES users(user_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS doctor_profiles (
      doctor_id INTEGER PRIMARY KEY,
      license_number TEXT NOT NULL UNIQUE,
      specialization_id INTEGER,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone_number TEXT,
      bio TEXT,
      FOREIGN KEY (doctor_id) REFERENCES users(user_id),
      FOREIGN KEY (specialization_id) REFERENCES medical_specializations(specialization_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS appointment_statuses (
      status_id INTEGER PRIMARY KEY AUTOINCREMENT,
      status_name TEXT NOT NULL UNIQUE
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS appointments (
      appointment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_user_id INTEGER NOT NULL,
      doctor_id INTEGER NOT NULL,
      status_id INTEGER NOT NULL,
      scheduled_start TEXT NOT NULL,
      scheduled_end TEXT NOT NULL,
      reason TEXT,
      notes TEXT,
      created_by_user_id INTEGER NOT NULL,
      status_changed_at TEXT,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_user_id) REFERENCES users(user_id),
      FOREIGN KEY (doctor_id) REFERENCES users(user_id),
      FOREIGN KEY (status_id) REFERENCES appointment_statuses(status_id),
      FOREIGN KEY (created_by_user_id) REFERENCES users(user_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS prescription_statuses (
      status_id INTEGER PRIMARY KEY AUTOINCREMENT,
      status_name TEXT NOT NULL UNIQUE
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS prescriptions (
      prescription_id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL,
      medication_name TEXT NOT NULL,
      current_version_number INTEGER NOT NULL DEFAULT 1,
      UNIQUE (appointment_id, medication_name),
      FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS prescription_versions (
      prescription_version_id INTEGER PRIMARY KEY AUTOINCREMENT,
      prescription_id INTEGER NOT NULL,
      version_number INTEGER NOT NULL,
      prescription_status_id INTEGER NOT NULL,
      dosage TEXT NOT NULL,
      frequency TEXT NOT NULL,
      duration_days INTEGER,
      instructions TEXT,
      created_by_user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      UNIQUE (prescription_id, version_number),
      FOREIGN KEY (prescription_id) REFERENCES prescriptions(prescription_id),
      FOREIGN KEY (prescription_status_id) REFERENCES prescription_statuses(status_id),
      FOREIGN KEY (created_by_user_id) REFERENCES users(user_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS billing_statuses (
      status_id INTEGER PRIMARY KEY AUTOINCREMENT,
      status_name TEXT NOT NULL UNIQUE
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS billing_invoices (
      invoice_id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_user_id INTEGER NOT NULL,
      appointment_id INTEGER NOT NULL,
      billing_status_id INTEGER NOT NULL,
      currency_code TEXT NOT NULL DEFAULT 'USD',
      issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      due_at TEXT,
      paid_at TEXT,
      notes TEXT,
      created_by_user_id INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_user_id) REFERENCES users(user_id),
      FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id),
      FOREIGN KEY (billing_status_id) REFERENCES billing_statuses(status_id),
      FOREIGN KEY (created_by_user_id) REFERENCES users(user_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS billing_line_items (
      line_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_id INTEGER NOT NULL,
      item_code TEXT,
      description TEXT NOT NULL,
      quantity REAL NOT NULL,
      unit_price REAL NOT NULL,
      tax_amount REAL NOT NULL DEFAULT 0,
      line_total_amount REAL NOT NULL,
      FOREIGN KEY (invoice_id) REFERENCES billing_invoices(invoice_id)
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS medical_record_types (
      record_type_id INTEGER PRIMARY KEY AUTOINCREMENT,
      record_type_name TEXT NOT NULL UNIQUE
    )
  `);

  await pool.execute(`
    CREATE TABLE IF NOT EXISTS medical_records (
      medical_record_id INTEGER PRIMARY KEY AUTOINCREMENT,
      patient_user_id INTEGER NOT NULL,
      appointment_id INTEGER,
      record_type_id INTEGER NOT NULL,
      record_title TEXT,
      record_content TEXT NOT NULL,
      created_by_user_id INTEGER NOT NULL,
      recorded_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (patient_user_id) REFERENCES users(user_id),
      FOREIGN KEY (appointment_id) REFERENCES appointments(appointment_id),
      FOREIGN KEY (record_type_id) REFERENCES medical_record_types(record_type_id),
      FOREIGN KEY (created_by_user_id) REFERENCES users(user_id)
    )
  `);
}

async function seedIfEmpty() {
  const [roleCountRows] = await pool.execute(`SELECT COUNT(*) AS count FROM roles`);
  if (Number(roleCountRows[0]?.count || 0) === 0) {
    await pool.execute(`INSERT INTO roles (role_name) VALUES (?), (?), (?)`, ['Patient', 'Doctor', 'Admin']);
  }

  const [apptStatusCountRows] = await pool.execute(`SELECT COUNT(*) AS count FROM appointment_statuses`);
  if (Number(apptStatusCountRows[0]?.count || 0) === 0) {
    await pool.execute(
      `INSERT INTO appointment_statuses (status_name) VALUES (?), (?), (?)`,
      ['pending', 'confirmed', 'cancelled']
    );
  }

  const [rxStatusCountRows] = await pool.execute(`SELECT COUNT(*) AS count FROM prescription_statuses`);
  if (Number(rxStatusCountRows[0]?.count || 0) === 0) {
    await pool.execute(
      `INSERT INTO prescription_statuses (status_name) VALUES (?), (?)`,
      ['active', 'completed']
    );
  }
}

async function initSqlite() {
  await createTables();
  await seedIfEmpty();
}

module.exports = { initSqlite };

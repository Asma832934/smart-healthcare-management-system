const fs = require('fs');
const path = require('path');

const DB_DIR = path.resolve(__dirname, '..', '..', 'database');

const TABLES = [
  'users',
  'roles',
  'patient_profiles',
  'doctor_profiles',
  'medical_specializations',
  'appointment_statuses',
  'appointments',
  'prescription_statuses',
  'prescriptions',
  'prescription_versions',
  'billing_statuses',
  'billing_invoices',
  'billing_line_items',
  'medical_record_types',
  'medical_records',
];

const ID_COLUMNS = {
  users: 'user_id',
  roles: 'role_id',
  patient_profiles: 'patient_user_id',
  doctor_profiles: 'doctor_id',
  medical_specializations: 'specialization_id',
  appointment_statuses: 'status_id',
  appointments: 'appointment_id',
  prescription_statuses: 'status_id',
  prescriptions: 'prescription_id',
  prescription_versions: 'prescription_version_id',
  billing_statuses: 'status_id',
  billing_invoices: 'invoice_id',
  billing_line_items: 'line_item_id',
  medical_record_types: 'record_type_id',
  medical_records: 'medical_record_id',
};

function now() {
  return new Date().toISOString().replace('T', ' ').slice(0, 19);
}

function filePathFor(table) {
  if (!TABLES.includes(table)) throw new Error(`Unknown table: ${table}`);
  return path.join(DB_DIR, `${table}.json`);
}

function readRaw(table) {
  const text = fs.readFileSync(filePathFor(table), 'utf8');
  try {
    const parsed = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTable(table, rows) {
  fs.writeFileSync(filePathFor(table), JSON.stringify(rows, null, 2), 'utf8');
}

function ensureSeedData() {
  if (!readRaw('roles').length) {
    writeTable('roles', [
      { role_id: 1, role_name: 'Patient', description: 'Patient', created_at: now() },
      { role_id: 2, role_name: 'Doctor', description: 'Doctor', created_at: now() },
      { role_id: 3, role_name: 'Admin', description: 'Admin', created_at: now() },
    ]);
  }

  if (!readRaw('appointment_statuses').length) {
    writeTable('appointment_statuses', [
      { status_id: 1, status_name: 'pending' },
      { status_id: 2, status_name: 'confirmed' },
      { status_id: 3, status_name: 'completed' },
      { status_id: 4, status_name: 'cancelled' },
    ]);
  }

  if (!readRaw('prescription_statuses').length) {
    writeTable('prescription_statuses', [
      { status_id: 1, status_name: 'active' },
      { status_id: 2, status_name: 'stopped' },
      { status_id: 3, status_name: 'completed' },
    ]);
  }

  if (!readRaw('billing_statuses').length) {
    writeTable('billing_statuses', [
      { status_id: 1, status_name: 'unpaid' },
      { status_id: 2, status_name: 'paid' },
      { status_id: 3, status_name: 'cancelled' },
      { status_id: 4, status_name: 'partial' },
    ]);
  }

  if (!readRaw('medical_record_types').length) {
    writeTable('medical_record_types', [
      { record_type_id: 1, record_type_name: 'general' },
      { record_type_id: 2, record_type_name: 'lab' },
      { record_type_id: 3, record_type_name: 'diagnosis' },
    ]);
  }
}

function ensureDbFiles() {
  if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });
  for (const table of TABLES) {
    const filePath = filePathFor(table);
    if (!fs.existsSync(filePath)) fs.writeFileSync(filePath, '[]', 'utf8');
  }
  ensureSeedData();
}

function readTable(table) {
  ensureDbFiles();
  return readRaw(table);
}

function findAll(table) {
  return readTable(table);
}

function findById(table, id) {
  const idCol = ID_COLUMNS[table];
  return readTable(table).find((row) => Number(row[idCol]) === Number(id)) || null;
}

function insert(table, data) {
  const idCol = ID_COLUMNS[table];
  const rows = readTable(table);
  const nextId =
    idCol && !Object.prototype.hasOwnProperty.call(data, idCol)
      ? rows.reduce((max, r) => Math.max(max, Number(r[idCol] || 0)), 0) + 1
      : null;

  const row = { ...data, ...(nextId ? { [idCol]: nextId } : {}) };
  rows.push(row);
  writeTable(table, rows);
  return row;
}

function update(table, id, data) {
  const idCol = ID_COLUMNS[table];
  const rows = readTable(table);
  const idx = rows.findIndex((row) => Number(row[idCol]) === Number(id));
  if (idx === -1) return null;
  rows[idx] = { ...rows[idx], ...data };
  writeTable(table, rows);
  return rows[idx];
}

function remove(table, id) {
  const idCol = ID_COLUMNS[table];
  const rows = readTable(table);
  const idx = rows.findIndex((row) => Number(row[idCol]) === Number(id));
  if (idx === -1) return false;
  rows.splice(idx, 1);
  writeTable(table, rows);
  return true;
}

module.exports = {
  now,
  findAll,
  findById,
  insert,
  update,
  delete: remove,
  readTable,
  writeTable,
  ID_COLUMNS,
};

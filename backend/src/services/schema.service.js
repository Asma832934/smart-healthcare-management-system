const db = require('../database/jsonDB');

async function getFirstExistingColumn(tableName, columnCandidates) {
  if (!Array.isArray(columnCandidates) || columnCandidates.length === 0) {
    throw new Error('columnCandidates must be a non-empty array');
  }

  if (tableName === 'appointments' || tableName === 'doctor_profiles') {
    if (columnCandidates.includes('doctor_id')) return 'doctor_id';
  }

  const rows = db.findAll(tableName);
  const keys = new Set(rows.flatMap((r) => Object.keys(r || {})));
  for (const c of columnCandidates) if (keys.has(c)) return c;
  return columnCandidates[0] || null;
}

async function hasColumn(tableName, columnName) {
  const col = await getFirstExistingColumn(tableName, [columnName]);
  return col === columnName;
}

module.exports = { getFirstExistingColumn, hasColumn };

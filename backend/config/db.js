const jsonDB = require('../src/database/jsonDB');

// Minimal pool compatibility shim. Services now use jsonDB directly,
// but controllers import services that still expect pool existence.
async function execute() {
  throw new Error('SQL execute is not supported in JSON DB mode');
}

async function query() {
  throw new Error('SQL query is not supported in JSON DB mode');
}

async function getConnection() {
  return {
    async beginTransaction() {},
    async commit() {},
    async rollback() {},
    async execute() {
      throw new Error('SQL execute is not supported in JSON DB mode');
    },
    async query() {
      throw new Error('SQL query is not supported in JSON DB mode');
    },
    release() {},
  };
}

const pool = { execute, query, getConnection, jsonDB };

module.exports = { pool };

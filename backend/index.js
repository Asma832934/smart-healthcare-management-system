const app = require('./app');
const { env } = require('./src/config/env');
const jsonDB = require('./src/database/jsonDB');

async function start() {
  // Ensure JSON database files are initialized on startup.
  jsonDB.findAll('roles');

  app.listen(env.PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Smart Healthcare backend listening on port ${env.PORT}`);
  });
}

start().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('Failed to start backend:', err);
  process.exit(1);
});

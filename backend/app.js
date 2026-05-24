const express = require('express');
const cors = require('cors');
const { env } = require('./config/env');

const authRoutes = require('./src/routes/auth.routes');
const usersRoutes = require('./src/routes/users.routes');
const appointmentsRoutes = require('./src/routes/appointments.routes');
const prescriptionsRoutes = require('./src/routes/prescriptions.routes');
const billingRoutes = require('./src/routes/billing.routes');
const medicalRecordsRoutes = require('./src/routes/medicalRecords.routes');
const healthRoutes = require('./src/routes/health.routes');

const { notFoundHandler, errorHandler } = require('./src/middleware/error.middleware');

const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN,
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

app.get('/health', (req, res) => {
  res.json({ ok: true });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', usersRoutes);
app.use('/api/v1/appointments', appointmentsRoutes);
app.use('/api/v1/prescriptions', prescriptionsRoutes);
app.use('/api/v1/billing', billingRoutes);
app.use('/api/v1/medical-records', medicalRecordsRoutes);
app.use('/api/v1/health', healthRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;

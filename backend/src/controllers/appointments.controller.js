const appointmentsService = require('../services/appointments.service');

async function createAppointment(req, res) {
  const data = await appointmentsService.createAppointment(req.user, req.body || {});
  res.status(201).json({ success: true, ...data });
}

async function getAppointments(req, res) {
  const data = await appointmentsService.getAppointments(req.user);
  res.json({ success: true, data });
}

async function updateAppointmentStatus(req, res) {
  const { appointmentId } = req.params;
  const data = await appointmentsService.updateAppointmentStatus(req.user, appointmentId, req.body || {});
  res.json({ success: true, data });
}

module.exports = { createAppointment, getAppointments, updateAppointmentStatus };


const usersService = require('../services/users.service');

async function getMe(req, res) {
  const data = await usersService.getMe(req.user);
  res.json({ success: true, data });
}

async function updateMe(req, res) {
  const data = await usersService.updateMe(req.user, req.body || {});
  res.json({ success: true, data });
}

module.exports = { getMe, updateMe };


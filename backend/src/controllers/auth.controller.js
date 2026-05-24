const { AppError } = require('../utils/AppError');
const authService = require('../services/auth.service');

async function register(req, res) {
  const { email, username, password, role_name, profile } = req.body || {};

  if (!email || !password || !role_name) {
    throw new AppError('email, password, role_name are required', 400);
  }

  const token = await authService.register({
    email,
    username,
    password,
    role_name,
    profile,
  });

  res.status(201).json({ success: true, token });
}

async function login(req, res) {
  const { email, password } = req.body || {};
  const token = await authService.login({ email, password });
  res.json({ success: true, token });
}

module.exports = { register, login };


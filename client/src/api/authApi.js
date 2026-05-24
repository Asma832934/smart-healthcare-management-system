import { httpClient } from './httpClient';

export function login({ email, password }) {
  return httpClient.post('/auth/login', { email, password }).then((r) => r.data);
}

export function register({ email, username, password, role_name, profile }) {
  return httpClient.post('/auth/register', { email, username, password, role_name, profile }).then((r) => r.data);
}


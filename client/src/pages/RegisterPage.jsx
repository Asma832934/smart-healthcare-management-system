import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../api/authApi.js';
import RoleSelect from '../components/ui/RoleSelect.jsx';

export default function RegisterPage() {
  const navigate = useNavigate();

  const [role_name, setRoleName] = useState('Patient');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Patient fields
  const [mrn, setMrn] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState('');

  // Doctor fields
  const [licenseNumber, setLicenseNumber] = useState('');
  const [specializationName, setSpecializationName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const profile = useMemo(() => {
    if (role_name === 'Patient') {
      return {
        mrn,
        first_name: firstName,
        last_name: lastName,
        date_of_birth: dateOfBirth || null,
        gender: gender || null,
      };
    }
    return {
      license_number: licenseNumber,
      first_name: firstName,
      last_name: lastName,
      specialization_name: specializationName || null,
    };
  }, [role_name, mrn, firstName, lastName, dateOfBirth, gender, licenseNumber, specializationName]);

  const canSubmit = useMemo(() => {
    if (!email.trim() || !password.trim()) return false;
    if (!profile.first_name || !profile.last_name) return false;
    if (role_name === 'Patient') return Boolean(profile.mrn);
    if (role_name === 'Doctor') return Boolean(profile.license_number);
    return true;
  }, [email, password, profile, role_name]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit || loading) return;
    setLoading(true);
    setError('');
    try {
      await register({
        email,
        username: username || null,
        password,
        role_name,
        profile,
      });
      navigate('/login', { state: { message: 'Registration successful' } });
    } catch (err) {
      setError(err?.response?.data?.message || 'Register failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <div className="card authCard">
        <h1 className="pageTitle">Create account</h1>
        {error ? <div className="errorBox">{error}</div> : null}
        <form onSubmit={handleSubmit} className="form">
          <label className="label">
            Role
            <RoleSelect value={role_name} onChange={setRoleName} />
          </label>
          <label className="label">
            Email
            <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} type="email" required />
          </label>
          <label className="label">
            Username (optional)
            <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} type="text" />
          </label>
          <label className="label">
            Password
            <input
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              required
            />
          </label>

          <div className="divider" />

          <label className="label">
            First name
            <input className="input" value={firstName} onChange={(e) => setFirstName(e.target.value)} type="text" />
          </label>
          <label className="label">
            Last name
            <input className="input" value={lastName} onChange={(e) => setLastName(e.target.value)} type="text" />
          </label>

          {role_name === 'Patient' ? (
            <>
              <label className="label">
                MRN
                <input className="input" value={mrn} onChange={(e) => setMrn(e.target.value)} type="text" required />
              </label>
              <label className="label">
                Date of birth (optional)
                <input className="input" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} type="date" />
              </label>
              <label className="label">
                Gender (optional)
                <input className="input" value={gender} onChange={(e) => setGender(e.target.value)} type="text" />
              </label>
            </>
          ) : null}

          {role_name === 'Doctor' ? (
            <>
              <label className="label">
                License number
                <input
                  className="input"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  type="text"
                  required
                />
              </label>
              <label className="label">
                Specialization name (must exist in DB, optional)
                <input
                  className="input"
                  value={specializationName}
                  onChange={(e) => setSpecializationName(e.target.value)}
                  type="text"
                />
              </label>
            </>
          ) : null}

          <button className="btn btnPrimary" type="submit" disabled={!canSubmit || loading}>
            {loading ? 'Creating...' : 'Create account'}
          </button>
        </form>
        <div className="authLinkWrap">
          <span className="hint">Already have an account?</span>{' '}
          <Link className="authLink" to="/login">
            Login
          </Link>
        </div>
      </div>
    </div>
  );
}

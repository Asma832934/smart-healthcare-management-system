import React from 'react';
import { Link, NavLink } from 'react-router-dom';

export default function Navbar({ role, onLogout }) {
  return (
    <header className="navbar">
      <div className="navbarInner">
        <div className="brand">
          <div className="brandTitle">Smart Healthcare</div>
          <div className="brandSubtitle">Management System</div>
        </div>

        <nav className="navLinks">
          <NavLink to="/dashboard/Patient" className={({ isActive }) => (isActive ? 'navLink active' : 'navLink')}>
            Patient
          </NavLink>
          <NavLink to="/dashboard/Doctor" className={({ isActive }) => (isActive ? 'navLink active' : 'navLink')}>
            Doctor
          </NavLink>
          <NavLink to="/dashboard/Admin" className={({ isActive }) => (isActive ? 'navLink active' : 'navLink')}>
            Admin
          </NavLink>
        </nav>

        <div className="navRight">
          <div className="rolePill">{role ? `Role: ${role}` : 'Not signed in'}</div>
          {onLogout ? (
            <button className="btn btnSecondary" type="button" onClick={onLogout}>
              Logout
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
}


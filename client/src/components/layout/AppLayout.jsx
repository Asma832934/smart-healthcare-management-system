import React, { useContext } from 'react';
import { AuthContext } from '../../auth/AuthProvider.jsx';
import Navbar from './Navbar.jsx';

export default function Layout({ children }) {
  const { user, logout } = useContext(AuthContext);

  return (
    <div className="appShell">
      <Navbar role={user?.role_name} onLogout={logout} />
      <main className="appMain">{children}</main>
    </div>
  );
}


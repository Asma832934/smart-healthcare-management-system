import React, { useContext } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthContext } from '../auth/AuthProvider.jsx';

import PatientDashboard from '../pages/PatientDashboard.jsx';
import DoctorDashboard from '../pages/DoctorDashboard.jsx';
import AdminDashboard from '../pages/AdminDashboard.jsx';

export default function DashboardRouter() {
  const { user } = useContext(AuthContext);
  const role = user?.role_name;

  return (
    <Routes>
      <Route index element={<Navigate to={role || 'Patient'} replace />} />
      <Route path="Patient" element={<PatientDashboard />} />
      <Route path="Doctor" element={<DoctorDashboard />} />
      <Route path="Admin" element={<AdminDashboard />} />
      <Route path="*" element={<Navigate to={role || 'Patient'} replace />} />
    </Routes>
  );
}

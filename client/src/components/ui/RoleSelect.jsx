import React from 'react';

export default function RoleSelect({ value, onChange }) {
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="Patient">Patient</option>
      <option value="Doctor">Doctor</option>
      <option value="Admin">Admin</option>
    </select>
  );
}


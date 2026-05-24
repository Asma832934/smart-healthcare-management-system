import React from 'react';

export default function ErrorBox({ message }) {
  if (!message) return null;
  return <div className="errorBox">{message}</div>;
}


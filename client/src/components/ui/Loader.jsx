import React from 'react';

export default function Loader({ text }) {
  return (
    <div className="hint" role="status" aria-live="polite">
      {text || 'Loading...'}
    </div>
  );
}


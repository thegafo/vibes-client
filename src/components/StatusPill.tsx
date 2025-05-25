import React from 'react';
import './StatusPill.css'; // Create this CSS file

interface StatusPillProps {
  status: 'pending' | 'done' | 'failed';
}

const StatusPill: React.FC<StatusPillProps> = ({ status }) => {
  const statusText = status.charAt(0).toUpperCase() + status.slice(1);
  return (
    <span className={`status-pill status-${status}`}>
      {statusText}
    </span>
  );
};
export default StatusPill;

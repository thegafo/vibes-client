import React from 'react';
import { useHistory } from 'react-router-dom';
import './BrandBadge.css';

interface BrandBadgeProps {
  variant?: 'brand' | 'backToNew';
  onClick?: () => void; // Allow parent to override click for specific variants
}

const BrandBadge: React.FC<BrandBadgeProps> = ({ variant = 'brand', onClick }) => {
  const history = useHistory();
  const text = variant === 'backToNew' ? '← New prompt' : 'VIBES';

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      history.push('/'); // Default behavior
    }
  };

  return (
    <button className="brand-badge" onClick={handleClick}>
      {text}
    </button>
  );
};
export default BrandBadge;

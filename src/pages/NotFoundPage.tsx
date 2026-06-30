import React from 'react';
import { Button } from '../components/common/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="text-center py-20 space-y-4">
      <h2 className="text-4xl font-extrabold text-slate-900">404</h2>
      <p className="text-slate-600">The page you are looking for does not exist.</p>
      <Button variant="secondary" onClick={() => window.location.href = '/'}>
        Go Home
      </Button>
    </div>
  );
};

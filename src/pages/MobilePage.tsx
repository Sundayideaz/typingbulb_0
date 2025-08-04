import React from 'react';
import MobileWrapper from '../components/Mobile/MobileWrapper';
import { AuthProvider } from '../contexts/AuthContext';
import { ThemeProvider } from '../contexts/ThemeContext';

const MobilePage: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <MobileWrapper />
      </AuthProvider>
    </ThemeProvider>
  );
};

export default MobilePage;

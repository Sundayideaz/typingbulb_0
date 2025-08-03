import { useState, useEffect } from 'react';

/**
 * Responsive design hook for ModularNetworkView
 * Provides breakpoint detection and mobile-specific behavior
 */
export const useResponsive = () => {
  const [windowSize, setWindowSize] = useState({
    width: typeof window !== 'undefined' ? window.innerWidth : 1200,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Breakpoints
  const isMobile = windowSize.width < 768;
  const isTablet = windowSize.width >= 768 && windowSize.width < 1024;
  const isDesktop = windowSize.width >= 1024;
  
  // Mobile view considerations
  const isMobileView = isMobile;
  const isCompactView = isMobile || isTablet;

  // Panel sizing
  const panelWidth = isMobile ? windowSize.width - 32 : isTablet ? 320 : 384;
  const maxPanelHeight = windowSize.height * 0.6;

  return {
    windowSize,
    isMobile,
    isTablet,
    isDesktop,
    isMobileView,
    isCompactView,
    panelWidth,
    maxPanelHeight,
  };
};

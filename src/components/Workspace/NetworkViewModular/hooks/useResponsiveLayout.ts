// Responsive Layout Hook

import { useState, useEffect, useCallback } from 'react';
import { UseResponsiveLayoutReturn } from '../types/networkView.types';
import { UI_CONSTANTS } from '../utils/constants';
import { getBreakpoint, isMobile, isTablet, isDesktop } from '../utils/helpers';

export const useResponsiveLayout = (): UseResponsiveLayoutReturn => {
  const [screenSize, setScreenSize] = useState<'mobile' | 'tablet' | 'desktop' | 'wide'>('desktop');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('landscape');
  const [viewportSize, setViewportSize] = useState({ width: 0, height: 0 });

  // Update screen size and orientation
  const updateLayout = useCallback(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    setViewportSize({ width, height });
    setScreenSize(getBreakpoint(width));
    setOrientation(width > height ? 'landscape' : 'portrait');
  }, []);

  // Initialize and set up resize listener
  useEffect(() => {
    updateLayout();
    
    const handleResize = () => {
      updateLayout();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [updateLayout]);

  // Derived values
  const isMobileView = isMobile(viewportSize.width);
  const isTabletView = isTablet(viewportSize.width);
  const isDesktopView = isDesktop(viewportSize.width);
  const isWideView = viewportSize.width >= 1440;

  // Panel widths based on screen size
  const panelWidth = {
    controls: isMobileView ? 280 : isTabletView ? 320 : 360,
    ai: isMobileView ? 300 : isTabletView ? 350 : 400,
  };

  return {
    isMobile: isMobileView,
    isTablet: isTabletView,
    isDesktop: isDesktopView,
    isWide: isWideView,
    screenSize,
    orientation,
    viewportSize,
    panelWidth,
  };
};

// Hook for managing panel visibility based on screen size
export const usePanelVisibility = () => {
  const { isMobile, isTablet } = useResponsiveLayout();
  const [forcedVisibility, setForcedVisibility] = useState<{
    controls: boolean | null;
    ai: boolean | null;
  }>({ controls: null, ai: null });

  // Default visibility based on screen size
  const defaultControlsVisible = !isMobile;
  const defaultAIVisible = false; // AI panel is hidden by default

  // Actual visibility (forced visibility overrides default)
  const controlsVisible = forcedVisibility.controls ?? defaultControlsVisible;
  const aiVisible = forcedVisibility.ai ?? defaultAIVisible;

  const toggleControls = useCallback(() => {
    setForcedVisibility(prev => ({
      ...prev,
      controls: prev.controls === null ? !defaultControlsVisible : !prev.controls,
    }));
  }, [defaultControlsVisible]);

  const toggleAI = useCallback(() => {
    setForcedVisibility(prev => ({
      ...prev,
      ai: prev.ai === null ? !defaultAIVisible : !prev.ai,
    }));
  }, [defaultAIVisible]);

  const showControls = useCallback(() => {
    setForcedVisibility(prev => ({ ...prev, controls: true }));
  }, []);

  const hideControls = useCallback(() => {
    setForcedVisibility(prev => ({ ...prev, controls: false }));
  }, []);

  const showAI = useCallback(() => {
    setForcedVisibility(prev => ({ ...prev, ai: true }));
  }, []);

  const hideAI = useCallback(() => {
    setForcedVisibility(prev => ({ ...prev, ai: false }));
  }, []);

  // Reset forced visibility when screen size changes significantly
  useEffect(() => {
    setForcedVisibility({ controls: null, ai: null });
  }, [isMobile, isTablet]);

  return {
    controlsVisible,
    aiVisible,
    toggleControls,
    toggleAI,
    showControls,
    hideControls,
    showAI,
    hideAI,
    isMobile,
    isTablet,
  };
};

// Hook for managing panel widths
export const usePanelWidths = () => {
  const { isMobile, isTablet, isDesktop } = useResponsiveLayout();
  const [widths, setWidths] = useState({
    controls: UI_CONSTANTS.PANEL_SIZES.DEFAULT_WIDTH,
    ai: UI_CONSTANTS.PANEL_SIZES.DEFAULT_WIDTH,
  });

  // Adjust widths based on screen size
  useEffect(() => {
    if (isMobile) {
      setWidths({
        controls: window.innerWidth,
        ai: window.innerWidth,
      });
    } else if (isTablet) {
      setWidths({
        controls: Math.min(UI_CONSTANTS.PANEL_SIZES.DEFAULT_WIDTH, window.innerWidth * 0.4),
        ai: Math.min(UI_CONSTANTS.PANEL_SIZES.DEFAULT_WIDTH, window.innerWidth * 0.4),
      });
    } else {
      // Desktop - use stored or default widths
      setWidths(prev => ({
        controls: Math.max(UI_CONSTANTS.PANEL_SIZES.MIN_WIDTH, prev.controls),
        ai: Math.max(UI_CONSTANTS.PANEL_SIZES.MIN_WIDTH, prev.ai),
      }));
    }
  }, [isMobile, isTablet, isDesktop]);

  const setControlsWidth = useCallback((width: number) => {
    if (!isMobile) {
      const clampedWidth = Math.max(
        UI_CONSTANTS.PANEL_SIZES.MIN_WIDTH,
        Math.min(UI_CONSTANTS.PANEL_SIZES.MAX_WIDTH, width)
      );
      setWidths(prev => ({ ...prev, controls: clampedWidth }));
    }
  }, [isMobile]);

  const setAIWidth = useCallback((width: number) => {
    if (!isMobile) {
      const clampedWidth = Math.max(
        UI_CONSTANTS.PANEL_SIZES.MIN_WIDTH,
        Math.min(UI_CONSTANTS.PANEL_SIZES.MAX_WIDTH, width)
      );
      setWidths(prev => ({ ...prev, ai: clampedWidth }));
    }
  }, [isMobile]);

  return {
    controlsWidth: widths.controls,
    aiWidth: widths.ai,
    setControlsWidth,
    setAIWidth,
    isMobile,
    isTablet,
    isDesktop,
  };
};

// Hook for touch gestures on mobile
export const useTouchGestures = () => {
  const { isMobile } = useResponsiveLayout();
  const [touchStart, setTouchStart] = useState<{ x: number; y: number } | null>(null);
  const [touchEnd, setTouchEnd] = useState<{ x: number; y: number } | null>(null);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (!isMobile) return;
    
    const touch = e.touches[0];
    setTouchStart({ x: touch.clientX, y: touch.clientY });
    setTouchEnd(null);
  }, [isMobile]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isMobile || !touchStart) return;
    
    const touch = e.touches[0];
    setTouchEnd({ x: touch.clientX, y: touch.clientY });
  }, [isMobile, touchStart]);

  const handleTouchEnd = useCallback(() => {
    if (!isMobile || !touchStart || !touchEnd) return;
    
    const deltaX = touchEnd.x - touchStart.x;
    const deltaY = touchEnd.y - touchStart.y;
    const minSwipeDistance = 50;
    
    // Determine swipe direction
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      // Horizontal swipe
      if (Math.abs(deltaX) > minSwipeDistance) {
        return deltaX > 0 ? 'swipe-right' : 'swipe-left';
      }
    } else {
      // Vertical swipe
      if (Math.abs(deltaY) > minSwipeDistance) {
        return deltaY > 0 ? 'swipe-down' : 'swipe-up';
      }
    }
    
    return null;
  }, [isMobile, touchStart, touchEnd]);

  return {
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    isMobile,
  };
};

// Hook for keyboard shortcuts
export const useKeyboardShortcuts = () => {
  const [shortcuts, setShortcuts] = useState<Record<string, () => void>>({});

  const registerShortcut = useCallback((key: string, callback: () => void) => {
    setShortcuts(prev => ({ ...prev, [key]: callback }));
  }, []);

  const unregisterShortcut = useCallback((key: string) => {
    setShortcuts(prev => {
      const newShortcuts = { ...prev };
      delete newShortcuts[key];
      return newShortcuts;
    });
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = `${e.ctrlKey || e.metaKey ? 'cmd+' : ''}${e.shiftKey ? 'shift+' : ''}${e.key.toLowerCase()}`;
      
      if (shortcuts[key]) {
        e.preventDefault();
        shortcuts[key]();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);

  return {
    registerShortcut,
    unregisterShortcut,
  };
};

// Hook for managing focus and accessibility
export const useAccessibility = () => {
  const [focusVisible, setFocusVisible] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // Check for reduced motion preference
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    
    const handleChange = (e: MediaQueryListEvent) => {
      setReducedMotion(e.matches);
    };
    
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    // Track focus visibility
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        setFocusVisible(true);
      }
    };

    const handleMouseDown = () => {
      setFocusVisible(false);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleMouseDown);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  const announceToScreenReader = useCallback((message: string) => {
    const announcement = document.createElement('div');
    announcement.setAttribute('aria-live', 'polite');
    announcement.setAttribute('aria-atomic', 'true');
    announcement.className = 'sr-only';
    announcement.textContent = message;
    
    document.body.appendChild(announcement);
    
    setTimeout(() => {
      document.body.removeChild(announcement);
    }, 1000);
  }, []);

  return {
    focusVisible,
    reducedMotion,
    announceToScreenReader,
  };
};

import { useState, useEffect } from 'react';

export interface ResponsiveBreakpoints {
  xs: number;    // 0-479px (very small phones)
  sm: number;    // 480-767px (phones)
  md: number;    // 768-1023px (tablets)
  lg: number;    // 1024-1279px (small laptops)
  xl: number;    // 1280px+ (large screens)
}

export interface ResponsiveState {
  width: number;
  height: number;
  isXs: boolean;     // ≤ 479px (ultra-small phones like 300×600)
  isSm: boolean;     // 480-767px (regular phones)
  isMd: boolean;     // 768-1023px (tablets)
  isLg: boolean;     // 1024-1279px (small laptops)
  isXl: boolean;     // ≥ 1280px (large screens)
  isMobile: boolean; // xs or sm
  isTablet: boolean; // md
  isDesktop: boolean; // lg or xl
}

const defaultBreakpoints: ResponsiveBreakpoints = {
  xs: 479,
  sm: 767,
  md: 1023,
  lg: 1279,
  xl: 1280
};

export const useResponsiveDesign = (customBreakpoints?: Partial<ResponsiveBreakpoints>) => {
  const breakpoints = { ...defaultBreakpoints, ...customBreakpoints };
  
  const [responsiveState, setResponsiveState] = useState<ResponsiveState>(() => {
    if (typeof window === 'undefined') {
      return {
        width: 1024,
        height: 768,
        isXs: false,
        isSm: false,
        isMd: false,
        isLg: true,
        isXl: false,
        isMobile: false,
        isTablet: false,
        isDesktop: true
      };
    }

    const width = window.innerWidth;
    const height = window.innerHeight;
    
    return {
      width,
      height,
      isXs: width <= breakpoints.xs,
      isSm: width > breakpoints.xs && width <= breakpoints.sm,
      isMd: width > breakpoints.sm && width <= breakpoints.md,
      isLg: width > breakpoints.md && width <= breakpoints.lg,
      isXl: width > breakpoints.lg,
      isMobile: width <= breakpoints.sm,
      isTablet: width > breakpoints.sm && width <= breakpoints.md,
      isDesktop: width > breakpoints.md
    };
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      
      setResponsiveState({
        width,
        height,
        isXs: width <= breakpoints.xs,
        isSm: width > breakpoints.xs && width <= breakpoints.sm,
        isMd: width > breakpoints.sm && width <= breakpoints.md,
        isLg: width > breakpoints.md && width <= breakpoints.lg,
        isXl: width > breakpoints.lg,
        isMobile: width <= breakpoints.sm,
        isTablet: width > breakpoints.sm && width <= breakpoints.md,
        isDesktop: width > breakpoints.md
      });
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [breakpoints.xs, breakpoints.sm, breakpoints.md, breakpoints.lg]);

  return responsiveState;
};

// Utility functions for responsive design
export const getResponsiveValue = <T>(
  values: {
    xs?: T;
    sm?: T;
    md?: T;
    lg?: T;
    xl?: T;
    default: T;
  },
  responsiveState: ResponsiveState
): T => {
  if (responsiveState.isXs && values.xs !== undefined) return values.xs;
  if (responsiveState.isSm && values.sm !== undefined) return values.sm;
  if (responsiveState.isMd && values.md !== undefined) return values.md;
  if (responsiveState.isLg && values.lg !== undefined) return values.lg;
  if (responsiveState.isXl && values.xl !== undefined) return values.xl;
  return values.default;
};

export const getResponsiveClasses = (
  classes: {
    xs?: string;
    sm?: string;
    md?: string;
    lg?: string;
    xl?: string;
    default: string;
  },
  responsiveState: ResponsiveState
): string => {
  return getResponsiveValue(classes, responsiveState);
};

/**
 * Viewport Height Utility
 * 
 * Handles dynamic viewport height calculation for better screen adaptation,
 * especially on mobile devices where browser UI can change the viewport.
 */

/**
 * Sets the custom CSS property --vh to the actual viewport height
 * This fixes issues with 100vh on mobile devices
 */
export const setViewportHeight = (): void => {
  // Calculate the viewport height and set it as a CSS custom property
  const vh = window.innerHeight * 0.01;
  document.documentElement.style.setProperty('--vh', `${vh}px`);
};

/**
 * Initialize viewport height handling
 * Call this once when the app starts
 */
export const initViewportHeight = (): void => {
  // Set initial viewport height
  setViewportHeight();
  
  // Update viewport height on resize and orientation change
  window.addEventListener('resize', setViewportHeight);
  window.addEventListener('orientationchange', () => {
    // Delay to account for browser UI changes
    setTimeout(setViewportHeight, 100);
  });
  
  // Handle iOS Safari specific issues
  if (navigator.userAgent.includes('Safari') && navigator.userAgent.includes('Mobile')) {
    // Additional handling for iOS Safari
    window.addEventListener('scroll', () => {
      // Prevent viewport height changes during scroll
      if (window.scrollY === 0) {
        setTimeout(setViewportHeight, 50);
      }
    });
  }
};

/**
 * Cleanup viewport height listeners
 * Call this when unmounting the app
 */
export const cleanupViewportHeight = (): void => {
  window.removeEventListener('resize', setViewportHeight);
  window.removeEventListener('orientationchange', setViewportHeight);
};

import React, { useEffect, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';

interface GlobalErrorHandlerProps {
  children: React.ReactNode;
}

const GlobalErrorHandler: React.FC<GlobalErrorHandlerProps> = ({ children }) => {
  const [error, setError] = useState<Error | null>(null);
  const [errorInfo, setErrorInfo] = useState<string | null>(null);
  const [showError, setShowError] = useState(false);

  useEffect(() => {
    // Handle unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled Promise Rejection:', event.reason);
      setError(event.reason instanceof Error ? event.reason : new Error(String(event.reason)));
      setErrorInfo('Unhandled Promise Rejection');
      setShowError(true);
    };

    // Handle global errors
    const handleError = (event: ErrorEvent) => {
      console.error('Global Error:', event.error || event.message);
      setError(event.error || new Error(event.message));
      setErrorInfo(`${event.filename}:${event.lineno}:${event.colno}`);
      setShowError(true);
      
      // Prevent default browser error handling
      event.preventDefault();
    };

    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  if (!showError) {
    return <>{children}</>;
  }

  return (
    <>
      {children}
      
      {/* Error Toast */}
      <div className="fixed bottom-4 right-4 z-50 max-w-md w-full bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-red-200 dark:border-red-800/30 overflow-hidden">
        <div className="bg-red-50 dark:bg-red-900/30 px-4 py-2 flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            <h3 className="font-medium text-red-800 dark:text-red-300">Application Error</h3>
          </div>
          <button 
            onClick={() => setShowError(false)}
            className="text-red-600 dark:text-red-400 hover:text-red-800 dark:hover:text-red-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-4">
          <div className="mb-2 text-slate-800 dark:text-slate-200 font-medium">
            {error?.name || 'Error'}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mb-3">
            {error?.message || 'An unknown error occurred'}
          </div>
          
          {errorInfo && (
            <div className="text-xs text-slate-500 dark:text-slate-500 bg-slate-100 dark:bg-slate-700/50 p-2 rounded">
              {errorInfo}
            </div>
          )}
          
          <div className="mt-4 text-xs text-slate-500 dark:text-slate-400">
            You can continue using the application, but some features may not work correctly.
            If the problem persists, please refresh the page.
          </div>
        </div>
      </div>
    </>
  );
};

export default GlobalErrorHandler;
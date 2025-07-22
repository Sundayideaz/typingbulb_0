import React from 'react';
import { Mail, RefreshCw } from 'lucide-react';

interface VerificationPendingScreenProps {
  email: string;
  onResendVerification?: () => Promise<void>;
  onBack?: () => void;
}

const VerificationPendingScreen: React.FC<VerificationPendingScreenProps> = ({
  email,
  onResendVerification,
  onBack
}) => {
  const [resending, setResending] = React.useState(false);
  const [resendSuccess, setResendSuccess] = React.useState(false);
  
  const handleResend = async () => {
    if (!onResendVerification) return;
    
    setResending(true);
    setResendSuccess(false);
    
    try {
      await onResendVerification();
      setResendSuccess(true);
    } catch (error) {
      console.error('Failed to resend verification email:', error);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 bg-white rounded-lg shadow-md max-w-md w-full">
      <div className="bg-blue-50 p-4 rounded-full mb-4">
        <Mail className="h-12 w-12 text-blue-500" />
      </div>
      
      <h2 className="text-2xl font-bold text-gray-800 mb-2">Verify your email</h2>
      
      <p className="text-center text-gray-600 mb-6">
        We've sent a verification email to <strong>{email}</strong>. 
        Please check your inbox and click the verification link to complete your registration.
      </p>
      
      {resendSuccess && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4 w-full text-center">
          Verification email resent successfully!
        </div>
      )}
      
      <div className="flex flex-col gap-3 w-full">
        {onResendVerification && (
          <button
            onClick={handleResend}
            disabled={resending}
            className="flex items-center justify-center gap-2 bg-white border border-blue-500 text-blue-500 hover:bg-blue-50 px-4 py-2 rounded-md transition-colors w-full"
          >
            {resending ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Resending...
              </>
            ) : (
              <>
                <RefreshCw className="h-4 w-4" />
                Resend verification email
              </>
            )}
          </button>
        )}
        
        {onBack && (
          <button
            onClick={onBack}
            className="text-gray-500 hover:text-gray-700 text-sm"
          >
            Back to login
          </button>
        )}
      </div>
      
      <div className="mt-6 text-sm text-gray-500">
        <p>
          If you don't see the email, please check your spam folder or contact support.
        </p>
      </div>
    </div>
  );
};

export default VerificationPendingScreen;

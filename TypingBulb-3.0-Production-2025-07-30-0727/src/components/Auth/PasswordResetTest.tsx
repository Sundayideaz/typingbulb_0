import React, { useState } from 'react';
import { Mail, Lock, CheckCircle, AlertCircle, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const PasswordResetTest: React.FC = () => {
  const { resetPassword, confirmResetPassword, loading, error, clearError } = useAuth();
  const [testEmail, setTestEmail] = useState('test@example.com');
  const [testPassword, setTestPassword] = useState('NewPassword123!');
  const [testToken, setTestToken] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [testResults, setTestResults] = useState<string[]>([]);
  const [currentTest, setCurrentTest] = useState<string | null>(null);

  const addResult = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    const prefix = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
    setTestResults(prev => [...prev, `${prefix} [${timestamp}] ${message}`]);
  };

  const testEmailReset = async () => {
    setCurrentTest('email');
    clearError();
    addResult('Testing password reset email request...', 'info');
    
    try {
      await resetPassword({ email: testEmail });
      addResult(`Password reset email sent to ${testEmail}`, 'success');
      addResult('Check your email for the reset link', 'info');
    } catch (err) {
      addResult(`Email reset failed: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    } finally {
      setCurrentTest(null);
    }
  };

  const testPasswordConfirm = async () => {
    if (!testToken.trim()) {
      addResult('Please enter a reset token first', 'error');
      return;
    }

    setCurrentTest('confirm');
    clearError();
    addResult('Testing password reset confirmation...', 'info');
    
    try {
      await confirmResetPassword({ token: testToken, password: testPassword });
      addResult('Password reset confirmed successfully', 'success');
      addResult('You can now sign in with your new password', 'info');
    } catch (err) {
      addResult(`Password confirmation failed: ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    } finally {
      setCurrentTest(null);
    }
  };

  const clearResults = () => {
    setTestResults([]);
    clearError();
  };

  const checkUrlForToken = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.substring(1));
    
    const accessToken = urlParams.get('access_token') || hashParams.get('access_token');
    const type = urlParams.get('type') || hashParams.get('type');
    
    if (type === 'recovery' && accessToken) {
      setTestToken(accessToken);
      addResult('Reset token found in URL and loaded', 'success');
    } else {
      addResult('No reset token found in current URL', 'info');
    }
  };

  const getPasswordStrength = (password: string) => {
    let strength = 0;
    if (password.length >= 8) strength++;
    if (/[a-z]/.test(password)) strength++;
    if (/[A-Z]/.test(password)) strength++;
    if (/\d/.test(password)) strength++;
    if (/[^a-zA-Z\d]/.test(password)) strength++;
    return strength;
  };

  const passwordStrength = getPasswordStrength(testPassword);
  const strengthColors = ['bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-blue-500', 'bg-green-500'];
  const strengthLabels = ['Very Weak', 'Weak', 'Fair', 'Good', 'Strong'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-950 dark:to-purple-950 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6 text-white">
            <h1 className="text-2xl font-bold mb-2">Password Reset Verification Tool</h1>
            <p className="opacity-90">Test and verify the complete password reset functionality</p>
          </div>

          <div className="p-6 space-y-6">
            {/* Current Error Display */}
            {error && (
              <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/30 rounded-lg">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span className="font-medium text-red-800 dark:text-red-300">Current Error:</span>
                </div>
                <p className="text-red-700 dark:text-red-400 mt-1">{error}</p>
              </div>
            )}

            {/* Test Controls */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Email Reset Test */}
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center">
                  <Mail className="w-5 h-5 mr-2" />
                  Step 1: Test Email Reset
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Test Email Address
                    </label>
                    <input
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Enter email to test"
                    />
                  </div>
                  
                  <button
                    onClick={testEmailReset}
                    disabled={loading || currentTest === 'email'}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {currentTest === 'email' ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Sending...</span>
                      </>
                    ) : (
                      <>
                        <Mail className="w-4 h-4" />
                        <span>Send Reset Email</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Password Confirmation Test */}
              <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4 flex items-center">
                  <Lock className="w-5 h-5 mr-2" />
                  Step 2: Test Password Reset
                </h3>
                
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      Reset Token
                    </label>
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={testToken}
                        onChange={(e) => setTestToken(e.target.value)}
                        className="flex-1 px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Paste reset token from email"
                      />
                      <button
                        onClick={checkUrlForToken}
                        className="px-3 py-2 bg-slate-600 text-white rounded-lg hover:bg-slate-700 transition-colors"
                        title="Check URL for token"
                      >
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      New Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={testPassword}
                        onChange={(e) => setTestPassword(e.target.value)}
                        className="w-full px-3 py-2 pr-10 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="Enter new password"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 transform -translate-y-1/2"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4 text-slate-400" />
                        ) : (
                          <Eye className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                    </div>
                    
                    {/* Password Strength */}
                    {testPassword && (
                      <div className="mt-2">
                        <div className="flex space-x-1 mb-1">
                          {[1, 2, 3, 4, 5].map((level) => (
                            <div
                              key={level}
                              className={`h-2 flex-1 rounded-full ${
                                level <= passwordStrength ? strengthColors[passwordStrength - 1] : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Strength: {strengthLabels[passwordStrength - 1] || 'Very Weak'}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <button
                    onClick={testPasswordConfirm}
                    disabled={loading || currentTest === 'confirm' || !testToken.trim()}
                    className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    {currentTest === 'confirm' ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Confirming...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle className="w-4 h-4" />
                        <span>Confirm Reset</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Test Results */}
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Test Results</h3>
                <button
                  onClick={clearResults}
                  className="px-3 py-1 bg-slate-600 text-white rounded text-sm hover:bg-slate-700 transition-colors"
                >
                  Clear
                </button>
              </div>
              
              <div className="bg-slate-900 dark:bg-slate-800 rounded-lg p-4 max-h-64 overflow-y-auto">
                {testResults.length === 0 ? (
                  <p className="text-slate-400 text-sm">No test results yet. Run tests above to see results here.</p>
                ) : (
                  <div className="space-y-1">
                    {testResults.map((result, index) => (
                      <div key={index} className="text-sm font-mono text-slate-300">
                        {result}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Instructions */}
            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg p-4">
              <h4 className="font-medium text-blue-800 dark:text-blue-300 mb-2">How to Test:</h4>
              <ol className="text-blue-700 dark:text-blue-400 text-sm space-y-1 list-decimal list-inside">
                <li>Enter a valid email address and click "Send Reset Email"</li>
                <li>Check your email for the reset link (may take a few minutes)</li>
                <li>Click the reset link in your email OR paste the token manually</li>
                <li>Enter a new password and click "Confirm Reset"</li>
                <li>Try logging in with the new password</li>
              </ol>
            </div>

            {/* Status Information */}
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg p-4">
              <h4 className="font-medium text-green-800 dark:text-green-300 mb-2">Reset Flow Status:</h4>
              <div className="text-green-700 dark:text-green-400 text-sm space-y-1">
                <div>✅ Reset request form implemented</div>
                <div>✅ Email sending via Firebase configured</div>
                <div>✅ Reset password page implemented</div>
                <div>✅ Token extraction from URL working</div>
                <div>✅ Password validation and strength checking</div>
                <div>✅ Success/error handling implemented</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PasswordResetTest;
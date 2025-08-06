import React, { useState } from 'react';
import { Zap, Lightbulb } from 'lucide-react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import ForgotPasswordForm from './ForgotPasswordForm';
import PasswordResetTest from './PasswordResetTest';
import ThemeToggle from '../ThemeToggle';

type AuthMode = 'login' | 'register' | 'forgot-password' | 'test-reset';

interface AuthInterfaceProps {
  initialMode?: AuthMode;
}

const AuthInterface: React.FC<AuthInterfaceProps> = ({ initialMode = 'login' }) => {
  const [mode, setMode] = useState<AuthMode>(initialMode);

  const renderForm = () => {
    switch (mode) {
      case 'login':
        return (
          <LoginForm
            onSwitchToRegister={() => setMode('register')}
            onSwitchToForgotPassword={() => setMode('forgot-password')}
          />
        );
      case 'register':
        return (
          <RegisterForm
            onSwitchToLogin={() => setMode('login')}
          />
        );
      case 'forgot-password':
        return (
          <ForgotPasswordForm
            onSwitchToLogin={() => setMode('login')}
          />
        );
      case 'test-reset':
        return <PasswordResetTest />;
      default:
        return null;
    }
  };

  // Show full-screen test interface
  if (mode === 'test-reset') {
    return <PasswordResetTest />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50 dark:from-slate-900 dark:via-blue-950 dark:to-purple-950 flex items-center justify-center p-4 transition-colors duration-300">
      {/* Theme Toggle (Absolute Position) */}
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      {/* Test Reset Button */}
      <div className="absolute top-4 left-4">
        <button
          onClick={() => setMode('test-reset')}
          className="px-3 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors text-sm"
        >
          Test Reset
        </button>
      </div>
      
      <div className="w-full max-w-6xl flex bg-white dark:bg-slate-800 rounded-2xl shadow-2xl overflow-hidden">
        {/* Left Panel - Branding */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-purple-600 to-blue-800 p-12 flex-col justify-center relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-0 w-full h-full">
              <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <defs>
                  <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                    <path d="M 10 0 L 0 0 0 10" fill="none" stroke="currentColor" strokeWidth="0.5"/>
                  </pattern>
                </defs>
                <rect width="100" height="100" fill="url(#grid)" />
              </svg>
            </div>
          </div>

          <div className="relative z-10">
            <div className="flex items-center space-x-3 mb-8">
              <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl">
                <Zap className="w-8 h-8 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">Typing Bulb</h1>
                <div className="flex items-center space-x-2 text-blue-100">
                  <Lightbulb className="w-4 h-4 text-yellow-300" />
                  <span>Lit-Up Your Thoughts</span>
                </div>
              </div>
            </div>

            <div className="space-y-6 text-white">
              <h2 className="text-4xl font-bold leading-tight">
                Build, Visualize & Interact with Neural Networks
              </h2>
              
              <p className="text-xl text-blue-100 leading-relaxed">
                Create sophisticated neural networks with an intuitive interface. 
                Visualize data flow, test scenarios, and understand AI behavior in real-time.
              </p>

              <div className="space-y-4 pt-6">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-blue-100">Interactive neural network visualization</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-blue-100">Real-time keyword activation</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-blue-100">Scenario testing and validation</span>
                </div>
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 bg-white rounded-full"></div>
                  <span className="text-blue-100">Project management and collaboration</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Auth Form */}
        <div className="w-full lg:w-1/2 p-8 lg:p-12 flex items-center justify-center dark:text-white">
          {renderForm()}
        </div>
      </div>
    </div>
  );
};

export default AuthInterface;
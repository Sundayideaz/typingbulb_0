import React from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle } from 'lucide-react';

const ResetPasswordSuccess: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className="w-full max-w-md p-8 space-y-6 bg-white rounded-2xl shadow-lg dark:bg-slate-800/50 dark:border dark:border-slate-700/50">
        <div className="text-center">
          <CheckCircle className="w-16 h-16 mx-auto text-green-500 mb-4" />
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-100">Email Sent!</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            A password reset link has been sent to your email address. Please check your inbox and follow the instructions.
          </p>
        </div>
        <div className="text-center">
          <Link
            to="/"
            className="inline-block w-full px-4 py-3 text-sm font-semibold text-center text-white bg-indigo-600 rounded-lg shadow-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-transform transform hover:scale-105"
          >
            Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPasswordSuccess;

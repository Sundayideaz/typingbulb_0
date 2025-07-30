import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  error?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  showStrengthMeter?: boolean;
}

const PasswordInputField: React.FC<PasswordInputFieldProps> = ({
  id,
  value,
  onChange,
  placeholder,
  label,
  error,
  disabled = false,
  autoFocus = false,
  showStrengthMeter = false
}) => {
  const [showPassword, setShowPassword] = useState(false);
  
  // Password strength calculation
  const calculatePasswordStrength = (pwd: string): number => {
    if (!pwd) return 0;
    
    let strength = 0;
    
    // Length check
    if (pwd.length >= 8) strength += 1;
    if (pwd.length >= 12) strength += 1;
    
    // Character variety checks
    if (/[A-Z]/.test(pwd)) strength += 1;
    if (/[a-z]/.test(pwd)) strength += 1;
    if (/[0-9]/.test(pwd)) strength += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) strength += 1;
    
    // Cap at 5
    return Math.min(5, strength);
  };

  const passwordStrength = calculatePasswordStrength(value);
  
  const strengthLabels = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const strengthColors = [
    'bg-red-500',
    'bg-orange-500',
    'bg-yellow-500',
    'bg-blue-500',
    'bg-green-500'
  ];

  return (
    <div className="mb-4">
      <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
        {label}
      </label>
      <div className="relative">
        <input
          type={showPassword ? "text" : "password"}
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`w-full px-3 py-3 pr-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors bg-white dark:bg-slate-800 text-slate-900 dark:text-white ${
            error ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20' : 'border-slate-300 dark:border-slate-600'
          }`}
          placeholder={placeholder}
          disabled={disabled}
          autoFocus={autoFocus}
        />
        <button 
          type="button"
          onClick={() => setShowPassword(!showPassword)}
          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
          aria-label={showPassword ? "Hide password" : "Show password"}
        >
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && (
        <p className="text-red-500 text-xs mt-1">{error}</p>
      )}
      
      {/* Password Strength Indicator */}
      {showStrengthMeter && value && (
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
            Strength: {passwordStrength > 0 ? strengthLabels[passwordStrength - 1] : 'Very weak'}
          </p>
        </div>
      )}
    </div>
  );
};

export default PasswordInputField;

import React, { useState, useRef } from 'react';

const MobileInputTest: React.FC = () => {
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log('Input changed:', e.target.value);
    setInputValue(e.target.value);
  };

  const handleActivation = () => {
    console.log('Activating with value:', inputValue);
    setIsProcessing(true);
    
    // Simulate processing
    setTimeout(() => {
      setIsProcessing(false);
      // Keep focus on input after processing
      if (inputRef.current) {
        inputRef.current.focus();
      }
    }, 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleActivation();
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-4">
      <div className="max-w-md mx-auto">
        <h1 className="text-white text-2xl mb-8 text-center">Mobile Input Test</h1>
        
        {/* Display current value */}
        <div className="mb-4 p-4 bg-slate-800 rounded-lg">
          <p className="text-white">Current Value: <span className="text-yellow-300">"{inputValue}"</span></p>
          <p className="text-white">Length: <span className="text-blue-300">{inputValue.length}</span></p>
          <p className="text-white">Processing: <span className="text-red-300">{isProcessing ? 'Yes' : 'No'}</span></p>
        </div>

        {/* Test Input Panel */}
        <div className="fixed bottom-0 left-0 right-0 bg-slate-800 shadow-lg z-50 border-t border-slate-700 p-4">
          <div className="flex gap-3">
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              onInput={(e) => console.log('onInput event:', (e.target as HTMLInputElement).value)}
              onFocus={() => console.log('Input focused')}
              onBlur={() => console.log('Input blurred')}
              placeholder="Type something here..."
              className="flex-1 px-4 py-3 rounded-lg border-4 border-red-500 focus:border-green-500 focus:ring-4 focus:ring-green-400 bg-yellow-200 text-black font-bold text-2xl shadow-lg"
              style={{
                backgroundColor: '#ffff00',
                color: '#000000',
                fontSize: '24px',
                fontWeight: 'bold',
                border: '4px solid #ff0000'
              }}
              disabled={isProcessing}
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
              autoCapitalize="off"
            />
            <button 
              onClick={handleActivation}
              disabled={!inputValue.trim() || isProcessing}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:bg-blue-400"
            >
              {isProcessing ? '⏳' : '🚀'} Go
            </button>
          </div>
        </div>

        {/* Spacer to prevent content from being hidden behind fixed input */}
        <div className="h-20"></div>
      </div>
    </div>
  );
};

export default MobileInputTest;

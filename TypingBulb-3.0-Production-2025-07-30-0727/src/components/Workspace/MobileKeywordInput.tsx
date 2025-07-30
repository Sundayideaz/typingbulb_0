// ===============================
// Imports
// ===============================
import React from 'react';
import { useResponsiveDesign, getResponsiveClasses } from '../../hooks/useResponsiveDesign';
import { CircleChevronRight } from 'lucide-react';

// ===============================
// Props & Types
// ===============================
interface MobileKeywordInputProps {
  keyword: string;
  isProcessing: boolean;
  onKeywordChange: (value: string) => void;
  onKeywordActivation: () => void;
}

// ===============================
// MobileKeywordInput Component
// ===============================
const MobileKeywordInput: React.FC<MobileKeywordInputProps> = ({
  keyword,
  isProcessing,
  onKeywordChange,
  onKeywordActivation,
}) => {
  const responsive = useResponsiveDesign();

  return (
    <div className={`fixed bottom-0 left-0 right-0 bg-gradient-to-r from-indigo-600 to-purple-600 shadow-lg z-50 border-t border-indigo-500 ${
      getResponsiveClasses({
        xs: "p-2.5", // Increased padding for ultra-small
        sm: "p-3",
        default: "p-4"
      }, responsive)
    }`}>
      <div className="flex flex-col gap-2">
        <div className="text-white font-medium text-center text-sm">Enter Keywords</div>
        <div className="flex gap-2">
          <input
            type="text"
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onKeywordActivation();
            }}
            placeholder="Type company or topic..."
            className="flex-1 px-4 py-3 rounded-lg border-2 border-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-400 bg-white text-black font-bold text-lg shadow-inner"
            style={{
              backgroundColor: '#ffffff',
              color: '#000000',
              fontSize: '18px',
              fontWeight: 'bold'
            }}
            disabled={isProcessing}
            autoComplete="off"
            autoCorrect="off"
            spellCheck="false"
            autoCapitalize="off"
          />
          <button 
            onClick={onKeywordActivation}
            disabled={!keyword || isProcessing}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-md disabled:opacity-50 disabled:bg-slate-900"
          >
            <CircleChevronRight className="w-7 h-7 stroke-[2.5px] text-blue-400" />
          </button>
        </div>
      </div>
      
      {/* Bottom Spacing to prevent content from being hidden behind the fixed input bar */}
      <div className={getResponsiveClasses({
        xs: "h-16", // Increased height for ultra-small
        sm: "h-18", // Increased height for small
        default: "h-20" // Increased height for medium and up
      }, responsive)}></div>
    </div>
  );
};

export default MobileKeywordInput;

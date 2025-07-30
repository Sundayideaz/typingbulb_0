// ===============================
// Imports
// ===============================
import React from "react";
import { Send } from "lucide-react";

// ===============================
// Props & Types
// ===============================
interface MobileKeywordBarProps {
  keyword: string;
  isProcessing: boolean;
  onKeywordChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeywordActivation: () => void;
  onQiGo: () => void;
}

// ===============================
// MobileKeywordBar Component
// ===============================
const MobileKeywordBar: React.FC<MobileKeywordBarProps> = ({
  keyword,
  isProcessing,
  onKeywordChange,
  onKeywordActivation,
  onQiGo,
}) => {
  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 bg-slate-50/95 dark:bg-slate-800/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-700 p-4 z-[100]">
      <div className="max-w-md mx-auto flex items-center gap-2">
        <input
          type="text"
          value={keyword}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => onKeywordChange(e)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onKeywordActivation();
          }}
          placeholder="Type keywords to activate nodes..."
          className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 text-base shadow-sm"
          disabled={isProcessing}
        />
        <button
          onClick={onQiGo}
          disabled={!keyword || isProcessing}
          className={`ml-2 flex items-center justify-center rounded-full p-3 transition-colors
            ${keyword && !isProcessing ? 'bg-yellow-500 hover:bg-yellow-600 text-white' : 'bg-slate-300 dark:bg-slate-700 text-slate-400'}
            disabled:opacity-50`}
          style={{ minWidth: 48, minHeight: 48 }}
          aria-label="Qi Go"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default MobileKeywordBar;

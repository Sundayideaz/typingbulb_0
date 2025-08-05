import React, { useState, useEffect } from 'react';
import { NetworkState } from '../../../types';
import { generateLLMPromptForAI, MagicToolsInputs } from '../../../utils/promptGenerator';

interface EnhancedPromptDisplayProps {
  keyword: string;
  networkState: NetworkState;
  generatedPrompt: string;
  magicToolsInputs?: MagicToolsInputs;
}

const EnhancedPromptDisplay: React.FC<EnhancedPromptDisplayProps> = ({
  keyword,
  networkState,
  generatedPrompt,
  magicToolsInputs
}) => {
  const [enhancedPrompt, setEnhancedPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadEnhancedPrompt = async () => {
      // Only load if we have a keyword or generated prompt
      if (!((keyword && keyword.trim() !== '') || generatedPrompt)) {
        setEnhancedPrompt('Enter a keyword or activate nodes to see the enhanced prompt with all AI instructions...');
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const enhanced = await generateLLMPromptForAI(keyword, networkState, magicToolsInputs);
        setEnhancedPrompt(enhanced);
      } catch (err) {
        console.error('Error generating enhanced prompt:', err);
        setError('Error loading enhanced prompt. Please try again.');
        setEnhancedPrompt('Error loading enhanced prompt. Please try again.');
      } finally {
        setIsLoading(false);
      }
    };

    loadEnhancedPrompt();
  }, [keyword, networkState, generatedPrompt, magicToolsInputs]);

  return (
    <pre className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap overflow-x-auto max-h-40 overflow-y-auto bg-slate-50 dark:bg-slate-900 p-2 rounded border">
      {isLoading ? (
        <span className="text-slate-500 italic">Loading enhanced prompt...</span>
      ) : error ? (
        <span className="text-red-500">{error}</span>
      ) : (
        enhancedPrompt
      )}
    </pre>
  );
};

export default EnhancedPromptDisplay;

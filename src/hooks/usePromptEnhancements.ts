import { useState, useEffect } from 'react';
import { promptEnhancementService, PromptEnhancement, PromptEnhancementInput } from '../services/promptEnhancementService';
import { useProjectManager } from './useProjectManager';
import { useAuth } from './useAuth';

export const usePromptEnhancements = () => {
  const [enhancements, setEnhancements] = useState<PromptEnhancement[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<Error | null>(null);
  const { currentProject } = useProjectManager();
  const { user } = useAuth();

  useEffect(() => {
    if (!currentProject?.id || !user?.id) {
      setEnhancements([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    // Set the context for the service
    promptEnhancementService.setContext(currentProject.id, user.id);

    // Subscribe to changes
    const unsubscribe = promptEnhancementService.subscribe((updatedEnhancements) => {
      setEnhancements(updatedEnhancements);
      setLoading(false);
    });

    // Initial load
    promptEnhancementService.loadEnhancements().catch((err) => {
      console.error('Error loading prompt enhancements:', err);
      setError(err);
      setLoading(false);
    });

    return () => {
      unsubscribe();
    };
  }, [currentProject?.id, user?.id]);

  const saveEnhancement = async (enhancement: PromptEnhancementInput): Promise<string> => {
    try {
      return await promptEnhancementService.saveEnhancement(enhancement);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const deleteEnhancement = async (enhancementId: string): Promise<void> => {
    try {
      await promptEnhancementService.deleteEnhancement(enhancementId);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const tagEnhancementWithNodes = async (enhancementId: string, nodeIds: string[]): Promise<void> => {
    try {
      await promptEnhancementService.tagEnhancementWithNodes(enhancementId, nodeIds);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const removeNodeTagsFromEnhancement = async (enhancementId: string, nodeIds: string[]): Promise<void> => {
    try {
      await promptEnhancementService.removeNodeTagsFromEnhancement(enhancementId, nodeIds);
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const getEnhancementsForNode = (nodeId: string): PromptEnhancement[] => {
    return promptEnhancementService.getEnhancementsForNode(nodeId);
  };

  return {
    enhancements,
    loading,
    error,
    saveEnhancement,
    deleteEnhancement,
    tagEnhancementWithNodes,
    removeNodeTagsFromEnhancement,
    getEnhancementsForNode
  };
};

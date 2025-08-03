import { useNetworkViewState as useOriginalNetworkViewState } from "../../ModularNetworkView/hooks/useNetworkViewState";

/**
 * Re-export the original useNetworkViewState hook
 * This ensures we use the exact same state management as the original NetworkView
 */
export const useNetworkViewState = useOriginalNetworkViewState;

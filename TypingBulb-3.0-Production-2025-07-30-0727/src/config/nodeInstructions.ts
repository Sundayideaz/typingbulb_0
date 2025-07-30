/**
 * Node-specific instructions and keywords for AI prompt enhancement
 * When specific nodes are activated, these instructions will be added to the AI prompt
 */

export interface NodeInstruction {
  nodeName: string;
  instruction: string;
  keywords: string[];
}

export const nodeInstructions: Record<string, NodeInstruction> = {
  'earnings': {
    nodeName: 'earnings',
    instruction: 'When answering this question, please focus on the following key concepts as applicable: mou, nrr, users, customers, kpis, suppliers, usage, workloads, transactions, subscribers, bookings, billings, revenues, segments, geographies, products, strategy, partnerships, investments, capital expenditure, dividend, share buyback, cash, net debt, leverage',
    keywords: ['mou', 'nrr', 'users', 'customers', 'kpis', 'suppliers', 'usage', 'workloads', 'transactions', 'subscribers', 'bookings', 'billings', 'revenues', 'segments', 'geographies', 'products', 'strategy', 'partnerships', 'investments', 'capital expenditure', 'dividend', 'share buyback', 'cash', 'net debt', 'leverage']
  },
  'financial': {
    nodeName: 'financial',
    instruction: 'When answering this question, please focus on the following financial concepts as applicable: revenue growth, profit margins, cash flow, debt levels, return on equity, operating efficiency, financial ratios, balance sheet strength, income statement analysis, working capital',
    keywords: ['revenue growth', 'profit margins', 'cash flow', 'debt levels', 'return on equity', 'operating efficiency', 'financial ratios', 'balance sheet strength', 'income statement analysis', 'working capital']
  },
  'market': {
    nodeName: 'market',
    instruction: 'When answering this question, please focus on the following market concepts as applicable: market share, competitive landscape, industry trends, customer segments, pricing strategy, market penetration, brand positioning, competitive advantages, market dynamics, growth opportunities',
    keywords: ['market share', 'competitive landscape', 'industry trends', 'customer segments', 'pricing strategy', 'market penetration', 'brand positioning', 'competitive advantages', 'market dynamics', 'growth opportunities']
  },
  'technology': {
    nodeName: 'technology',
    instruction: 'When answering this question, please focus on the following technology concepts as applicable: innovation, digital transformation, R&D investments, technology stack, automation, cloud adoption, data analytics, artificial intelligence, cybersecurity, scalability',
    keywords: ['innovation', 'digital transformation', 'R&D investments', 'technology stack', 'automation', 'cloud adoption', 'data analytics', 'artificial intelligence', 'cybersecurity', 'scalability']
  }
};

/**
 * Get instruction for a specific node name (case-insensitive)
 */
export const getNodeInstruction = (nodeName: string): NodeInstruction | null => {
  const normalizedName = nodeName.toLowerCase().trim();
  return nodeInstructions[normalizedName] || null;
};

/**
 * Get all keywords for activated nodes
 */
export const getKeywordsForNodes = (nodeNames: string[]): string[] => {
  const allKeywords = new Set<string>();
  
  nodeNames.forEach(nodeName => {
    const instruction = getNodeInstruction(nodeName);
    if (instruction) {
      instruction.keywords.forEach(keyword => allKeywords.add(keyword));
    }
  });
  
  return Array.from(allKeywords);
};

/**
 * Get combined instruction text for activated nodes
 */
export const getInstructionsForNodes = (nodeNames: string[]): string[] => {
  const instructions: string[] = [];
  
  nodeNames.forEach(nodeName => {
    const instruction = getNodeInstruction(nodeName);
    if (instruction) {
      instructions.push(instruction.instruction);
    }
  });
  
  return instructions;
};

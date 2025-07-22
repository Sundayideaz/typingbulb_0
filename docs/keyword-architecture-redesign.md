# TypingBulb Keyword Management - Architecture Redesign

## Current Problems

### 1. **Data Storage Fragmentation**
- Global keywords in `project.settings.keywords`
- Node keywords in `project.networkState.nodes[].keywords`
- Categories in `project.settings.keywordCategories`
- No single source of truth

### 2. **Complex Synchronization**
- Multiple useEffect hooks trying to sync data
- Auto-creation logic scattered throughout
- Repair functions patching symptoms
- Dual persistence adding complexity

### 3. **Scalability Issues**
- Hard to maintain with growing keyword count
- Performance issues with large datasets
- Fragile category-keyword relationships

## Proposed Solution: Unified Keyword Service

### **Core Principles:**
1. **Single Source of Truth** - One centralized keyword store
2. **Event-Driven Updates** - Clean separation of concerns
3. **Lazy Loading** - Load data only when needed
4. **Immutable State** - Predictable state updates
5. **Type Safety** - Strong TypeScript interfaces

### **New Architecture:**

```typescript
// 1. Centralized Keyword Store
interface KeywordStore {
  categories: Map<string, KeywordCategory>
  keywords: Map<string, Keyword>
  nodeAssignments: Map<string, Set<string>> // nodeId -> keywordIds
  lastUpdated: number
}

// 2. Keyword Service (Singleton)
class KeywordService {
  private store: KeywordStore
  private subscribers: Set<(store: KeywordStore) => void>
  
  // Core operations
  async loadProject(projectId: string): Promise<void>
  async saveProject(projectId: string): Promise<void>
  
  // Category operations
  createCategory(category: Omit<KeywordCategory, 'id'>): string
  updateCategory(id: string, updates: Partial<KeywordCategory>): void
  deleteCategory(id: string): void
  
  // Keyword operations
  createKeyword(keyword: Omit<Keyword, 'id'>): string
  updateKeyword(id: string, updates: Partial<Keyword>): void
  deleteKeyword(id: string): void
  
  // Node assignment operations
  assignKeywordToNode(nodeId: string, keywordId: string): void
  unassignKeywordFromNode(nodeId: string, keywordId: string): void
  getNodeKeywords(nodeId: string): Keyword[]
  
  // Query operations
  getKeywordsByCategory(categoryId: string): Keyword[]
  searchKeywords(query: string): Keyword[]
  getUsageStats(): KeywordUsageStats
  
  // Event system
  subscribe(callback: (store: KeywordStore) => void): () => void
  private notify(): void
}

// 3. React Hook for Components
function useKeywords(projectId?: string) {
  const [store, setStore] = useState<KeywordStore>()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string>()
  
  useEffect(() => {
    if (!projectId) return
    
    const service = KeywordService.getInstance()
    
    // Subscribe to changes
    const unsubscribe = service.subscribe(setStore)
    
    // Load data
    service.loadProject(projectId)
      .then(() => setLoading(false))
      .catch(err => setError(err.message))
    
    return unsubscribe
  }, [projectId])
  
  return {
    store,
    loading,
    error,
    service: KeywordService.getInstance()
  }
}
```

### **Benefits:**

#### **1. Simplified Components**
```typescript
// Before: Complex state management in component
const KeywordCategoriesManager = () => {
  const [categories, setCategories] = useState([])
  const [keywords, setKeywords] = useState([])
  // ... 20+ lines of useEffect hooks
}

// After: Clean, focused component
const KeywordCategoriesManager = () => {
  const { store, service } = useKeywords(projectId)
  
  const handleCreateCategory = (name: string) => {
    service.createCategory({ name, description: '', color: 'default' })
  }
  
  return (
    <div>
      {Array.from(store.categories.values()).map(category => (
        <CategoryCard key={category.id} category={category} />
      ))}
    </div>
  )
}
```

#### **2. Predictable Data Flow**
```
User Action → Service Method → Store Update → Component Re-render
```

#### **3. Easy Testing**
```typescript
// Mock the service for testing
const mockService = new MockKeywordService()
render(<KeywordManager />, { 
  providers: [{ service: mockService }] 
})
```

#### **4. Performance Optimization**
- Lazy loading of keyword data
- Memoized selectors for expensive operations
- Batch updates to reduce re-renders
- Virtual scrolling for large lists

### **Migration Strategy:**

#### **Phase 1: Create New Service**
- Implement KeywordService class
- Add comprehensive tests
- Create migration utilities

#### **Phase 2: Gradual Component Migration**
- Start with KeywordCategoriesManager
- Migrate one component at a time
- Maintain backward compatibility

#### **Phase 3: Data Migration**
- Migrate existing data to new format
- Remove old state management code
- Clean up unused utilities

### **File Structure:**
```
src/
├── services/
│   ├── KeywordService.ts
│   ├── KeywordStore.ts
│   └── types.ts
├── hooks/
│   └── useKeywords.ts
├── components/
│   └── Management/
│       ├── KeywordCategoriesManager.tsx (simplified)
│       ├── CategoryCard.tsx
│       └── KeywordList.tsx
└── utils/
    ├── keywordMigration.ts (updated)
    └── keywordValidation.ts
```

### **Implementation Timeline:**
- **Week 1**: Design and implement KeywordService
- **Week 2**: Create React hooks and test utilities  
- **Week 3**: Migrate KeywordCategoriesManager component
- **Week 4**: Data migration and cleanup

This architecture provides:
✅ **Single source of truth**
✅ **Predictable state management**
✅ **Easy testing and debugging**
✅ **Better performance**
✅ **Scalable for future features**

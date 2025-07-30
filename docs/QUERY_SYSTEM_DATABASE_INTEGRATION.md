# TypingBulb Query System & Database Integration

## 📋 **Overview**

The TypingBulb query system provides intelligent keyword activation that connects user queries to database-driven company and sector information. The system supports three types of query processing: **Multi-Company**, **Sector-Based**, and **Single Company** lookups.

---

## 🏗️ **System Architecture**

### **Core Components:**

1. **`useNetworkState.ts`** - Main query processing logic
2. **`DatabaseDrivenCompanyLookupService`** - Database interface service
3. **Network Visualization** - Visual representation of activated data
4. **Node Activation System** - Manages which nodes display data

---

## 🔄 **Query Processing Flow**

```mermaid
graph TD
    A[User Types Query] --> B[Keyword Analysis]
    B --> C{Multi-Company?}
    C -->|Yes| D[Multi-Company Processing]
    C -->|No| E{Sector Keywords?}
    E -->|Yes| F[Sector-Based Processing]
    E -->|No| G[Single Company Processing]
    D --> H[Database Lookup]
    F --> H
    G --> H
    H --> I[Node Activation]
    I --> J[Network Visualization]
```

---

## 🎯 **Query Types & Examples**

### **1. Multi-Company Queries**
Detects multiple companies in a single query using delimiters.

**Supported Delimiters:**
- Comma: `"Apple, Microsoft, Google"`
- And: `"Apple and Microsoft"`
- Versus: `"Apple vs Microsoft"`
- Slash: `"Apple/Microsoft"`

**Database Calls:**
```typescript
// For each detected company
const companyMapping = await lookupService.findCompany(candidate);
const peerCompanies = await lookupService.getCompaniesBySector(companyMapping.sectorName);
```

### **2. Sector-Based Queries**
Automatically retrieves ALL companies in detected sectors.

**Supported Sector Keywords:**
```typescript
const SECTOR_KEYWORDS = [
  'technology', 'tech', 'software', 'hardware', 'it', 'computing',
  'healthcare', 'pharmaceutical', 'pharma', 'biotech', 'medical',
  'finance', 'financial', 'banking', 'insurance', 'fintech',
  'energy', 'oil', 'gas', 'renewable', 'utilities',
  'retail', 'consumer', 'ecommerce', 'shopping',
  'automotive', 'auto', 'transportation', 'logistics',
  // ... and more
];
```

**Example Queries:**
- `"technology companies earnings"` → Gets all tech companies
- `"healthcare sector analysis"` → Gets all healthcare companies
- `"finance and energy comparison"` → Gets companies from both sectors

**Database Calls:**
```typescript
// For each detected sector keyword
const companiesInSector = await lookupService.getCompaniesBySector(sectorKeyword);
// For each company, get peers
const peerCompanies = await lookupService.getCompaniesBySector(company.sectorName);
```

### **3. Single Company Queries**
Fallback for individual company lookups.

**Database Calls:**
```typescript
// Try full keyword first
const companyMapping = await lookupService.findCompany(searchKeyword);
// If sentence, try each word
for (const word of searchWords) {
  const wordMapping = await lookupService.findCompany(word);
}
```

---

## 🗄️ **Database Service Integration**

### **DatabaseDrivenCompanyLookupService Methods:**

#### **`findCompany(companyName: string)`**
```typescript
// Returns: CompanyMapping | null
{
  ticker: string;
  companyName: string;
  sectorName: string;
  description: string;
}
```

#### **`getCompaniesBySector(sectorName: string)`**
```typescript
// Returns: CompanyMapping[]
// Filters database mappings where:
// m.sectorName.toLowerCase().includes(sectorLower)
```

#### **`getAllCompanyMappings()`**
```typescript
// Returns: CompanyMapping[]
// Base method that loads all company data from database
```

---

## 🎨 **Node Activation System**

### **Activated Nodes:**

#### **Company Node**
- **Multi-Company**: Shows all detected company names
- **Sector-Based**: Shows all companies in detected sectors
- **Single Company**: Shows the found company name

#### **Sectors Node**
- Shows sector names for activated companies
- Combines sectors from multiple companies
- Format: `"Technology | Healthcare | Finance"`

#### **Peers Node**
- Shows peer companies from same sectors
- Limited to prevent UI overflow (8-12 companies)
- Excludes the primary companies to avoid duplication

---

## 🔍 **Database Query Examples**

### **Sector Query Process:**
```sql
-- When user types "technology companies"
-- 1. Detect "technology" as sector keyword
-- 2. Query database for all tech companies:

SELECT * FROM company_mappings 
WHERE LOWER(sector_name) LIKE '%technology%';

-- Results might include:
-- Apple (Technology)
-- Microsoft (Technology)  
-- Google (Technology)
-- Meta (Technology)
-- etc.
```

### **Company Query Process:**
```sql
-- When user types "Apple earnings"
-- 1. Detect "Apple" as company name
-- 2. Query database for company:

SELECT * FROM company_mappings 
WHERE LOWER(company_name) LIKE '%apple%' 
   OR LOWER(ticker) LIKE '%apple%';

-- 3. Get peers in same sector:
SELECT * FROM company_mappings 
WHERE sector_name = 'Technology' 
  AND company_name != 'Apple';
```

---

## 🚀 **Performance Considerations**

### **Optimization Strategies:**

1. **Caching**: `DatabaseDrivenCompanyLookupService` caches mappings
2. **Lazy Loading**: Only loads data when needed
3. **Peer Limiting**: Limits peer companies to prevent UI overflow
4. **Early Returns**: Skips unnecessary processing when matches found

### **Database Load:**
- **Sector Queries**: Can trigger multiple database calls for large sectors
- **Multi-Company**: One call per company + peer lookups
- **Single Company**: Minimal database impact

---

## 🛠️ **Configuration & Customization**

### **Adding New Sector Keywords:**
```typescript
// In useNetworkState.ts, add to SECTOR_KEYWORDS array:
const SECTOR_KEYWORDS = [
  // ... existing keywords
  'newSector', 'customIndustry', 'specializedField'
];
```

### **Modifying Database Schema:**
The system expects these fields in company mappings:
```typescript
interface CompanyMapping {
  ticker: string;        // Stock ticker (e.g., "AAPL")
  companyName: string;   // Full company name (e.g., "Apple Inc.")
  sectorName: string;    // Sector classification (e.g., "Technology")
  description?: string;  // Optional description
}
```

---

## 🐛 **Debugging & Logging**

### **Console Log Categories:**

#### **Multi-Company Detection:**
```
🚀 MULTI-COMPANY DETECTION STARTING
🔍 RAW CANDIDATES: [candidate1, candidate2]
✅ Found company mapping: "CompanyName"
```

#### **Sector-Based Detection:**
```
🏭 SECTOR-BASED DETECTION STARTING
🎯 [SECTOR] Detected sector keywords: [technology, healthcare]
✅ [SECTOR] Found 25 companies in sector "technology"
```

#### **Node Activation:**
```
🏷️ [SECTOR] Company node activated with 25 sector companies
🏷️ [SECTOR] Sectors node activated with sectors: Technology | Software
```

### **Error Handling:**
- Database connection failures are logged but don't break the system
- Invalid queries fall back to general keyword matching
- Missing companies trigger fallback mapping (with query detection)

---

## 📊 **Data Flow Summary**

```
User Query → Keyword Analysis → Database Service → Company Data → Node Activation → Visualization
     ↓              ↓                ↓              ↓             ↓              ↓
"tech companies" → ["tech"] → getCompaniesBySector() → [Apple,MS,Google] → Company Node → Network Display
```

---

## 🔮 **Future Enhancements**

### **Potential Improvements:**
1. **Fuzzy Matching**: Handle typos in company/sector names
2. **Semantic Search**: Use AI to understand query intent
3. **Query Caching**: Cache frequent query results
4. **Real-time Updates**: Live database synchronization
5. **Custom Sectors**: User-defined sector groupings

---

## 📝 **Implementation Notes**

- **Thread Safety**: Database service uses singleton pattern
- **Memory Management**: Results are not persisted beyond session
- **Error Recovery**: System continues functioning even with database errors
- **Extensibility**: Easy to add new query types and database sources

---

*Last Updated: 2025-01-29*
*Version: 3.0*

# Query System Quick Reference

## 🚀 **Quick Start**

### **Query Types:**
```
Multi-Company:  "Apple, Microsoft, Google"
Sector-Based:   "technology companies earnings" 
Single Company: "Apple quarterly results"
```

### **Database Methods:**
```typescript
// Get specific company
await lookupService.findCompany("Apple");

// Get all companies in sector  
await lookupService.getCompaniesBySector("technology");

// Get all mappings
await lookupService.getAllCompanyMappings();
```

## 🎯 **Supported Sectors**

| Sector | Keywords |
|--------|----------|
| **Technology** | `technology`, `tech`, `software`, `hardware`, `it`, `computing` |
| **Healthcare** | `healthcare`, `pharmaceutical`, `pharma`, `biotech`, `medical` |
| **Finance** | `finance`, `financial`, `banking`, `insurance`, `fintech` |
| **Energy** | `energy`, `oil`, `gas`, `renewable`, `utilities` |
| **Retail** | `retail`, `consumer`, `ecommerce`, `shopping` |
| **Automotive** | `automotive`, `auto`, `transportation`, `logistics` |
| **Telecom** | `telecommunications`, `telecom`, `media`, `entertainment` |
| **Industrial** | `manufacturing`, `industrial`, `aerospace`, `defense` |
| **Real Estate** | `real estate`, `realestate`, `reit`, `property` |
| **Materials** | `materials`, `mining`, `chemicals`, `metals` |

## 🔄 **Processing Flow**

```
1. User types query
2. System analyzes for:
   - Multiple companies (commas, "and", "vs")
   - Sector keywords  
   - Single company names
3. Database lookup via DatabaseDrivenCompanyLookupService
4. Node activation (Company, Sectors, Peers)
5. Network visualization update
```

## 🗄️ **Database Schema**

```typescript
interface CompanyMapping {
  ticker: string;      // "AAPL"
  companyName: string; // "Apple Inc."
  sectorName: string;  // "Technology"
  description: string; // Optional
}
```

## 🐛 **Debug Console Logs**

```
🚀 MULTI-COMPANY DETECTION    // Multi-company processing
🏭 SECTOR-BASED DETECTION     // Sector processing  
🔄 DATABASE LOOKUP            // Single company fallback
🏷️ NODE ACTIVATION           // Node updates
🎯 ACTIVATION SUMMARY         // Final results
```

## ⚡ **Key Files**

- **`src/hooks/useNetworkState.ts`** - Main query logic
- **`src/services/databaseDrivenCompanyLookup.ts`** - Database service
- **`src/components/Workspace/NetworkVisualization/`** - Visual display

## 🎨 **Node Types**

- **Company**: Shows activated company names
- **Sectors**: Shows sector classifications  
- **Peers**: Shows related companies in same sectors

---

*For detailed documentation, see: `QUERY_SYSTEM_DATABASE_INTEGRATION.md`*

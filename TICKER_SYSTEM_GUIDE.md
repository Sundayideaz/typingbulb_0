# TypingBulb Ticker System - Quick Reference

## 🎯 How Ticker Activation Works

### User Types → System Response

| Input | Source | Result |
|-------|--------|--------|
| `"MSFT"` | projects.nodes JSON | Activates Microsoft node |
| `"atrs"` | keywords table | Activates ATRS_00291fa6 node |
| `"Technology"` | company_sectors | Activates all tech companies |
| `"microsoft"` | projects.nodes JSON | Finds MSFT, activates Microsoft |

## 🗄️ Data Sources (Priority Order)

### 1. **projects.nodes JSON** (Primary Source)
```json
{
  "Subject": {
    "keywords": [
      ["Microsoft", "MSFT"],
      ["Apple", "AAPL"],
      ["Transportation Company", "ATRS"]
    ]
  }
}
```
- **Contains**: 200+ standard tickers (MSFT, AAPL, NFLX, etc.)
- **Scope**: Per project
- **Format**: [Company Name, Ticker Symbol] pairs

### 2. **keywords table** (Project-Specific)
```sql
project_id | text | category | description
-----------|------|----------|------------
852e4a... | atrs | ticker   | Transportation
852e4a... | ctrs | ticker   | Custom ticker
```
- **Contains**: Custom project tickers
- **Scope**: Per project
- **Format**: Lowercase ticker symbols

### 3. **company_sectors table** (Global)
```sql
company_name | sector_name     | sector_category_id
-------------|-----------------|-------------------
atrs         | Transportation  | transport_001
microsoft    | Technology      | tech_001
cfil         | Technology      | tech_001
```
- **Contains**: Company-to-sector mappings
- **Scope**: Global (all projects)
- **Purpose**: Sector-based activation

## 🔧 Code Usage

### Basic Ticker Lookup
```typescript
import UniversalCompanyLookupService from '../services/universalCompanyLookup';

const service = UniversalCompanyLookupService.getInstance();
const company = await service.findCompany('MSFT', projectId);
// Returns: { ticker: 'MSFT', companyName: 'Microsoft', sectorName: 'Technology' }
```

### Sector-Based Lookup
```typescript
const sectorCompanies = await service.getCompaniesBySector('Technology', projectId);
// Returns: { sectorName: 'Technology', companies: [...] }
```

### Cache Management
```typescript
// Clear cache for project
service.clearCache(projectId);

// Cache automatically expires after 5 minutes
```

## 🏗️ Node Naming Convention

### Format: `[TICKER]_[UNIQUE_ID]`

| Ticker | Node Name | Company |
|--------|-----------|---------|
| ATRS | `ATRS_00291fa6` | Transportation Company |
| CTRS | `CTRS_96da3b53` | Custom Company |
| MSFT | `MSFT_12345678` | Microsoft |

## 🔍 Debugging Checklist

### Ticker Not Found?
1. ✅ Check `projects.nodes` JSON for ticker
2. ✅ Check `keywords` table for project
3. ✅ Verify project ID is correct
4. ✅ Check console logs for detailed info

### Node Not Activating?
1. ✅ Verify node exists: `SELECT * FROM nodes WHERE name LIKE 'TICKER_%'`
2. ✅ Check node naming convention
3. ✅ Confirm project scoping
4. ✅ Clear cache if needed

### Performance Issues?
1. ✅ Cache is enabled (5-minute TTL)
2. ✅ Database indexes are in place
3. ✅ Limit sector activation to 10 companies
4. ✅ Use project-specific queries

## 📊 Current Project Data

### Project: `852e4a25-d923-455f-9a29-583f143ce5be`

**Custom Tickers**:
- `atrs` → Transportation → `ATRS_00291fa6`
- `ctrs` → Custom → `CTRS_96da3b53`
- `itrs` → Custom → `ITRS_758ecbf8`
- `mats` → Materials → `MATS_345e99c8`

**Standard Tickers** (200+ available):
- `MSFT` → Microsoft → Technology
- `AAPL` → Apple → Technology
- `NFLX` → Netflix → Entertainment
- `GOOGL` → Google → Technology

## 🚀 Testing Commands

### Test Ticker Lookup
```javascript
// In browser console
const service = UniversalCompanyLookupService.getInstance();
await service.findCompany('MSFT', '852e4a25-d923-455f-9a29-583f143ce5be');
```

### Test Sector Lookup
```javascript
await service.getCompaniesBySector('Technology', '852e4a25-d923-455f-9a29-583f143ce5be');
```

### Clear Cache
```javascript
service.clearCache('852e4a25-d923-455f-9a29-583f143ce5be');
```

## 🔄 Data Flow Summary

```
User Input: "ATRS"
     ↓
UniversalCompanyLookupService
     ↓
1. Parse projects.nodes JSON
2. Query keywords table  
3. Query company_sectors table
4. Cache results (5 min)
     ↓
Return: { ticker: 'ATRS', companyName: 'Transportation Company', sectorName: 'Transportation' }
     ↓
NetworkControls.performUniversalActivation()
     ↓
Find node: "ATRS_00291fa6"
     ↓
Activate node in network
```

## 🎯 Key Benefits

- ✅ **Fully Database-Driven**: No hardcoded mappings
- ✅ **Multi-Tenant**: Project-specific data scoping
- ✅ **Comprehensive**: 200+ standard tickers + custom tickers
- ✅ **Fast**: 5-minute caching with automatic invalidation
- ✅ **Flexible**: Supports ticker, company name, and sector input
- ✅ **Scalable**: Efficient database queries with proper indexing

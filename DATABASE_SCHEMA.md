# TypingBulb 3.0 Database Schema Documentation

## Overview
TypingBulb uses Supabase (PostgreSQL) as its backend database. The system is multi-tenant with data scoped by project and user.

## Core Tables

### 1. `projects`
**Purpose**: Main project container with comprehensive ticker data
```sql
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id),
  nodes JSONB, -- Contains comprehensive ticker and company data
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Key Data Structure in `nodes` JSONB**:
```json
{
  "Subject": {
    "keywords": [
      ["Microsoft", "MSFT"],
      ["Apple", "AAPL"], 
      ["Netflix", "NFLX"],
      ["Transportation Company", "ATRS"],
      // ... hundreds more ticker-company pairs
    ]
  }
}
```

### 2. `nodes`
**Purpose**: Individual network nodes with ticker-based naming
```sql
CREATE TABLE nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  name TEXT NOT NULL, -- Format: "TICKER_UNIQUEID" (e.g., "ATRS_00291fa6")
  type TEXT DEFAULT 'default',
  position_x REAL,
  position_y REAL,
  is_active BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Naming Convention**: `[TICKER]_[UNIQUE_ID]`
- Examples: `ATRS_00291fa6`, `CTRS_96da3b53`, `MSFT_12345678`

### 3. `keywords`
**Purpose**: Project-specific keyword mappings
```sql
CREATE TABLE keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  text TEXT NOT NULL, -- Ticker symbol (lowercase: "atrs", "ctrs")
  category TEXT,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Examples**:
- `atrs` → Transportation sector ticker
- `ctrs` → Custom ticker
- `itrs` → Custom ticker

### 4. `company_sectors`
**Purpose**: Company-to-sector mappings
```sql
CREATE TABLE company_sectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name TEXT NOT NULL,
  sector_name TEXT NOT NULL, -- "Transportation", "Technology", "Pharmaceuticals"
  sector_category_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Examples**:
- `atrs` → `Transportation`
- `microsoft` → `Technology`
- `cfil` → `Technology`

## Data Flow Architecture

### Ticker Activation System

1. **User Input**: `"ATRS"` or `"atrs"`

2. **Lookup Process**:
   ```
   UniversalCompanyLookupService
   ├── Parse projects.nodes JSON for ticker mappings
   ├── Query keywords table (project-specific)
   ├── Query company_sectors table (global)
   └── Cache results per project (5-minute TTL)
   ```

3. **Node Activation**:
   ```
   Input: "ATRS"
   ├── Find ticker in projects.nodes: "ATRS" → "Transportation Company"
   ├── Find keyword: "atrs" in keywords table
   ├── Find company: "atrs" → "Transportation" sector
   └── Activate node: "ATRS_00291fa6"
   ```

### Multi-Tenant Scoping

**Project-Specific Data**:
- `projects.nodes` - Ticker mappings per project
- `keywords` - Keywords per project  
- `nodes` - Network nodes per project

**Global Data**:
- `company_sectors` - Shared company-sector mappings
- `auth.users` - User authentication

## Current Project Data

### Project ID: `852e4a25-d923-455f-9a29-583f143ce5be`

**Custom Tickers**:
- `atrs` → Transportation sector → Node: `ATRS_00291fa6`
- `ctrs` → Custom ticker → Node: `CTRS_96da3b53`
- `itrs` → Custom ticker → Node: `ITRS_758ecbf8`
- `mats` → Materials sector → Node: `MATS_345e99c8`

**Standard Tickers** (from projects.nodes JSON):
- `MSFT` → Microsoft → Technology
- `AAPL` → Apple → Technology
- `NFLX` → Netflix → Entertainment
- `GOOGL` → Google → Technology
- And hundreds more...

## Service Layer

### UniversalCompanyLookupService

**Primary Methods**:
```typescript
// Find company by ticker or name
findCompany(input: string, projectId: string): Promise<CompanyMapping | null>

// Get all companies in a sector
getCompaniesBySector(sectorName: string, projectId: string): Promise<SectorCompanies | null>

// Clear cache for project
clearCache(projectId: string): void
```

**Data Sources Priority**:
1. `projects.nodes` JSON (comprehensive ticker data)
2. `keywords` table (project-specific)
3. `company_sectors` table (sector mappings)

**Caching Strategy**:
- Per-project cache with 5-minute TTL
- Cache key: `company_mappings_${projectId}`
- Automatic invalidation on data changes

## Database Queries

### Get Project Ticker Data
```sql
SELECT nodes FROM projects WHERE id = $1;
```

### Get Project Keywords
```sql
SELECT text, description FROM keywords 
WHERE project_id = $1;
```

### Get Company Sectors
```sql
SELECT company_name, sector_name, sector_category_id 
FROM company_sectors;
```

### Get Project Nodes
```sql
SELECT id, name FROM nodes 
WHERE project_id = $1 AND name ILIKE $2;
```

## Environment Configuration

### Required Environment Variables
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Database Connection
```typescript
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_ANON_KEY!
);
```

## Security & RLS

### Row Level Security (RLS)
- Projects scoped by `user_id`
- Nodes scoped by `project_id`
- Keywords scoped by `project_id`
- Company sectors are global (no RLS)

### Authentication
- Supabase Auth integration
- JWT token-based authentication
- User session management

## Performance Considerations

### Indexing Strategy
```sql
-- Projects
CREATE INDEX idx_projects_user_id ON projects(user_id);

-- Nodes
CREATE INDEX idx_nodes_project_id ON nodes(project_id);
CREATE INDEX idx_nodes_name ON nodes(name);

-- Keywords
CREATE INDEX idx_keywords_project_id ON keywords(project_id);
CREATE INDEX idx_keywords_text ON keywords(text);

-- Company Sectors
CREATE INDEX idx_company_sectors_name ON company_sectors(company_name);
CREATE INDEX idx_company_sectors_sector ON company_sectors(sector_name);
```

### Caching Strategy
- In-memory cache per project
- 5-minute TTL to balance performance and data freshness
- Cache invalidation on data mutations

## Migration History

### Recent Changes
1. **Eliminated hardcoded ticker mappings** - Now fully database-driven
2. **Enhanced projects.nodes parsing** - Extract comprehensive ticker data from JSON
3. **Project-scoped caching** - Improved performance with per-project cache
4. **Unified lookup service** - Single service for all ticker/company/sector lookups

## Troubleshooting

### Common Issues

**No ticker found**:
- Check `projects.nodes` JSON structure
- Verify project ID is correct
- Check keyword exists in `keywords` table

**Node not activating**:
- Verify node naming convention: `TICKER_UNIQUEID`
- Check node exists in `nodes` table for project
- Confirm project scoping is correct

**Cache issues**:
- Clear cache: `UniversalCompanyLookupService.getInstance().clearCache(projectId)`
- Check cache TTL (5 minutes)
- Verify project ID consistency

### Debug Logging
```typescript
// Enable detailed logging
console.log('🔍 Ticker lookup for:', input);
console.log('📊 Found mapping:', companyMapping);
console.log('🎯 Node activation:', nodeName);
```

## Future Enhancements

### Planned Features
1. **Bulk ticker import** - CSV/Excel import for custom tickers
2. **Sector hierarchy** - Multi-level sector categorization
3. **Ticker aliases** - Multiple ticker symbols per company
4. **Historical data** - Track ticker changes over time
5. **API endpoints** - REST API for external integrations

### Schema Evolution
- Maintain backward compatibility
- Use database migrations for schema changes
- Version control for database changes
- Automated testing for data integrity

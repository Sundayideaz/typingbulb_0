# TypingBulb 6.0 Database Migration Guide

## 🎯 Overview

This guide will help you apply the database migrations to set up the normalized schema for TypingBulb 6.0. You have several options depending on your setup and preferences.

## 📋 Prerequisites

- ✅ Supabase project with admin access
- ✅ Environment variables configured (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
- ✅ Migration files ready (`01_normalized_schema.sql`, `02_database_functions.sql`)

## 🚀 Migration Options

### Option 1: Supabase Dashboard (Recommended)

This is the easiest and most reliable method:

#### Step 1: Access Supabase Dashboard
1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your TypingBulb project
3. Navigate to **SQL Editor** in the left sidebar

#### Step 2: Apply Schema Migration
1. Click **"New Query"**
2. Copy the entire contents of `supabase/migrations/01_normalized_schema.sql`
3. Paste into the SQL editor
4. Click **"Run"** button
5. ✅ Verify success message appears

#### Step 3: Apply Functions Migration
1. Click **"New Query"** again
2. Copy the entire contents of `supabase/migrations/02_database_functions.sql`
3. Paste into the SQL editor
4. Click **"Run"** button
5. ✅ Verify success message appears

#### Step 4: Verify Migration
1. Go to **Database** → **Tables** in the sidebar
2. ✅ Confirm you see these new tables:
   - `projects_v2`
   - `layers`
   - `keyword_categories`
   - `keywords`
   - `nodes`
   - `connections`
   - `node_keywords`
   - `node_categories`
   - `activation_history`

---

### Option 2: Command Line (Advanced)

If you have Supabase CLI installed:

#### Prerequisites
```bash
# Install Supabase CLI if not already installed
npm install -g supabase

# Login to Supabase
supabase login
```

#### Apply Migrations
```bash
# Navigate to your project directory
cd P:\TypingBulb\working-version2.0

# Link to your Supabase project (if not already linked)
supabase link --project-ref YOUR_PROJECT_ID

# Apply migrations
supabase db push

# Or apply individual migrations
supabase db reset --linked
```

---

### Option 3: Automated Script (Node.js)

Use the provided migration script:

#### Prerequisites
```bash
# Install dependencies
npm install @supabase/supabase-js

# Set environment variables
# Create .env file with:
VITE_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

#### Run Migration Script
```bash
# Compile and run TypeScript
npx tsx scripts/applyMigrations.ts

# Or if you have ts-node installed
npx ts-node scripts/applyMigrations.ts
```

---

## 🔍 Migration Verification

After applying migrations, verify everything is working:

### 1. Check Tables Created
Run this query in Supabase SQL Editor:
```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'projects_v2', 'layers', 'keyword_categories', 
    'keywords', 'nodes', 'connections', 
    'node_keywords', 'node_categories', 'activation_history'
  );
```

Expected result: 9 tables listed

### 2. Check Functions Created
```sql
SELECT routine_name 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
  AND routine_name IN (
    'search_keywords', 'search_categories', 'activate_nodes_by_keyword',
    'batch_import_gics', 'get_project_analytics', 'cleanup_old_activation_history',
    'migrate_legacy_project'
  );
```

Expected result: 7 functions listed

### 3. Check Indexes Created
```sql
SELECT indexname 
FROM pg_indexes 
WHERE schemaname = 'public' 
  AND indexname LIKE 'idx_%';
```

Expected result: Multiple indexes listed

### 4. Check RLS Policies
```sql
SELECT tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public';
```

Expected result: Multiple RLS policies for user data isolation

---

## 🐛 Troubleshooting

### Common Issues and Solutions

#### Issue: "Permission denied" errors
**Solution**: Ensure you're using the service role key, not the anon key for migrations.

#### Issue: "Table already exists" errors
**Solution**: The migrations use `CREATE TABLE IF NOT EXISTS`, so this should be safe. If you get conflicts, you may need to drop existing tables first.

#### Issue: "Function already exists" errors
**Solution**: The migrations use `CREATE OR REPLACE FUNCTION`, so this should overwrite existing functions.

#### Issue: Migration partially fails
**Solution**: 
1. Check which tables were created successfully
2. Manually run the remaining SQL statements
3. Use the verification queries above to check progress

#### Issue: RLS policies not working
**Solution**: Ensure your user has proper permissions and the policies are applied to the correct tables.

---

## 📊 Expected Schema Structure

After successful migration, your database will have:

### Core Tables
- **projects_v2**: Enhanced project table with metadata
- **layers**: Project layers with positioning
- **keyword_categories**: Hierarchical category system
- **keywords**: Normalized keyword storage with full-text search
- **nodes**: Enhanced node management
- **connections**: Optimized connection storage

### Association Tables
- **node_keywords**: Many-to-many relationship between nodes and keywords
- **node_categories**: Many-to-many relationship between nodes and categories

### Analytics Tables
- **activation_history**: Keyword activation tracking
- **project_analytics_view**: Pre-computed analytics view

### Key Features
- ✅ **Full-text search** with GIN indexes
- ✅ **Row-level security** for user data isolation
- ✅ **Optimized indexes** for common queries
- ✅ **Triggers** for automatic updates
- ✅ **Analytics views** for dashboard performance

---

## 🔄 Next Steps After Migration

1. **Test the Schema**: Use the verification queries above
2. **Update Application**: Start using the enhanced services
3. **Migrate Data**: Run the data migration for existing projects
4. **Monitor Performance**: Use the performance monitoring tools

---

## 🆘 Need Help?

If you encounter issues:

1. **Check Supabase Logs**: Dashboard → Settings → Logs
2. **Verify Permissions**: Ensure you have admin access to your project
3. **Manual Application**: Copy-paste SQL statements one by one in SQL Editor
4. **Contact Support**: Supabase has excellent documentation and support

---

## 📝 Migration Checklist

- [ ] Backup existing data (if any)
- [ ] Apply `01_normalized_schema.sql`
- [ ] Apply `02_database_functions.sql`
- [ ] Verify tables created (9 tables)
- [ ] Verify functions created (7 functions)
- [ ] Verify indexes created
- [ ] Verify RLS policies active
- [ ] Test basic queries
- [ ] Update application configuration
- [ ] Plan data migration for existing projects

Once all items are checked, your database is ready for TypingBulb 6.0! 🎉

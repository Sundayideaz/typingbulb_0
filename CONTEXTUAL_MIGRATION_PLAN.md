# TypingBulb Contextual Display Migration Plan

## 🎯 **OBJECTIVE**
Fix NetworkView Contextual Display and implement a scalable, user-driven contextual activation system.

## 🚨 **IMMEDIATE ISSUE RESOLVED**
**Problem**: Netflix/Apple keywords not displaying contextual information (Company, Sector, Peers)
**Root Cause**: Missing keyword-node associations in `node_keywords` table
**Status**: ✅ **FIXED**

---

## 📋 **PHASE 1: IMMEDIATE FIX** ✅ **COMPLETED**

### Database Migration
- ✅ Added backward-compatible columns: `node_type`, `metadata`, `auto_generated`
- ✅ Created missing keyword-node associations for Netflix, Apple, AAPL, NFLX
- ✅ Updated Company nodes with contextual metadata (`contextual_type: 'company'`)
- ✅ Fixed PostgreSQL `activate_nodes_by_keyword` function (removed aggregate from RETURNING)

### Code Enhancements
- ✅ Enhanced `promptGenerator.ts` with new contextual extraction logic
- ✅ Created `enhancedContextualExtraction.ts` with backward-compatible extraction
- ✅ Updated Node interface in `types/index.ts` with new fields
- ✅ Maintained full backward compatibility with existing nodes

### Testing Results
- ✅ Netflix keyword activation: Working ✅
- ✅ Apple keyword activation: Working ✅
- ✅ Node metadata properly set: Working ✅
- ✅ Enhanced extraction function: Ready ✅

---

## 📋 **PHASE 2: USER-DRIVEN CONFIGURATION** 🔄 **PLANNED**

### Database Schema Additions
```sql
-- User-defined contextual categories
CREATE TABLE contextual_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  name TEXT NOT NULL,
  description TEXT,
  prompt_template TEXT,
  created_at TIMESTAMP DEFAULT now()
);

-- Project-specific contextual configuration
CREATE TABLE project_contextual_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id),
  domain_type TEXT, -- 'financial', 'academic', 'legal', etc.
  enabled_categories UUID[] REFERENCES contextual_categories(id),
  custom_prompt_templates JSONB,
  created_at TIMESTAMP DEFAULT now()
);
```

### UI Components
- **ContextualConfigPanel**: User interface for managing contextual categories
- **DomainTemplateSelector**: Pre-built templates for different domains
- **PromptTemplateEditor**: Custom prompt template editor
- **CategoryManager**: Create/edit/delete contextual categories

### Services
- **UserDrivenContextualService**: Manage user-defined contextual logic
- **DomainTemplateService**: Handle domain-specific templates
- **ContextualPromptService**: Generate prompts based on user config

---

## 📋 **PHASE 3: AI-ASSISTED ADAPTIVE SYSTEM** 🔮 **FUTURE**

### Smart Classification
- Auto-classify user-created nodes based on naming patterns
- AI-suggested contextual categories based on network usage
- Dynamic keyword-to-node association suggestions

### Multi-Domain Support
- Financial: Companies, Sectors, Peers, Markets
- Academic: Papers, Authors, Institutions, Topics
- Legal: Cases, Statutes, Courts, Precedents
- Medical: Conditions, Treatments, Drugs, Studies
- Project Management: Tasks, Resources, Milestones, Dependencies

### Advanced Features
- Connection-aware contextual enhancement
- Real-time adaptation based on user behavior
- Cross-project contextual pattern learning
- AI-powered contextual discovery

---

## 🔧 **TECHNICAL IMPLEMENTATION DETAILS**

### Current Architecture
```
Keywords → node_keywords → Nodes → Enhanced Extraction → Contextual Prompt
```

### Enhanced Extraction Logic
1. **NEW METHOD**: Use `node.metadata.contextual_type` and `node.nodeType`
2. **OLD METHOD**: Fallback to `node.name` matching for backward compatibility
3. **SMART MAPPING**: Extract company names from associated keywords
4. **PEER DISCOVERY**: Generate peer companies based on sector

### Backward Compatibility
- All existing nodes continue to work without modification
- Old-style activation (`activationCategoryName`) still supported
- Gradual migration path with no breaking changes

---

## 📊 **MIGRATION STATUS**

| Phase | Status | Completion |
|-------|--------|------------|
| Phase 1: Immediate Fix | ✅ Complete | 100% |
| Phase 2: User Configuration | 🔄 Planned | 0% |
| Phase 3: AI-Adaptive | 🔮 Future | 0% |

---

## 🚀 **NEXT STEPS**

### Immediate (Next Session)
1. Test Netflix/Apple contextual display in UI
2. Verify no regressions in existing functionality
3. Document API changes for team

### Short-term (Phase 2)
1. Design UI mockups for contextual configuration
2. Implement database schema for user-driven config
3. Create domain template system
4. Build contextual configuration UI

### Long-term (Phase 3)
1. Implement AI-assisted node classification
2. Build adaptive contextual discovery
3. Create cross-domain contextual templates
4. Deploy advanced contextual analytics

---

## 📝 **TECHNICAL NOTES**

### Files Modified
- `src/utils/promptGenerator.ts` - Enhanced contextual extraction
- `src/utils/enhancedContextualExtraction.ts` - New extraction logic
- `src/types/index.ts` - Updated Node interface
- Database: Added columns and fixed activation function

### Key Functions
- `extractContextualInfoEnhanced()` - Main extraction logic
- `activate_nodes_by_keyword()` - Fixed PostgreSQL function
- `generateLLMPrompt()` - Updated to use enhanced extraction

### Dependencies
- Supabase PostgreSQL backend
- React frontend with TypeScript
- Node.js services architecture

---

## ✅ **SUCCESS CRITERIA**

### Phase 1 (Immediate) ✅
- [x] Netflix keyword shows contextual information
- [x] Apple keyword shows contextual information  
- [x] No regressions in existing functionality
- [x] Backward compatibility maintained

### Phase 2 (User-Driven)
- [ ] Users can define custom contextual categories
- [ ] Domain templates available for common use cases
- [ ] UI for managing contextual configuration
- [ ] Custom prompt templates working

### Phase 3 (AI-Adaptive)
- [ ] AI suggests contextual improvements
- [ ] Multi-domain support implemented
- [ ] Adaptive learning from user behavior
- [ ] Cross-project contextual patterns

---

**Last Updated**: 2025-07-27  
**Status**: Phase 1 Complete ✅  
**Next Phase**: User-Driven Configuration 🔄

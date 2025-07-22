# TypingBulb 3.0 - Enhanced AI Network Visualization

A sophisticated React-based application for dynamic keyword network visualization with AI-powered prompt enhancement.

## 🚀 Key Features

### ✨ Dynamic Network Visualization
- Interactive keyword network with multi-layer visualization
- Real-time node activation and relationship mapping
- Multi-word keyword search with intelligent categorization
- Company, sector, and peer context extraction

### 🤖 AI-Powered Prompt Enhancement
- **Dynamic Sector Context**: Automatically extracts sector information from activated nodes
- **Peer Company Analysis**: Includes comprehensive peer comparisons in AI prompts
- **Mandatory Instructions**: Strong LLM guidance for consistent, detailed responses
- **Multi-Provider Support**: OpenAI, Claude, Gemini, Perplexity integration

### 💾 Advanced Data Management
- Supabase backend with Row Level Security (RLS)
- Enhanced prompt persistence with node linking
- Comprehensive tagging and categorization system
- Real-time data synchronization

## 🛠️ Technology Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS, Lucide React icons
- **Backend**: Supabase (PostgreSQL, Auth, Real-time)
- **AI Integration**: Multiple provider support with secure API key management
- **Visualization**: Custom D3.js-based network rendering

## 📋 Prerequisites

- Node.js 18+
- npm or yarn
- Supabase account and project
- AI provider API keys (OpenAI, Claude, etc.)

## 🚀 Quick Start

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd TypingBulb-3.0-Clean
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment setup**
   ```bash
   cp .env.example .env
   # Add your Supabase and AI provider credentials
   ```

4. **Database setup**
   ```bash
   # Run the database migrations in your Supabase SQL Editor
   # Files located in: database/migrations/
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

## 🗄️ Database Schema

The application uses several key tables:
- `projects` - Project management
- `nodes` - Network node data
- `keywords` - Keyword definitions and categories
- `prompt_enhancements` - AI prompt storage with metadata
- `prompt_enhancement_categories` - Enhancement categorization

## 🎯 Core Functionality

### Network Activation
1. Search for keywords (supports multi-word queries)
2. Nodes activate based on category matches
3. Sector and peer information extracted automatically

### AI Prompt Enhancement
1. Enhanced prompts generated with contextual information
2. Mandatory sector analysis and peer comparisons included
3. Prompts saved to database with node linking
4. Real-time preview in AI prompt panel

### Data Management
- Comprehensive keyword categorization system
- Node relationship management
- Project-based data organization
- User authentication and data isolation

## 🔧 Configuration

### Environment Variables
```env
VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### AI Provider Setup
- Configure API keys in the application settings
- Supports multiple providers simultaneously
- Secure local storage of credentials

## 📊 Features in Detail

### Enhanced Prompt Generation
- **Dynamic Context Extraction**: Company, sector, peer data from activated nodes
- **Strong LLM Instructions**: Mandatory requirements for comprehensive analysis
- **Placeholder-Driven**: Context adapts based on network state
- **Database Persistence**: Enhanced prompts saved with metadata

### Network Visualization
- **Multi-Layer Support**: Organize data across different conceptual layers
- **Real-Time Updates**: Immediate visual feedback on interactions
- **Category-Based Activation**: Intelligent keyword matching and node activation
- **Relationship Mapping**: Visual connections between related concepts

## 🚀 Recent Enhancements

- ✅ Dynamic sector and peer context in AI prompts
- ✅ Fixed multi-word keyword search activation
- ✅ Enhanced database schema with proper column structure
- ✅ Improved prompt enhancement persistence
- ✅ Strengthened LLM instruction compliance
- ✅ Real-time enhanced prompt preview

## 📝 License

This project is proprietary software. All rights reserved.

## 🤝 Contributing

This is a private project. For questions or suggestions, please contact the development team.

# NetworkView Modular Architecture

This directory contains the new modular implementation of the NetworkView component, designed to replace the monolithic `NetworkView.tsx` file with a clean, maintainable, and scalable architecture.

## 🏗️ Architecture Overview

The modular NetworkView is built with the following principles:
- **Single Responsibility**: Each component has one clear purpose
- **Separation of Concerns**: UI, business logic, and state management are separated
- **Reusability**: Components can be used independently
- **Testability**: Each module can be tested in isolation
- **Performance**: Optimized for minimal re-renders and code splitting

## 📁 Directory Structure

```
NetworkViewModular/
├── index.tsx                    # Main orchestrator component
├── README.md                    # This documentation
├── hooks/                       # Custom hooks for logic
│   ├── useNetworkViewState.ts   # Centralized state management
│   └── useResponsiveLayout.ts   # Responsive behavior
├── components/                  # UI components
│   ├── Layout/
│   │   └── PrimaryToolbar.tsx   # Main toolbar component
│   └── Controls/
│       └── TokenLimitSelector.tsx # Token limit selection
├── services/                    # Business logic (planned)
│   ├── aiService.ts            # AI integration service
│   ├── networkService.ts       # Network operations
│   └── storageService.ts       # Local storage management
├── types/                       # TypeScript definitions
│   ├── networkView.types.ts    # Main component types
│   ├── ai.types.ts             # AI-related types
│   └── ui.types.ts             # UI component types
└── utils/                       # Helper functions
    ├── constants.ts            # Application constants
    └── helpers.ts              # Utility functions
```

## 🎯 Key Features

### 1. Centralized State Management
- Single source of truth for all NetworkView state
- Reducer-based state updates for predictability
- Automatic persistence of user preferences
- Optimized selectors for performance

### 2. Responsive Design
- Mobile-first approach
- Adaptive layouts for different screen sizes
- Touch gesture support
- Accessibility considerations

### 3. Modular Components
- **PrimaryToolbar**: Clean header with project info and actions
- **TokenLimitSelector**: Configurable AI response length
- **ControlsPanel**: Collapsible sidebar with all controls
- **AIPanel**: Dedicated AI interaction panel

### 4. Type Safety
- Comprehensive TypeScript definitions
- Strict type checking for all props and state
- IntelliSense support for better DX

## 🚀 Usage

### Basic Implementation

```tsx
import ModularNetworkView from './NetworkViewModular';

function App() {
  return <ModularNetworkView />;
}
```

### Using Individual Components

```tsx
import { PrimaryToolbar } from './NetworkViewModular/components/Layout/PrimaryToolbar';
import { TokenLimitSelector } from './NetworkViewModular/components/Controls/TokenLimitSelector';

function CustomLayout() {
  return (
    <div>
      <PrimaryToolbar
        projectName="My Project"
        mode="interactive"
        onModeChange={handleModeChange}
        onAIToggle={handleAIToggle}
        onSettingsOpen={handleSettingsOpen}
      />
      <TokenLimitSelector
        value="detailed"
        onChange={handleTokenLimitChange}
      />
    </div>
  );
}
```

### Using Hooks

```tsx
import { useNetworkViewState } from './NetworkViewModular/hooks/useNetworkViewState';
import { useResponsiveLayout } from './NetworkViewModular/hooks/useResponsiveLayout';

function CustomComponent() {
  const { state, actions } = useNetworkViewState();
  const { isMobile, isTablet } = useResponsiveLayout();

  return (
    <div>
      <p>Current mode: {state.mode}</p>
      <p>Device: {isMobile ? 'Mobile' : isTablet ? 'Tablet' : 'Desktop'}</p>
      <button onClick={() => actions.setMode('interactive')}>
        Switch to Interactive
      </button>
    </div>
  );
}
```

## 🔧 State Management

The modular NetworkView uses a centralized state management system:

```tsx
interface NetworkViewState {
  // UI State
  mode: 'analysis' | 'interactive';
  showInactive: boolean;
  zoomLevel: number;
  showLabels: boolean;
  
  // AI State
  tokenLimit: 'quick' | 'detailed' | 'comprehensive';
  selectedAIProvider: 'openai' | 'claude' | 'perplexity' | 'gemini';
  aiResponse: string;
  isLoadingAI: boolean;
  
  // Input State
  keyword: string;
  searchTerm: string;
  isProcessing: boolean;
  
  // Panel State
  showAIPanel: boolean;
  showControlsPanel: boolean;
  // ... more state
}
```

## 📱 Responsive Behavior

The modular system adapts to different screen sizes:

- **Mobile (< 768px)**: Compact toolbar, overlay controls, full-width panels
- **Tablet (768px - 1024px)**: Adaptive panel widths, touch-friendly controls
- **Desktop (> 1024px)**: Full feature set, resizable panels, keyboard shortcuts

## 🎨 Theming

Components support both light and dark themes using Tailwind CSS:

```tsx
// Light theme classes
className="bg-white text-slate-800 border-slate-200"

// Dark theme classes  
className="dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
```

## 🧪 Testing

Each component is designed for easy testing:

```tsx
import { render, screen } from '@testing-library/react';
import { PrimaryToolbar } from './components/Layout/PrimaryToolbar';

test('renders project name', () => {
  render(
    <PrimaryToolbar
      projectName="Test Project"
      mode="interactive"
      onModeChange={jest.fn()}
      onAIToggle={jest.fn()}
      onSettingsOpen={jest.fn()}
    />
  );
  
  expect(screen.getByText('Test Project')).toBeInTheDocument();
});
```

## 🔄 Migration from Legacy

To migrate from the existing NetworkView.tsx:

1. **Import the modular version**:
   ```tsx
   import ModularNetworkView from './NetworkViewModular';
   ```

2. **Replace the component**:
   ```tsx
   // Old
   <NetworkView />
   
   // New
   <ModularNetworkView />
   ```

3. **Update any direct state access** to use the new hooks
4. **Test thoroughly** to ensure feature parity

## 📈 Performance Benefits

- **Reduced bundle size**: Tree-shaking removes unused components
- **Faster renders**: Optimized re-render patterns
- **Code splitting**: Components can be lazy-loaded
- **Memory efficiency**: Better garbage collection

## 🛠️ Development

### Adding New Components

1. Create component in appropriate subfolder
2. Add TypeScript types to `types/` directory
3. Export from component's index file
4. Add tests
5. Update documentation

### Adding New Hooks

1. Create hook in `hooks/` directory
2. Add return type interface to `types/`
3. Add tests
4. Document usage examples

### Adding New Services

1. Create service in `services/` directory
2. Add service interface to `types/`
3. Integrate with existing hooks
4. Add error handling
5. Add tests

## 🐛 Troubleshooting

### Common Issues

1. **TypeScript errors**: Ensure all types are properly imported
2. **State not updating**: Check if using actions from useNetworkViewState
3. **Responsive issues**: Verify useResponsiveLayout hook is working
4. **Performance issues**: Use React DevTools to identify re-render causes

### Debug Mode

Enable debug logging:

```tsx
// In development
if (process.env.NODE_ENV === 'development') {
  console.log('NetworkView State:', state);
}
```

## 🚀 Future Enhancements

Planned improvements:
- [ ] Keyboard shortcuts system
- [ ] Drag & drop interface
- [ ] Advanced theming system
- [ ] Plugin architecture
- [ ] Real-time collaboration
- [ ] Voice commands
- [ ] Gesture recognition
- [ ] Advanced analytics

## 📝 Contributing

When contributing to the modular NetworkView:

1. Follow the established patterns
2. Add comprehensive TypeScript types
3. Include tests for new functionality
4. Update documentation
5. Ensure responsive design
6. Test across different devices

## 📄 License

This modular architecture is part of the TypingBulb project and follows the same licensing terms.

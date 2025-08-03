# PowerShell script to set up the modular NetworkView folder structure
$basePath = "src\components\Workspace\NetworkViewModular"

# Create main directories
$directories = @(
    "$basePath\hooks",
    "$basePath\types",
    "$basePath\components\Layout",
    "$basePath\components\Network",
    "$basePath\components\Controls",
    "$basePath\components\Input",
    "$basePath\components\AI"
)

foreach ($dir in $directories) {
    if (-not (Test-Path $dir)) {
        Write-Host "Creating directory: $dir"
        New-Item -Path $dir -ItemType Directory -Force
    } else {
        Write-Host "Directory already exists: $dir"
    }
}

# Create README file
$readmePath = "$basePath\MODULAR_NETWORKVIEW_README.md"
$readmeContent = @"
# Modular NetworkView

This is a modular implementation of the NetworkView component, designed to:

1. Remove the bottom panel utility
2. Move token limit controls to the Interactive Controls panel
3. Add mobile-responsive design
4. Improve code maintainability through modular architecture

## Folder Structure

- `/hooks` - Custom hooks for state management and UI logic
- `/types` - TypeScript interfaces and types
- `/components` - UI components organized by function:
  - `/Layout` - Main layout components
  - `/Network` - Network visualization components
  - `/Controls` - Control panels and inputs
  - `/Input` - Keyword and search inputs
  - `/AI` - AI-related components (prompts, responses)

## How to Use

Import the main component from `CleanIndex.tsx`:

```tsx
import { CleanModularNetworkView } from './NetworkViewModular/CleanIndex';
```

## Development Status

This is a work in progress and is being developed in parallel with the existing NetworkView.
"@

Set-Content -Path $readmePath -Value $readmeContent
Write-Host "Created README at: $readmePath"

Write-Host "Setup complete!"

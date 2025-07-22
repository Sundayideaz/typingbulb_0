const fs = require('fs');
const path = require('path');

// Path to the file with TypeScript errors
const filePath = path.join(__dirname, 'src', 'utils', 'supabaseProjectStorage.ts');

// Read the file content
let content = fs.readFileSync(filePath, 'utf8');

// Regular expression to find settings objects without keywordDebounceDelay
const regex = /settings:\s*{\s*autoSave:\s*true,\s*theme:\s*'light',\s*visualizationMode:\s*'standard',\s*defaultLayer:\s*0,\s*layers:/g;

// Replace with settings that include keywordDebounceDelay
const replacement = `settings: {
        autoSave: true,
        theme: 'light',
        visualizationMode: 'standard',
        defaultLayer: 0,
        keywordDebounceDelay: 500, // Default debounce delay
        layers:`;

// Apply the replacement
const updatedContent = content.replace(regex, replacement);

// Write the updated content back to the file
fs.writeFileSync(filePath, updatedContent, 'utf8');

console.log('Settings objects updated with keywordDebounceDelay property');

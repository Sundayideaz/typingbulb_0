import fs from 'fs';
import path from 'path';

// Files that are definitely entry points
const entryPoints = [
  'src/main.tsx',
  'src/App.tsx',
  'src/components/Workspace/WorkspaceInterface.tsx'
];

const usedFiles = new Set();
const srcDir = 'src';

function extractImports(content, filePath) {
  const imports = [];
  const importRegex = /import\s+(?:.*?\s+from\s+)?['"`]([^'"`]+)['"`]/g;
  let match;
  
  while ((match = importRegex.exec(content)) !== null) {
    let importPath = match[1];
    
    // Skip external packages
    if (!importPath.startsWith('.') && !importPath.startsWith('/')) {
      continue;
    }
    
    // Resolve relative paths
    if (importPath.startsWith('.')) {
      const dir = path.dirname(filePath);
      importPath = path.resolve(dir, importPath);
    }
    
    // Normalize path separators
    importPath = importPath.replace(/\\/g, '/');
    
    // Try different extensions
    const extensions = ['', '.ts', '.tsx', '.js', '.jsx'];
    for (const ext of extensions) {
      const fullPath = importPath + ext;
      if (fs.existsSync(fullPath)) {
        imports.push(fullPath);
        break;
      }
      
      // Try index files
      const indexPath = path.join(importPath, 'index' + ext);
      if (fs.existsSync(indexPath)) {
        imports.push(indexPath);
        break;
      }
    }
  }
  
  return imports;
}

function analyzeFile(filePath) {
  if (usedFiles.has(filePath) || !fs.existsSync(filePath)) {
    return;
  }
  
  usedFiles.add(filePath);
  console.log(`Analyzing: ${filePath}`);
  
  try {
    const content = fs.readFileSync(filePath, 'utf8');
    const imports = extractImports(content, filePath);
    
    for (const importPath of imports) {
      analyzeFile(importPath);
    }
  } catch (error) {
    console.error(`Error analyzing ${filePath}:`, error.message);
  }
}

// Start analysis from entry points
console.log('Starting dependency analysis...\n');

for (const entryPoint of entryPoints) {
  if (fs.existsSync(entryPoint)) {
    analyzeFile(entryPoint);
  }
}

console.log(`\nAnalysis complete. Found ${usedFiles.size} used files.\n`);

// Get all TypeScript/JavaScript files in src
function getAllSourceFiles(dir) {
  const files = [];
  const items = fs.readdirSync(dir);
  
  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      files.push(...getAllSourceFiles(fullPath));
    } else if (/\.(ts|tsx|js|jsx)$/.test(item)) {
      files.push(fullPath);
    }
  }
  
  return files;
}

const allFiles = getAllSourceFiles(srcDir);
const unusedFiles = allFiles.filter(file => !usedFiles.has(file));

console.log('UNUSED FILES:');
console.log('=============');
unusedFiles.forEach(file => {
  const stats = fs.statSync(file);
  const sizeKB = (stats.size / 1024).toFixed(1);
  console.log(`${file} (${sizeKB} KB)`);
});

console.log(`\nSUMMARY:`);
console.log(`Total files: ${allFiles.length}`);
console.log(`Used files: ${usedFiles.size}`);
console.log(`Unused files: ${unusedFiles.length}`);

const totalSize = unusedFiles.reduce((sum, file) => {
  return sum + fs.statSync(file).size;
}, 0);

console.log(`Total unused file size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);

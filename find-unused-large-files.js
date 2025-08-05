import fs from 'fs';
import path from 'path';

// Known unused large files based on our analysis
const suspectedUnusedFiles = [
  'src/components/Workspace/NetworkView.tsx',
  'src/components/Workspace/NetworkView.backup.tsx', 
  'src/components/Workspace/NetworkView.fixed.tsx',
  'src/components/Mobile/MobileNetworkView.tsx',
  'src/components/Workspace/backup/',
  'src/components/Workspace/NetworkViewModular/', // Entire directory might be unused
];

console.log('LARGE POTENTIALLY UNUSED FILES:');
console.log('================================');

for (const filePath of suspectedUnusedFiles) {
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    if (stats.isFile()) {
      const sizeKB = (stats.size / 1024).toFixed(1);
      const lines = fs.readFileSync(filePath, 'utf8').split('\n').length;
      console.log(`${filePath}: ${sizeKB} KB (${lines} lines)`);
    } else if (stats.isDirectory()) {
      // Calculate directory size
      let totalSize = 0;
      let totalFiles = 0;
      
      function calculateDirSize(dir) {
        const items = fs.readdirSync(dir);
        for (const item of items) {
          const itemPath = path.join(dir, item);
          const itemStats = fs.statSync(itemPath);
          if (itemStats.isFile()) {
            totalSize += itemStats.size;
            totalFiles++;
          } else if (itemStats.isDirectory()) {
            calculateDirSize(itemPath);
          }
        }
      }
      
      calculateDirSize(filePath);
      const sizeMB = (totalSize / 1024 / 1024).toFixed(2);
      console.log(`${filePath}: ${sizeMB} MB (${totalFiles} files)`);
    }
  } else {
    console.log(`${filePath}: NOT FOUND`);
  }
}

// Check specific large files we know about
const knownLargeFiles = [
  'src/components/Workspace/NetworkView.tsx',
  'src/hooks/useNetworkState.ts',
  'src/components/Management/KeywordCategoriesManager.tsx',
  'src/components/Workspace/ProjectsView.tsx'
];

console.log('\nKNOWN LARGE FILES STATUS:');
console.log('=========================');

for (const filePath of knownLargeFiles) {
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    const sizeKB = (stats.size / 1024).toFixed(1);
    const lines = fs.readFileSync(filePath, 'utf8').split('\n').length;
    console.log(`${filePath}: ${sizeKB} KB (${lines} lines)`);
  }
}

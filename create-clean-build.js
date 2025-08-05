import fs from 'fs';
import path from 'path';

// Files and directories to archive (not delete, just move to archive)
const filesToArchive = [
  // Legacy NetworkView files
  'src/components/Workspace/NetworkView.tsx',
  'src/components/Workspace/NetworkView.backup.tsx', 
  'src/components/Workspace/NetworkView.fixed.tsx',
  
  // Backup directories
  'src/components/Workspace/backup/',
  
  // Test and development files
  'src/components/Workspace/NetworkViewModular/', // Entire modular test directory
  'src/components/Mobile/MobileNetworkView.tsx', // If not being used
  
  // Analysis scripts (these)
  'analyze-dependencies.js',
  'find-unused-large-files.js',
  'create-clean-build.js'
];

const archiveDir = 'archived-code';

console.log('Creating clean production build...\n');

// Create archive directory
if (!fs.existsSync(archiveDir)) {
  fs.mkdirSync(archiveDir, { recursive: true });
  console.log(`Created archive directory: ${archiveDir}`);
}

let totalSaved = 0;
let filesArchived = 0;

for (const filePath of filesToArchive) {
  if (fs.existsSync(filePath)) {
    const stats = fs.statSync(filePath);
    const archivePath = path.join(archiveDir, filePath);
    
    // Create archive subdirectories
    const archiveSubDir = path.dirname(archivePath);
    if (!fs.existsSync(archiveSubDir)) {
      fs.mkdirSync(archiveSubDir, { recursive: true });
    }
    
    if (stats.isFile()) {
      // Move file
      fs.renameSync(filePath, archivePath);
      totalSaved += stats.size;
      filesArchived++;
      console.log(`✓ Archived: ${filePath} (${(stats.size / 1024).toFixed(1)} KB)`);
    } else if (stats.isDirectory()) {
      // Move directory
      fs.renameSync(filePath, archivePath);
      
      // Calculate directory size
      function calculateDirSize(dir) {
        let size = 0;
        let count = 0;
        const items = fs.readdirSync(dir);
        for (const item of items) {
          const itemPath = path.join(dir, item);
          const itemStats = fs.statSync(itemPath);
          if (itemStats.isFile()) {
            size += itemStats.size;
            count++;
          } else if (itemStats.isDirectory()) {
            const subResult = calculateDirSize(itemPath);
            size += subResult.size;
            count += subResult.count;
          }
        }
        return { size, count };
      }
      
      const { size, count } = calculateDirSize(archivePath);
      totalSaved += size;
      filesArchived += count;
      console.log(`✓ Archived: ${filePath} (${(size / 1024).toFixed(1)} KB, ${count} files)`);
    }
  } else {
    console.log(`⚠ Not found: ${filePath}`);
  }
}

console.log(`\n📊 CLEANUP SUMMARY:`);
console.log(`Files archived: ${filesArchived}`);
console.log(`Space saved: ${(totalSaved / 1024 / 1024).toFixed(2)} MB`);
console.log(`Archive location: ${archiveDir}/`);

// Update the workspace index.ts to remove NetworkView export
const workspaceIndexPath = 'src/components/Workspace/index.ts';
if (fs.existsSync(workspaceIndexPath)) {
  let content = fs.readFileSync(workspaceIndexPath, 'utf8');
  
  // Remove NetworkView import and export
  content = content.replace(/import NetworkView from '\.\/NetworkView';\n?/, '');
  content = content.replace(/,?\s*NetworkView,?/, '');
  content = content.replace(/NetworkView,?\s*/, '');
  
  fs.writeFileSync(workspaceIndexPath, content);
  console.log(`✓ Updated: ${workspaceIndexPath} (removed NetworkView export)`);
}

console.log(`\n🎉 Clean build created! The application now uses only the modular architecture.`);
console.log(`\n📁 To restore archived files if needed:`);
console.log(`   Copy files from ${archiveDir}/ back to their original locations`);

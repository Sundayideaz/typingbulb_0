// Custom build script to bypass Rollup issues on Vercel
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

console.log('Starting custom build process...');

try {
  // Create a temporary package.json without Rollup
  const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
  
  // Save original dependencies
  const originalDependencies = { ...packageJson.dependencies };
  
  // Remove rollup from dependencies
  if (packageJson.dependencies.rollup) {
    delete packageJson.dependencies.rollup;
    console.log('Removed rollup from dependencies');
  }
  
  // Write the modified package.json
  fs.writeFileSync('./package.json.bak', JSON.stringify(packageJson, null, 2));
  
  // Run vite build directly
  console.log('Running vite build...');
  execSync('npx vite build', { stdio: 'inherit' });
  
  console.log('Build completed successfully!');
  
  // Restore original package.json
  fs.renameSync('./package.json.bak', './package.json');
  
} catch (error) {
  console.error('Build failed:', error);
  process.exit(1);
}

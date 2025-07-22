// ESBuild configuration for Vercel deployment
// This completely bypasses Rollup and its native module dependencies
const esbuild = require('esbuild');
const path = require('path');
const fs = require('fs');

async function build() {
  try {
    console.log('Starting ESBuild for Vercel deployment...');
    
    // Ensure dist directory exists
    if (!fs.existsSync('dist')) {
      fs.mkdirSync('dist', { recursive: true });
    }
    
    // Copy index.html to dist
    fs.copyFileSync('index.html', 'dist/index.html');
    
    // Copy public assets if they exist
    if (fs.existsSync('public')) {
      const copyRecursiveSync = (src, dest) => {
        const exists = fs.existsSync(src);
        const stats = exists && fs.statSync(src);
        const isDirectory = exists && stats.isDirectory();
        if (isDirectory) {
          if (!fs.existsSync(dest)) {
            fs.mkdirSync(dest);
          }
          fs.readdirSync(src).forEach(childItemName => {
            copyRecursiveSync(path.join(src, childItemName), path.join(dest, childItemName));
          });
        } else {
          fs.copyFileSync(src, dest);
        }
      };
      copyRecursiveSync('public', 'dist');
    }
    
    // Build with ESBuild
    await esbuild.build({
      entryPoints: ['src/main.tsx'],
      bundle: true,
      outfile: 'dist/assets/index.js',
      format: 'esm',
      target: 'es2020',
      minify: true,
      sourcemap: true,
      define: {
        'process.env.NODE_ENV': '"production"',
        'global': 'globalThis'
      },
      loader: {
        '.tsx': 'tsx',
        '.ts': 'ts',
        '.jsx': 'jsx',
        '.js': 'js',
        '.css': 'css',
        '.svg': 'dataurl',
        '.png': 'dataurl',
        '.jpg': 'dataurl',
        '.jpeg': 'dataurl',
        '.gif': 'dataurl'
      },
      external: [],
      jsxFactory: 'React.createElement',
      jsxFragment: 'React.Fragment'
    });
    
    // Update index.html to reference the built file
    let html = fs.readFileSync('dist/index.html', 'utf8');
    html = html.replace(
      '<script type="module" src="/src/main.tsx"></script>',
      '<script type="module" src="/assets/index.js"></script>'
    );
    fs.writeFileSync('dist/index.html', html);
    
    console.log('ESBuild completed successfully!');
  } catch (error) {
    console.error('ESBuild failed:', error);
    process.exit(1);
  }
}

build();

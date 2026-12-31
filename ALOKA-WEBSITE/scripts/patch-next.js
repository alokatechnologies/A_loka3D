const fs = require('fs');
const path = require('path');

// Only apply the Windows OneDrive reparse-point workaround on Windows hosts
if (process.platform !== 'win32') {
  process.exit(0);
}

const targetFiles = [
  path.join(__dirname, '../node_modules/next/dist/lib/recursive-delete.js'),
  path.join(__dirname, '../node_modules/next/dist/esm/lib/recursive-delete.js')
];

targetFiles.forEach(targetFile => {
  if (!fs.existsSync(targetFile)) return;
  let code = fs.readFileSync(targetFile, 'utf8');

  // Fix Windows OneDrive reparse point EINVAL bug on readlink
  if (!code.includes('// OneDrive patch')) {
    code = code.replace(
      /const linkPath = await (_fs\.promises|promises)\.readlink\(absolutePath\);[\s\S]*?isDirectory = stats\.isDirectory\(\);\s*\}\s*catch\s*\{\}/g,
      (match) => `// OneDrive patch
            try {
                ${match}
            } catch {
                try {
                    const stats = await (_fs ? _fs.promises.stat(absolutePath) : promises.stat(absolutePath));
                    isDirectory = stats.isDirectory();
                } catch {}
            }`
    );
    fs.writeFileSync(targetFile, code, 'utf8');
    console.log('[Patch] Applied Windows/OneDrive reparse point fix to:', path.basename(targetFile));
  }
});

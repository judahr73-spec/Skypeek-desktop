const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

module.exports = async (context) => {
  if (process.platform !== 'win32') return;

  const cacheRoot = path.join(process.env.LOCALAPPDATA || '', 'electron-builder', 'Cache', 'winCodeSign');
  const candidates = [];

  if (fs.existsSync(cacheRoot)) {
    for (const entry of fs.readdirSync(cacheRoot, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const candidate = path.join(cacheRoot, entry.name, 'rcedit-x64.exe');
      if (fs.existsSync(candidate)) candidates.push(candidate);
    }
  }

  if (candidates.length === 0) {
    throw new Error(`Unable to find rcedit-x64.exe under ${cacheRoot}`);
  }

  const rcedit = candidates.sort().at(-1);
  const executable = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);

  execFileSync(rcedit, [
    executable,
    '--set-version-string', 'FileDescription', 'SkyPeek',
    '--set-version-string', 'ProductName', 'SkyPeek',
    '--set-version-string', 'InternalName', 'SkyPeek',
    '--set-version-string', 'OriginalFilename', 'SkyPeek.exe',
    '--set-file-version', '1.0.3',
    '--set-product-version', '1.0.3',
    '--set-icon', path.join(context.packager.projectDir, 'icon.ico')
  ], { stdio: 'inherit' });
};

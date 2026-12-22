const path = require('path');
const { rcedit } = require('rcedit');

module.exports = async (context) => {
  if (context.electronPlatformName !== 'win32') return;

  const executable = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.exe`);
  await rcedit(executable, {
    'version-string': {
      FileDescription: 'SkyPeek',
      ProductName: 'SkyPeek',
      InternalName: 'SkyPeek',
      OriginalFilename: 'SkyPeek.exe'
    },
    'file-version': context.packager.appInfo.version,
    'product-version': context.packager.appInfo.version,
    icon: path.join(context.packager.projectDir, 'icon.ico')
  });
};

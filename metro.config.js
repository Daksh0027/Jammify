const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Enable package exports to resolve modern ESM/conditional exports like @clerk/shared/error
config.resolver.unstable_enablePackageExports = true;

// Workaround for Metro on Windows failing to resolve wildcard package exports for @clerk/shared
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName.startsWith('@clerk/shared/')) {
    const subPath = moduleName.replace('@clerk/shared/', '');
    const absolutePath = path.join(
      __dirname,
      'node_modules/@clerk/shared/dist',
      subPath
    );
    return context.resolveRequest(context, absolutePath, platform);
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;


// Based on the standard Joplin plugin build configuration.
/* eslint-disable no-console */

const path = require('path');
const crypto = require('crypto');
const fs = require('fs-extra');
const chalk = require('chalk');
const CopyPlugin = require('copy-webpack-plugin');
const tar = require('tar');
const glob = require('glob');
const execSync = require('child_process').execSync;
const allPossibleCategories = require('@joplin/lib/pluginCategories.json');

const rootDir = path.resolve(__dirname);
const userConfigFilename = './plugin.config.json';
const userConfigPath = path.resolve(rootDir, userConfigFilename);
const distDir = path.resolve(rootDir, 'dist');
const srcDir = path.resolve(rootDir, 'src');
const publishDir = path.resolve(rootDir, 'publish');

const userConfig = { extraScripts: [], ...(fs.pathExistsSync(userConfigPath) ? require(userConfigFilename) : {}) };

const manifestPath = `${srcDir}/manifest.json`;
const packageJsonPath = `${rootDir}/package.json`;
const allPossibleScreenshotsType = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
const manifest = readManifest(manifestPath);
const pluginArchiveFilePath = path.resolve(publishDir, `${manifest.id}.jpl`);
const pluginInfoFilePath = path.resolve(publishDir, `${manifest.id}.json`);

const { builtinModules } = require('node:module');

const moduleFallback = {};
for (const moduleName of builtinModules) {
  moduleFallback[moduleName] = false;
}

const getPackageJson = () => {
  return JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
};

function validatePackageJson() {
  const content = getPackageJson();
  if (!content.name || content.name.indexOf('joplin-plugin-') !== 0) {
    console.warn(chalk.yellow(`WARNING: package name should start with "joplin-plugin-" in ${packageJsonPath}`));
  }

  if (!content.keywords || content.keywords.indexOf('joplin-plugin') < 0) {
    console.warn(chalk.yellow(`WARNING: package keywords should include "joplin-plugin" in ${packageJsonPath}`));
  }
}

function fileSha256(filePath) {
  const content = fs.readFileSync(filePath);
  return crypto.createHash('sha256').update(content).digest('hex');
}

function currentGitInfo() {
  try {
    let branch = execSync('git rev-parse --abbrev-ref HEAD', { stdio: 'pipe' }).toString().trim();
    const commit = execSync('git rev-parse HEAD', { stdio: 'pipe' }).toString().trim();
    if (branch === 'HEAD') branch = 'master';
    return `${branch}:${commit}`;
  } catch (error) {
    const messages = error.message ? error.message.split('\n') : [''];
    console.info(chalk.cyan('Could not get git commit:', messages[0].trim()));
    return '';
  }
}

function validateCategories(categories) {
  if (!categories) return null;
  if ((categories.length !== new Set(categories).size)) throw new Error('Repeated categories are not allowed');
  categories.forEach(category => {
    if (!allPossibleCategories.map(item => item.name).includes(category)) {
      throw new Error(`${category} is not a valid category.`);
    }
  });
}

function validateScreenshots(screenshots) {
  if (!screenshots) return null;
  for (const screenshot of screenshots) {
    if (!screenshot.src) throw new Error('You must specify a src for each screenshot');
    if (screenshot.src.startsWith('https://') || screenshot.src.startsWith('http://')) continue;

    const screenshotType = screenshot.src.split('.').pop();
    if (!allPossibleScreenshotsType.includes(screenshotType)) {
      throw new Error(`${screenshotType} is not a valid screenshot type.`);
    }
  }
}

function readManifest(inputManifestPath) {
  const content = fs.readFileSync(inputManifestPath, 'utf8');
  const output = JSON.parse(content);
  if (!output.id) throw new Error(`Manifest plugin ID is not set in ${inputManifestPath}`);
  validateCategories(output.categories);
  validateScreenshots(output.screenshots);
  return output;
}

function createPluginArchive(sourceDir, destPath) {
  const distFiles = glob.sync(`${sourceDir}/**/*`, { nodir: true, windowsPathsNoEscape: true })
    .map(f => f.substr(sourceDir.length + 1));

  if (!distFiles.length) throw new Error('Plugin archive was not created because the "dist" directory is empty');
  fs.removeSync(destPath);

  tar.create(
    {
      strict: true,
      portable: true,
      file: destPath,
      cwd: sourceDir,
      sync: true,
    },
    distFiles,
  );

  console.info(chalk.cyan(`Plugin archive has been created in ${destPath}`));
}

const writeManifest = (outputManifestPath, content) => {
  fs.writeFileSync(outputManifestPath, JSON.stringify(content, null, '\t'), 'utf8');
};

function createPluginInfo(inputManifestPath, destPath, jplFilePath) {
  const contentText = fs.readFileSync(inputManifestPath, 'utf8');
  const content = JSON.parse(contentText);
  content._publish_hash = `sha256:${fileSha256(jplFilePath)}`;
  content._publish_commit = currentGitInfo();
  writeManifest(destPath, content);
}

function onBuildCompleted() {
  try {
    fs.removeSync(path.resolve(publishDir, 'index.js'));
    createPluginArchive(distDir, pluginArchiveFilePath);
    createPluginInfo(manifestPath, pluginInfoFilePath, pluginArchiveFilePath);
    validatePackageJson();
  } catch (error) {
    console.error(chalk.red(error.message));
  }
}

const baseConfig = {
  mode: 'production',
  target: 'node',
  stats: 'errors-only',
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: 'ts-loader',
        exclude: /node_modules/,
      },
    ],
  },
};

const pluginConfig = {
  ...baseConfig,
  entry: './src/index.ts',
  resolve: {
    alias: {
      api: path.resolve(__dirname, 'api'),
    },
    fallback: moduleFallback,
    extensions: ['.js', '.tsx', '.ts', '.json'],
  },
  output: {
    filename: 'index.js',
    path: distDir,
  },
  plugins: [
    new CopyPlugin({
      patterns: [
        {
          from: '**/*',
          context: path.resolve(__dirname, 'src'),
          to: path.resolve(__dirname, 'dist'),
          globOptions: {
            ignore: [
              '**/*.ts',
              '**/*.tsx',
            ],
          },
        },
      ],
    }),
  ],
};

const createArchiveConfig = {
  stats: 'errors-only',
  entry: './dist/index.js',
  resolve: {
    fallback: moduleFallback,
  },
  output: {
    filename: 'index.js',
    path: publishDir,
  },
  plugins: [{
    apply(compiler) {
      compiler.hooks.done.tap('archiveOnBuildListener', onBuildCompleted);
    },
  }],
};

module.exports = (env = {}, argv = {}) => {
  const key = env['joplin-plugin-config'];
  if (key === 'buildMain') return pluginConfig;
  if (key === 'createArchive') return createArchiveConfig;
  return pluginConfig;
};

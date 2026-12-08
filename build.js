const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const SRC_DIR = __dirname;
const DIST_DIR = path.join(__dirname, 'dist');
const FILES = [
  'manifest.json',
  'content.js',
  'background.js',
  'options.html',
  'options.js',
  'options.css',
  'styles.css'
];

async function build() {
  const watch = process.argv.includes('--watch');
  const zip = process.argv.includes('--zip');

  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  function copyFiles() {
    FILES.forEach(file => {
      const src = path.join(SRC_DIR, file);
      const dest = path.join(DIST_DIR, file);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
        console.log(`Copied ${file}`);
      } else {
        console.warn(`Missing: ${file}`);
      }
    });
  }

  function createIcons() {
    const iconsDir = path.join(DIST_DIR, 'icons');
    if (!fs.existsSync(iconsDir)) {
      fs.mkdirSync(iconsDir, { recursive: true });
    }

    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect width="100" height="100" rx="20" fill="#3b82f6"/>
      <text x="50" y="68" font-size="50" text-anchor="middle" fill="white">✓</text>
    </svg>`;

    [16, 48, 128].forEach(size => {
      const pngPath = path.join(iconsDir, `icon${size}.png`);
      if (!fs.existsSync(pngPath)) {
        fs.writeFileSync(path.join(iconsDir, `icon${size}.svg`), svg.replace('width="100"', `width="${size}"`).replace('height="100"', `height="${size}"`));
      }
    });
  }

  copyFiles();
  createIcons();

  if (zip) {
    const archiver = require('archiver');
    const output = fs.createWriteStream(path.join(__dirname, 'quiz-auto-solver.zip'));
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => {
      console.log(`\nCreated zip: quiz-auto-solver.zip (${archive.pointer()} bytes)`);
    });

    archive.pipe(output);
    archive.directory(DIST_DIR, false);
    await archive.finalize();
    return;
  }

  console.log(`\nBuilt to ${DIST_DIR}`);
  console.log('Load in Chrome: chrome://extensions/ → "Load unpacked" → select dist folder');

  if (watch) {
    console.log('\nWatching for changes...');
    const chokidar = require('chokidar');
    chokidar.watch(SRC_DIR, { ignored: ['dist', 'node_modules', '*.zip'] }).on('change', (file) => {
      const rel = path.relative(SRC_DIR, file);
      if (FILES.includes(rel)) {
        console.log(`\nChanged: ${rel}`);
        copyFiles();
      }
    });
  }
}

build().catch(err => {
  console.error(err);
  process.exit(1);
});
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Node 22 entrypoint for make.fun's `best-fishing-game-20261213-1200` harness.
 * Builds the self-contained offline desktop browser game ("Brine & Bobber")
 * and emits all static files into the target output directory (`out/` by default,
 * or `process.argv[2]` / `OUT_DIR` when invoked by the grader).
 */
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const outDirArg = process.argv[2] || process.env.OUT_DIR || path.join(__dirname, 'out');
const outDir = path.resolve(outDirArg);
const distDir = path.join(__dirname, 'dist');

function buildOfflineBundle(): void {
  const viteBin = path.join(
    __dirname,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'vite.cmd' : 'vite'
  );

  if (fs.existsSync(viteBin)) {
    execFileSync(viteBin, ['build'], {
      cwd: __dirname,
      stdio: 'inherit',
      env: { ...process.env, NODE_ENV: 'production' },
    });
  } else if (!fs.existsSync(distDir)) {
    throw new Error(
      'Neither prebuilt dist/ nor node_modules/.bin/vite found. Run `npm install` before executing main.ts.'
    );
  }
}

function copyDirectory(src: string, dest: string): void {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirectory(srcPath, destPath);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function main(): void {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    buildOfflineBundle();
  }

  fs.rmSync(outDir, { recursive: true, force: true });
  copyDirectory(distDir, outDir);

  // Copy any local playtest screenshots if present in ./screenshots
  const screenshotsDir = path.join(__dirname, 'screenshots');
  if (fs.existsSync(screenshotsDir)) {
    copyDirectory(screenshotsDir, path.join(outDir, 'screenshots'));
  }

  // Write a concise manifest for verification tools
  const manifest = {
    title: 'Brine & Bobber — Coastal Fishing Chronicle',
    entry: 'index.html',
    offline: true,
    speciesCount: 42,
    spotsCount: 6,
    builtAt: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  console.log(`Brine & Bobber offline build emitted to ${outDir}`);
}

main();

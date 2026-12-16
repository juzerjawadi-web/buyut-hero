import { readdir, mkdir, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const root = path.resolve(fileURLToPath(new URL('../dist', import.meta.url)));
const srcDir = path.join(root, 'frames');
const desktopOut = path.join(root, 'frames-webp');
const mobileOut = path.join(root, 'frames-webp-mobile');

async function dirSizeMB(dir) {
  const entries = await readdir(dir);
  let total = 0;
  for (const name of entries) {
    const info = await stat(path.join(dir, name));
    if (info.isFile()) total += info.size;
  }
  return total / (1024 * 1024);
}

async function convertFrame(srcPath, destPath, width) {
  const args = [
    '-y',
    '-loglevel', 'error',
    '-i', srcPath,
    ...(width ? ['-vf', `scale=${width}:-2:flags=lanczos`] : []),
    '-c:v', 'libwebp',
    '-q:v', '80',
    '-compression_level', '6',
    destPath
  ];
  await execFileAsync('ffmpeg', args);
}

async function main() {
  await mkdir(desktopOut, { recursive: true });
  await mkdir(mobileOut, { recursive: true });

  const files = (await readdir(srcDir))
    .filter((f) => f.endsWith('.jpg'))
    .sort();

  console.log(`Optimizing ${files.length} frames with ffmpeg libwebp...`);

  const concurrency = 8;
  let index = 0;

  async function worker() {
    while (index < files.length) {
      const i = index++;
      const file = files[i];
      const srcPath = path.join(srcDir, file);
      const webpName = file.replace(/\.jpg$/i, '.webp');

      await convertFrame(srcPath, path.join(desktopOut, webpName), null);

      // Mobile uses every 2nd frame (002, 004, ..., 240) at 640px wide
      const frameNum = i + 1;
      if (frameNum % 2 === 0) {
        await convertFrame(srcPath, path.join(mobileOut, webpName), 640);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, worker));

  const origMB = await dirSizeMB(srcDir);
  const deskMB = await dirSizeMB(desktopOut);
  const mobMB = await dirSizeMB(mobileOut);

  console.log(`Original JPEG (240 frames, 1280x720): ${origMB.toFixed(2)} MB`);
  console.log(`Desktop WebP  (240 frames, 1280x720): ${deskMB.toFixed(2)} MB (${((1 - deskMB / origMB) * 100).toFixed(1)}% smaller)`);
  console.log(`Mobile WebP   (120 frames, 640x360):  ${mobMB.toFixed(2)} MB (${((1 - mobMB / origMB) * 100).toFixed(1)}% smaller)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

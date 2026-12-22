import { readdir, mkdir, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const projectRoot = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const distDir = path.join(projectRoot, 'dist');

const desktopSrc = path.join(distDir, 'frames');
const desktopOut = path.join(distDir, 'frames-webp');

const mobileSrc = path.resolve(projectRoot, '../1038660666_1797439156633657-jpg-frames mobile');
const mobileOut = path.join(distDir, 'frames-mobile-webp');

const section2Src = path.resolve(projectRoot, '../gemini_generated_video_f67ca622-jpg-frames 2nd section');
const section2DesktopVideo = path.resolve(projectRoot, '../gemini_generated_video_da2740dc.mp4');
const section2DesktopOut = path.join(distDir, 'frames-section2-desktop-webp');
const section2MobileOut = path.join(distDir, 'frames-section2-mobile-webp');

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

async function optimizeBatch(srcDir, outDir, width, filterFn = () => true) {
  await mkdir(outDir, { recursive: true });
  const files = (await readdir(srcDir))
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
    .filter((_, idx, arr) => filterFn(idx, arr.length));

  let cursor = 0;
  const concurrency = 8;
  await Promise.all(
    Array.from({ length: concurrency }, async () => {
      while (cursor < files.length) {
        const file = files[cursor++];
        const webpName = file.replace(/\.(jpe?g|png)$/i, '.webp');
        await convertFrame(path.join(srcDir, file), path.join(outDir, webpName), width);
      }
    })
  );
  return files.length;
}

async function main() {
  const mode = process.argv[2] || 'mobile';

  if (mode === 'desktop' || mode === 'all') {
    console.log('Optimizing desktop frames (1280x720 WebP)...');
    const count = await optimizeBatch(desktopSrc, desktopOut, null);
    const origMB = await dirSizeMB(desktopSrc);
    const outMB = await dirSizeMB(desktopOut);
    console.log(`Desktop (${count} frames): ${origMB.toFixed(2)} MB -> ${outMB.toFixed(2)} MB`);
  }

  if (mode === 'mobile' || mode === 'all') {
    console.log('Optimizing dedicated portrait mobile frames (720x1280 WebP, every 2nd frame + first & final)...');
    // Retain frame 0 (001), every 2nd frame (003, 005, ..., 239), and final frame (240) -> 121 frames
    const count = await optimizeBatch(
      mobileSrc,
      mobileOut,
      720,
      (idx, len) => idx === 0 || idx === len - 1 || idx % 2 === 0
    );
    const origMB = await dirSizeMB(mobileSrc);
    const outMB = await dirSizeMB(mobileOut);
    console.log(`Mobile (${count} frames, 720x1280 WebP): ${origMB.toFixed(2)} MB (240 orig) -> ${outMB.toFixed(2)} MB (${((1 - outMB / origMB) * 100).toFixed(1)}% smaller)`);
  }
  if (mode === 'section2-desktop' || mode === 'all') {
    console.log('Extracting & optimizing Section 2 desktop video (gemini_generated_video_da2740dc.mp4 -> 240 frames 1280x720 WebP)...');
    await mkdir(section2DesktopOut, { recursive: true });
    await execFileAsync('ffmpeg', [
      '-y',
      '-loglevel', 'error',
      '-i', section2DesktopVideo,
      '-c:v', 'libwebp',
      '-q:v', '82',
      '-compression_level', '6',
      path.join(section2DesktopOut, 'ezgif-frame-%03d.webp')
    ]);
    const origStat = await stat(section2DesktopVideo);
    const outFiles = (await readdir(section2DesktopOut)).filter((f) => f.endsWith('.webp'));
    const outMB = await dirSizeMB(section2DesktopOut);
    console.log(`Section 2 Desktop Video: ${(origStat.size / (1024 * 1024)).toFixed(2)} MB MP4 -> ${outFiles.length} frames, ${outMB.toFixed(2)} MB WebP`);
  }

  if (mode === 'section2' || mode === 'all') {
    console.log('Optimizing Section 2 mobile frames (121 frames 540x960 WebP)...');
    const mobCount = await optimizeBatch(
      section2Src,
      section2MobileOut,
      540,
      (idx, len) => idx === 0 || idx === len - 1 || idx % 2 === 0
    );
    const origMB = await dirSizeMB(section2Src);
    const mobMB = await dirSizeMB(section2MobileOut);
    console.log(`Section 2 Mobile   (${mobCount} frames, 540x960 WebP):  ${origMB.toFixed(2)} MB -> ${mobMB.toFixed(2)} MB (${((1 - mobMB / origMB) * 100).toFixed(1)}% smaller)`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

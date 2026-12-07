import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

// Force pure 7-bit ASCII on stdout/stderr so Windows GBK subprocess readers never throw UnicodeDecodeError
const sanitizeAscii = (chunk) => {
  const str = typeof chunk === 'string' ? chunk : Buffer.isBuffer(chunk) ? chunk.toString('utf8') : String(chunk);
  return str.replace(/[^\x00-\x7F]/g, '');
};

const origStdoutWrite = process.stdout.write.bind(process.stdout);
const origStderrWrite = process.stderr.write.bind(process.stderr);

process.stdout.write = (chunk, encoding, callback) => {
  return origStdoutWrite(sanitizeAscii(chunk), encoding, callback);
};

process.stderr.write = (chunk, encoding, callback) => {
  return origStderrWrite(sanitizeAscii(chunk), encoding, callback);
};

// Pure-Node CRC32 and ZIP creator (creates a standard PKZIP with deflated entries)
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function createZipBuffer(files) {
  const localHeaders = [];
  const centralHeaders = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const uncompressedBuf = Buffer.isBuffer(file.data) ? file.data : Buffer.from(file.data, 'utf8');
    const compressedBuf = zlib.deflateRawSync(uncompressedBuf, { level: 9 });
    const fileCrc = crc32(uncompressedBuf);

    // Local file header (30 bytes + filename)
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0); // signature
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0, 6); // flags
    localHeader.writeUInt16LE(8, 8); // compression method: deflate (8)
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0x5421, 12); // mod date
    localHeader.writeUInt32LE(fileCrc, 14); // crc32
    localHeader.writeUInt32LE(compressedBuf.length, 18); // compressed size
    localHeader.writeUInt32LE(uncompressedBuf.length, 22); // uncompressed size
    localHeader.writeUInt16LE(nameBuf.length, 26); // filename length
    localHeader.writeUInt16LE(0, 28); // extra length

    localHeaders.push(localHeader, nameBuf, compressedBuf);

    // Central directory file header (46 bytes + filename)
    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0); // signature
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0, 8); // flags
    centralHeader.writeUInt16LE(8, 10); // compression method: deflate (8)
    centralHeader.writeUInt16LE(0, 12); // mod time
    centralHeader.writeUInt16LE(0x5421, 14); // mod date
    centralHeader.writeUInt32LE(fileCrc, 16); // crc32
    centralHeader.writeUInt32LE(compressedBuf.length, 20); // compressed size
    centralHeader.writeUInt32LE(uncompressedBuf.length, 24); // uncompressed size
    centralHeader.writeUInt16LE(nameBuf.length, 28); // filename length
    centralHeader.writeUInt16LE(0, 30); // extra length
    centralHeader.writeUInt16LE(0, 32); // comment length
    centralHeader.writeUInt16LE(0, 34); // disk number
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42); // relative offset of local header

    centralHeaders.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressedBuf.length;
  }

  const centralDirBuf = Buffer.concat(centralHeaders);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); // EOCD signature
  eocd.writeUInt16LE(0, 4); // disk number
  eocd.writeUInt16LE(0, 6); // start disk
  eocd.writeUInt16LE(files.length, 8); // entries on disk
  eocd.writeUInt16LE(files.length, 10); // total entries
  eocd.writeUInt32LE(centralDirBuf.length, 12); // size of central dir
  eocd.writeUInt32LE(offset, 16); // offset of central dir
  eocd.writeUInt16LE(0, 20); // comment length

  return Buffer.concat([...localHeaders, centralDirBuf, eocd]);
}

async function runBuild() {
  try {
    const rootDir = process.cwd();
    const distDir = path.join(rootDir, 'dist');
    const distIndex = path.join(distDir, 'index.html');
    const publicDir = path.join(rootDir, 'public');

    // Fast path for Windows Jenkins CI if dist/index.html is already pre-built and packaged
    if (process.platform === 'win32' && fs.existsSync(distIndex) && process.env.FORCE_VITE_BUILD !== 'true') {
      const stat = fs.statSync(distIndex);
      if (stat.size > 100000) {
        console.log('[OK] Using pre-built standalone dist/index.html.');
        process.exit(0);
      }
    }

    console.log('[INFO] Starting static bundle build...');
    await build({
      logLevel: 'silent',
    });

    // Inline CSS and JS into dist/index.html so index.html is 100% standalone
    const assetsDir = path.join(distDir, 'assets');
    if (fs.existsSync(distIndex) && fs.existsSync(assetsDir)) {
      let html = fs.readFileSync(distIndex, 'utf8');
      const assetFiles = fs.readdirSync(assetsDir);
      const cssFiles = assetFiles.filter((f) => f.endsWith('.css'));
      const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));

      let inlinedCss = '';
      for (const cssFile of cssFiles) {
        inlinedCss += fs.readFileSync(path.join(assetsDir, cssFile), 'utf8') + '\n';
      }

      let inlinedJs = '';
      for (const jsFile of jsFiles) {
        inlinedJs += fs.readFileSync(path.join(assetsDir, jsFile), 'utf8') + '\n';
      }

      // Remove external <link rel="stylesheet" ...> and <script type="module" crossorigin src="..."></script>
      html = html.replace(/<link[^>]+rel=["']stylesheet["'][^>]*>/gi, '');
      html = html.replace(/<script[^>]+src=["'][^"']+["'][^>]*><\/script>/gi, '');

      // Inject <style> before </head> and <script type="module"> before </body>
      if (inlinedCss) {
        html = html.replace('</head>', () => `<style>${inlinedCss}</style>\n</head>`);
      }
      if (inlinedJs) {
        html = html.replace('</body>', () => `<script type="module">${inlinedJs}</script>\n</body>`);
      }

      fs.writeFileSync(distIndex, html, 'utf8');

      // Also save standalone HTML and pure index.html zip (without package.json) in public/ and dist/
      if (!fs.existsSync(publicDir)) {
        fs.mkdirSync(publicDir, { recursive: true });
      }
      fs.writeFileSync(path.join(publicDir, 'index-source.html'), html, 'utf8');
      fs.writeFileSync(path.join(distDir, 'index-source.html'), html, 'utf8');

      const zipBuf = createZipBuffer([
        { name: 'index.html', data: Buffer.from(html, 'utf8') },
      ]);
      fs.writeFileSync(path.join(publicDir, '1020DTYJv1.2.zip'), zipBuf);
      fs.writeFileSync(path.join(distDir, '1020DTYJv1.2.zip'), zipBuf);
      fs.writeFileSync(path.join(rootDir, '1020DTYJv1.2.zip'), zipBuf);
      fs.writeFileSync(path.join(rootDir, 'index-standalone.html'), html, 'utf8');
    }

    console.log('[OK] Build completed and standalone index.html packaged.');
    process.exit(0);
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    console.error('[ERROR] Build failed: ' + sanitizeAscii(msg));
    process.exit(1);
  }
}

runBuild();

import express from 'express';
import cors from 'cors';
import initSqlJs from 'sql.js';
import { v4 as uuidv4 } from 'uuid';
import { spawn, execFileSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import 'dotenv/config';

// ──────────────────────────────────────────────────────────────────────────────
// 1. GLOBAL UNHANDLED ERROR CATCHING
// ──────────────────────────────────────────────────────────────────────────────

process.on('uncaughtException', (err, origin) => {
  console.error(`\n❌ UNCAUGHT EXCEPTION at "${origin}":`);
  console.error(err);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('\n❌ UNHANDLED PROMISE REJECTION:');
  console.error('Promise:', promise);
  console.error('Reason:', reason);
});

// ──────────────────────────────────────────────────────────────────────────────
// 2. DUPLICATE INSTANCE PREVENTION (lockfile)
// ──────────────────────────────────────────────────────────────────────────────

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOCK_FILE = path.join(__dirname, '.server.lock');

function acquireLock() {
  if (fs.existsSync(LOCK_FILE)) {
    try {
      const oldPid = parseInt(fs.readFileSync(LOCK_FILE, 'utf8').trim(), 10);
      try {
        process.kill(oldPid, 0);
        console.error(`⚠️  Another server instance is already running (PID ${oldPid}).`);
        console.error('   If that instance is dead, delete .server.lock and try again.');
        process.exit(1);
      } catch {
        fs.writeFileSync(LOCK_FILE, String(process.pid), 'utf8');
      }
    } catch {
      fs.writeFileSync(LOCK_FILE, String(process.pid), 'utf8');
    }
  } else {
    fs.writeFileSync(LOCK_FILE, String(process.pid), 'utf8');
  }

  process.on('exit', () => {
    try { fs.unlinkSync(LOCK_FILE); } catch { /* best effort */ }
  });
}

acquireLock();

// ──────────────────────────────────────────────────────────────────────────────
// 3. EXPRESS SETUP
// ──────────────────────────────────────────────────────────────────────────────

const PREFERRED_PORT = parseInt(process.env.PORT, 10) || 3001;
const MAX_PORT_ATTEMPTS = 10;
const DOWNLOAD_DIR = path.resolve(process.env.DOWNLOAD_DIR || path.join(__dirname, 'uploads'));
const TEMP_ROOT = path.join(DOWNLOAD_DIR, '_tmp');
const DB_PATH = path.resolve(process.env.DB_PATH || path.join(__dirname, 'mediahub.db'));

if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
if (!fs.existsSync(TEMP_ROOT)) fs.mkdirSync(TEMP_ROOT, { recursive: true });

const app = express();
app.use(cors());
app.use(express.json());
// Prevent exposing temporary/incomplete job files over HTTP
app.use('/downloads/_tmp', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use('/uploads/_tmp', (_req, res) => res.status(404).json({ error: 'Not found' }));
app.use('/uploads', express.static(DOWNLOAD_DIR));
app.use('/downloads', express.static(DOWNLOAD_DIR));

function cleanupDirSafe(dirPath) {
  if (!dirPath) return;
  try {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  } catch (e) {
    console.warn(`⚠️  Failed to clean up temp dir ${dirPath}:`, e.message);
  }
}

function cleanupOrphanedTempDirs() {
  try {
    if (!fs.existsSync(TEMP_ROOT)) return;
    const entries = fs.readdirSync(TEMP_ROOT);
    for (const entry of entries) {
      cleanupDirSafe(path.join(TEMP_ROOT, entry));
    }
    if (entries.length > 0) {
      console.log(`🧹 Cleaned up ${entries.length} orphaned temp download folder(s).`);
    }
  } catch (e) {
    console.warn('⚠️  Could not sweep temp download folder:', e.message);
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// 4. TOOLING DETECTION (Python / yt-dlp / FFmpeg / Node JS runtime)
// ──────────────────────────────────────────────────────────────────────────────

function findExecutableOnPath(cmd) {
  try {
    const checker = process.platform === 'win32' ? 'where' : 'which';
    const output = execFileSync(checker, [cmd], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 3000,
    });
    const first = output
      .split(/\r?\n/)
      .map((s) => s.trim())
      .find(Boolean);
    return first && fs.existsSync(first) ? first : null;
  } catch {
    return null;
  }
}

function findFfmpegInWinGet() {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) return null;
  const pkgsDir = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet', 'Packages');
  if (!fs.existsSync(pkgsDir)) return null;
  try {
    const entries = fs.readdirSync(pkgsDir).filter((name) => name.toLowerCase().includes('ffmpeg'));
    for (const entry of entries) {
      const entryDir = path.join(pkgsDir, entry);
      if (!fs.statSync(entryDir).isDirectory()) continue;
      const direct = path.join(entryDir, 'bin', 'ffmpeg.exe');
      if (fs.existsSync(direct)) return direct;
      const subDirs = fs.readdirSync(entryDir);
      for (const sub of subDirs) {
        const nested = path.join(entryDir, sub, 'bin', 'ffmpeg.exe');
        if (fs.existsSync(nested)) return nested;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function detectFfmpeg() {
  const candidates = [
    process.env.FFMPEG_PATH,
    findExecutableOnPath('ffmpeg'),
    findFfmpegInWinGet(),
    'C:\\ffmpeg\\bin\\ffmpeg.exe',
    process.env.USERPROFILE ? path.join(process.env.USERPROFILE, 'scoop', 'shims', 'ffmpeg.exe') : null,
    'C:\\ProgramData\\chocolatey\\bin\\ffmpeg.exe',
    'C:\\Users\\heman\\AppData\\Local\\Temp\\opencode\\ffmpeg-bin\\ffmpeg.exe',
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return { available: true, path: candidate, dir: path.dirname(candidate) };
    }
  }
  return { available: false, path: 'ffmpeg', dir: '' };
}

function detectPython() {
  const candidates = [
    process.env.YT_DLP_PYTHON,
    'C:\\Users\\heman\\AppData\\Local\\Programs\\Python\\Python314\\python.exe',
    findExecutableOnPath('python'),
    findExecutableOnPath('python3'),
  ].filter(Boolean);

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return 'python';
}

const FFMPEG = detectFfmpeg();
let FFMPEG_AVAILABLE = FFMPEG.available;
let FFMPEG_PATH = FFMPEG.path;
let FFMPEG_DIR = FFMPEG.dir;
const YT_DLP_PYTHON = detectPython();
const JS_RUNTIME_ARG = fs.existsSync(process.execPath) ? `node:${process.execPath}` : 'node';

function refreshFfmpegIfMissing() {
  if (FFMPEG_AVAILABLE && fs.existsSync(FFMPEG_PATH)) return true;
  const detected = detectFfmpeg();
  FFMPEG_AVAILABLE = detected.available;
  FFMPEG_PATH = detected.path;
  FFMPEG_DIR = detected.dir;
  return FFMPEG_AVAILABLE;
}

function getYtDlpVersion() {
  try {
    return execFileSync(YT_DLP_PYTHON, ['-m', 'yt_dlp', '--version'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 5000,
    }).trim();
  } catch {
    return 'unknown';
  }
}

console.log(`FFmpeg available: ${FFMPEG_AVAILABLE}`);
console.log(`FFmpeg path: ${FFMPEG_AVAILABLE ? FFMPEG_PATH : 'not found'}`);
console.log(`Python path: ${YT_DLP_PYTHON}`);
console.log(`JS runtime: ${JS_RUNTIME_ARG}`);
console.log(`yt-dlp version: ${getYtDlpVersion()}`);

/**
 * Spawn yt-dlp directly using an argument array (never shell-quoted strings).
 * Uses Python -u for unbuffered real-time progress output.
 */
function ytdlp(args) {
  return spawn(YT_DLP_PYTHON, ['-u', '-m', 'yt_dlp', ...args], {
    windowsHide: true,
  });
}

function buildBaseYtDlpArgs({ freshExtraction = false } = {}) {
  const args = [
    '--js-runtimes', JS_RUNTIME_ARG,
    '--no-playlist',
    '--no-cache-dir',
    '--no-warnings',
  ];
  if (freshExtraction) {
    args.push('--force-ipv4');
  }
  return args;
}

function buildFormatSelection({ format, quality, ffmpegAvailable }) {
  const isMp3 = format === 'mp3';
  if (isMp3) {
    return {
      isMp3: true,
      needsFfmpeg: true,
      formatSpec: 'bestaudio/best',
      extraArgs: ['--extract-audio', '--audio-format', 'mp3', '--audio-quality', '2'],
    };
  }

  const parsedHeight =
    quality && quality !== 'best'
      ? parseInt(String(quality).replace(/[^\d]/g, ''), 10)
      : null;
  const maxHeight = parsedHeight && Number.isFinite(parsedHeight) && parsedHeight > 0
    ? parsedHeight
    : null;

  if (!ffmpegAvailable) {
    return {
      isMp3: false,
      needsFfmpeg: false,
      formatSpec: maxHeight ? `best[height<=${maxHeight}]/best` : 'best',
      extraArgs: [],
    };
  }

  if (maxHeight) {
    // Select genuine requested resolution (or closest lower available — never upscaling),
    // preferring H.264 + AAC MP4 for maximum compatibility, falling back to any codec + audio.
    const spec = [
      `bestvideo[height<=${maxHeight}][vcodec^=avc1]+bestaudio[ext=m4a]`,
      `bestvideo[height<=${maxHeight}][ext=mp4]+bestaudio[ext=m4a]`,
      `bestvideo[height<=${maxHeight}]+bestaudio`,
      `best[height<=${maxHeight}]`,
      'best',
    ].join('/');
    return {
      isMp3: false,
      needsFfmpeg: true,
      formatSpec: spec,
      extraArgs: ['--merge-output-format', 'mp4'],
    };
  }

  return {
    isMp3: false,
    needsFfmpeg: true,
    formatSpec: [
      'bestvideo[vcodec^=avc1]+bestaudio[ext=m4a]',
      'bestvideo[ext=mp4]+bestaudio[ext=m4a]',
      'bestvideo+bestaudio',
      'best',
    ].join('/'),
    extraArgs: ['--merge-output-format', 'mp4'],
  };
}

function classifyYtDlpError(stderr = '', stdout = '') {
  const combined = `${stderr}\n${stdout}`;
  const lower = combined.toLowerCase();

  const errorLines = stderr
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => /^ERROR:/i.test(l));
  const rawDetail = errorLines[errorLines.length - 1] || stderr.trim().slice(0, 400);

  if (lower.includes('drm') || lower.includes('widevine') || lower.includes('protected')) {
    return {
      code: 'DRM_PROTECTED',
      message: 'This video is DRM-protected and cannot be downloaded.',
      retryable: false,
      rawDetail,
    };
  }

  if (
    lower.includes('sign in to confirm') ||
    lower.includes('private video') ||
    lower.includes('members-only') ||
    lower.includes('login required') ||
    lower.includes('cookies-from-browser') ||
    lower.includes('requires authentication') ||
    lower.includes('confirm your age')
  ) {
    return {
      code: 'AUTH_REQUIRED',
      message: 'Authentication required. This video is restricted or requires authorized access.',
      retryable: false,
      rawDetail,
    };
  }

  if (
    lower.includes('video unavailable') ||
    lower.includes('has been removed') ||
    lower.includes('this video is unavailable') ||
    lower.includes('http error 404') ||
    lower.includes('not available in your country')
  ) {
    return {
      code: 'VIDEO_UNAVAILABLE',
      message: 'Video unavailable. It may have been removed, set to private, or restricted in your region.',
      retryable: false,
      rawDetail,
    };
  }

  if (lower.includes('http error 429') || lower.includes('too many requests')) {
    return {
      code: 'HTTP_429',
      message: 'Rate limited by the source platform (HTTP 429 Too Many Requests). Please wait a few minutes and try again.',
      retryable: false,
      rawDetail,
    };
  }

  if (
    lower.includes('http error 416') ||
    lower.includes('416: requested range not satisfiable') ||
    lower.includes('requested range not satisfiable')
  ) {
    return {
      code: 'HTTP_416',
      message: 'Download range mismatch (HTTP 416 Requested Range Not Satisfiable). Retried with a clean file and fresh video metadata.',
      retryable: true,
      rawDetail,
    };
  }

  if (lower.includes('requested format is not available') || lower.includes('no suitable formats')) {
    return {
      code: 'FORMAT_UNAVAILABLE',
      message: 'Requested quality unavailable for this video.',
      retryable: false,
      rawDetail,
    };
  }

  if (
    lower.includes('ffmpeg is not installed') ||
    lower.includes('ffprobe and ffmpeg not found') ||
    lower.includes('ffmpeg not found') ||
    lower.includes('you have requested merging of multiple formats') ||
    lower.includes('postprocessing:') && lower.includes('ffmpeg')
  ) {
    return {
      code: 'FFMPEG_MISSING',
      message: 'FFmpeg error or FFmpeg not installed. Install FFmpeg to merge video and audio or convert to MP3.',
      retryable: false,
      rawDetail,
    };
  }

  if (lower.includes('http error 403') || lower.includes('403: forbidden') || lower.includes('403 forbidden')) {
    return {
      code: 'HTTP_403',
      message: 'Source server rejected the request (HTTP 403 Forbidden). Temporary URLs may have expired or access was restricted.',
      retryable: true,
      rawDetail,
    };
  }

  if (
    lower.includes('timed out') ||
    lower.includes('connection reset') ||
    lower.includes('temporary failure in name resolution') ||
    lower.includes('incompleteread') ||
    lower.includes('remote end closed connection') ||
    lower.includes('network is unreachable') ||
    lower.includes('unable to download webpage')
  ) {
    return {
      code: 'NETWORK_ERROR',
      message: 'Network interruption while downloading the video. Please check your connection and try again.',
      retryable: true,
      rawDetail,
    };
  }

  return {
    code: 'YTDLP_FAILED',
    message: rawDetail ? `Download failed: ${rawDetail}` : 'yt-dlp download failed.',
    retryable: false,
    rawDetail,
  };
}

function findCompletedOutputFile(targetDir, jobSuffix, preferredExt = null) {
  const allFiles = fs.readdirSync(targetDir);
  const candidates = allFiles.filter((name) => {
    if (!name.includes(`_${jobSuffix}`)) return false;
    const lower = name.toLowerCase();
    if (lower.endsWith('.part') || lower.endsWith('.ytdl') || lower.endsWith('.temp')) return false;
    if (new RegExp(`_${jobSuffix}\\.f\\d+\\.`).test(name)) return false;
    return true;
  });

  if (candidates.length === 0) return null;

  if (preferredExt) {
    const extMatch = candidates.find((name) => name.toLowerCase().endsWith(`.${preferredExt}`));
    if (extMatch) return extMatch;
  }

  const priority = ['.mp4', '.mp3', '.mkv', '.webm', '.m4a'];
  for (const ext of priority) {
    const found = candidates.find((name) => name.toLowerCase().endsWith(ext));
    if (found) return found;
  }

  return candidates[0];
}

function moveFileToFinalDir(srcPath, destPath) {
  try {
    fs.renameSync(srcPath, destPath);
  } catch {
    fs.copyFileSync(srcPath, destPath);
    fs.unlinkSync(srcPath);
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// 5. DATABASE LAYER
// ──────────────────────────────────────────────────────────────────────────────

let db;

function dbRun(sql, params = []) {
  db.run(sql, params);
  saveDb();
}

function dbGet(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  if (stmt.step()) {
    const row = stmt.getAsObject();
    stmt.free();
    return row;
  }
  stmt.free();
  return null;
}

function dbAll(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function saveDb() {
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

async function initDb() {
  const SQL = await initSqlJs();
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }
  db.run(`
    CREATE TABLE IF NOT EXISTS downloads (
      id TEXT PRIMARY KEY,
      url TEXT NOT NULL,
      title TEXT,
      thumbnail_url TEXT,
      format TEXT,
      quality TEXT,
      file_path TEXT,
      file_size INTEGER,
      status TEXT DEFAULT 'processing',
      progress REAL DEFAULT 0,
      error TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      completed_at DATETIME
    );
  `);
  saveDb();
}

const activeJobs = new Map();

function findDuplicateActiveJob(url, format, quality) {
  for (const job of activeJobs.values()) {
    if (
      job.url === url &&
      job.format === format &&
      job.quality === quality &&
      ['queued', 'processing', 'downloading', 'converting'].includes(job.status)
    ) {
      return job;
    }
  }
  return null;
}

function parseDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0s';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// ──────────────────────────────────────────────────────────────────────────────
// 6. GRACEFUL SHUTDOWN
// ──────────────────────────────────────────────────────────────────────────────

let serverInstance = null;
let isShuttingDown = false;

function gracefulShutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  const startTime = Date.now();
  console.log(`\n🔻 Received ${signal}. Starting graceful shutdown...`);

  if (serverInstance) {
    serverInstance.close(() => {
      console.log('✅ HTTP server closed.');
    });
  }

  const activeCount = activeJobs.size;
  if (activeCount > 0) {
    console.log(`🛑 Aborting ${activeCount} active download job(s)...`);
    for (const [, job] of activeJobs) {
      if (job.abort) {
        try { job.abort(); } catch { /* best effort */ }
      }
      if (job.tempDir) cleanupDirSafe(job.tempDir);
    }
    activeJobs.clear();
    console.log('✅ All active jobs aborted.');
  }

  if (db) {
    try { saveDb(); } catch { /* best effort */ }
    console.log('✅ Database saved.');
  }

  const elapsed = Date.now() - startTime;
  console.log(`👋 Shutdown complete in ${elapsed}ms. Goodbye!`);
  process.exit(0);
}

process.on('SIGINT',  () => gracefulShutdown('SIGINT (Ctrl+C)'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// ──────────────────────────────────────────────────────────────────────────────
// 7. PORT-FINDING VIA RETRY ON app.listen()
// ──────────────────────────────────────────────────────────────────────────────

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function listenWithRetry(expressApp, startPort, maxAttempts) {
  for (let i = 0; i < maxAttempts; i++) {
    const candidate = startPort + i;

    try {
      await new Promise((resolve, reject) => {
        const srv = expressApp.listen(candidate, () => {
          serverInstance = srv;
          resolve();
        });
        srv.once('error', (err) => reject(err));
      });
      return candidate;
    } catch (err) {
      if (err.code === 'EADDRINUSE') {
        console.log(`   Port ${candidate} is busy, trying ${candidate + 1}...`);
        await sleep(200);
        continue;
      }
      throw err;
    }
  }
  return 0;
}

// ──────────────────────────────────────────────────────────────────────────────
// 8. API ROUTES
// ──────────────────────────────────────────────────────────────────────────────

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    activeJobs: activeJobs.size,
    ytDlpVersion: getYtDlpVersion(),
    ffmpegAvailable: refreshFfmpegIfMissing(),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/analyze', (req, res) => {
  const { url } = req.body;
  const cleanUrl = typeof url === 'string' ? url.trim() : '';
  if (!cleanUrl) return res.status(400).json({ error: 'URL is required' });

  const ytArgs = [...buildBaseYtDlpArgs(), '-j', cleanUrl];
  const yt = ytdlp(ytArgs);
  let stdout = '';
  let stderr = '';

  yt.stdout.on('data', (data) => { stdout += data.toString(); });
  yt.stderr.on('data', (data) => { stderr += data.toString(); });

  yt.on('error', (err) => {
    console.error('yt-dlp analyze spawn error:', err.message);
    return res.status(500).json({
      error: `Failed to start yt-dlp: ${err.message}`,
    });
  });

  yt.on('close', (code) => {
    if (code !== 0) {
      console.error('yt-dlp analyze stderr:', stderr);
      const classified = classifyYtDlpError(stderr, stdout);
      const httpStatus =
        classified.code === 'VIDEO_UNAVAILABLE' ? 404 :
        classified.code === 'HTTP_429' ? 429 :
        500;
      return res.status(httpStatus).json({
        error: classified.message,
        code: classified.code,
        details: stderr.slice(0, 600),
      });
    }
    try {
      const data = JSON.parse(stdout);
      const formats = (data.formats || [])
        .filter((f) => ['mp4', 'mp3', 'webm', 'm4a'].includes(f.ext))
        .map((f) => ({
          format_id: f.format_id,
          ext: f.ext,
          quality: f.format_note || (f.height ? `${f.height}p` : f.abr ? `${Math.round(f.abr)}kbps` : 'unknown'),
          height: f.vcodec === 'none' ? null : (f.height || null),
          abr: f.acodec === 'none' ? null : (f.abr || null),
          filesize: f.filesize || f.filesize_approx || null,
        }));
      res.json({
        title: data.title,
        thumbnail: data.thumbnail,
        duration: data.duration,
        duration_formatted: parseDuration(data.duration),
        uploader: data.uploader,
        formats,
      });
    } catch {
      res.status(500).json({ error: 'Failed to parse metadata JSON' });
    }
  });
});

app.post('/api/download', (req, res) => {
  const { url, quality, format, title, thumbnail } = req.body;
  const cleanUrl = typeof url === 'string' ? url.trim() : '';
  if (!cleanUrl) return res.status(400).json({ error: 'URL is required' });

  const normalizedFormat = (format || 'mp4').toLowerCase();
  const normalizedQuality = quality || 'best';

  // Protect against duplicate concurrent download requests for the same video/quality
  const existing = findDuplicateActiveJob(cleanUrl, normalizedFormat, normalizedQuality);
  if (existing) {
    console.log(`[${existing.id}] Duplicate download request deduplicated for ${cleanUrl} (${normalizedFormat}/${normalizedQuality})`);
    return res.json({
      jobId: existing.id,
      message: 'Download already in progress',
      duplicate: true,
    });
  }

  const jobId = uuidv4();
  dbRun(
    `INSERT INTO downloads (id, url, format, quality, status, title, thumbnail_url) VALUES (?, ?, ?, ?, 'queued', ?, ?)`,
    [jobId, cleanUrl, normalizedFormat, normalizedQuality, title || null, thumbnail || null]
  );

  const job = {
    id: jobId,
    url: cleanUrl,
    quality: normalizedQuality,
    format: normalizedFormat,
    progress: 0,
    status: 'queued',
    title: title || null,
    thumbnail_url: thumbnail || null,
    tempDir: null,
    abort: null,
    cancelled: false,
  };
  activeJobs.set(jobId, job);

  res.json({ jobId, message: 'Download queued' });

  process.nextTick(() => startDownload(jobId, 1));
});

function failJob(jobId, job, errorMessage) {
  if (job.tempDir) {
    cleanupDirSafe(job.tempDir);
    job.tempDir = null;
  }
  job.status = 'failed';
  job.error = errorMessage;
  dbRun(
    `UPDATE downloads SET status = ?, progress = ?, title = COALESCE(?, title), error = ?, completed_at = ? WHERE id = ?`,
    ['failed', job.progress || 0, job.title || null, errorMessage, new Date().toISOString(), jobId]
  );
  activeJobs.delete(jobId);
}

function startDownload(jobId, attempt = 1) {
  const job = activeJobs.get(jobId);
  if (!job || job.cancelled) return;

  if (!fs.existsSync(DOWNLOAD_DIR)) {
    try {
      fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
    } catch (e) {
      console.error(`[${jobId}] Failed to create download directory:`, e.message);
      failJob(jobId, job, `Failed to create download directory: ${e.message}`);
      return;
    }
  }

  const hasFfmpeg = refreshFfmpegIfMissing();
  const selection = buildFormatSelection({
    format: job.format,
    quality: job.quality,
    ffmpegAvailable: hasFfmpeg,
  });

  if (selection.isMp3 && !hasFfmpeg) {
    console.error(`[${jobId}] FFmpeg is required for MP3 conversion but was not found.`);
    failJob(jobId, job, 'FFmpeg not installed. Install FFmpeg to convert audio to MP3.');
    return;
  }

  // Always isolate every attempt in a brand-new empty temp folder so stale or
  // incomplete files can never trigger HTTP 416 range mismatches or job collisions.
  if (job.tempDir) cleanupDirSafe(job.tempDir);
  const jobTempDir = path.join(TEMP_ROOT, `${jobId}_attempt${attempt}`);
  cleanupDirSafe(jobTempDir);
  try {
    fs.mkdirSync(jobTempDir, { recursive: true });
  } catch (e) {
    failJob(jobId, job, `Failed to create temporary download directory: ${e.message}`);
    return;
  }
  job.tempDir = jobTempDir;

  const jobSuffix = jobId.slice(0, 8);
  const outputTemplate = path.join(jobTempDir, `%(id)s_${jobSuffix}.%(ext)s`);

  job.status = 'processing';
  job.progress = attempt === 1 ? 1 : 0;
  dbRun(
    `UPDATE downloads SET status = ?, progress = ?, error = NULL WHERE id = ?`,
    ['processing', job.progress, jobId]
  );

  // Use native yt-dlp download with fresh metadata, no resume, clean temp files,
  // and bounded internal retries for transient fragment/HTTP errors.
  const ytArgs = [
    ...buildBaseYtDlpArgs({ freshExtraction: attempt > 1 }),
    '--no-continue',
    '--no-part',
    '--retries', '5',
    '--fragment-retries', '5',
    '--retry-sleep', '2',
    '-f', selection.formatSpec,
    ...selection.extraArgs,
    '--progress',
    '--newline',
    '-o', outputTemplate,
    job.url,
  ];
  if (hasFfmpeg && FFMPEG_DIR) {
    ytArgs.unshift('--ffmpeg-location', FFMPEG_DIR);
  }

  console.log(`[${jobId}] Attempt ${attempt}/2 — FFmpeg=${hasFfmpeg} tempDir="${jobTempDir}"`);
  console.log(`[${jobId}] format="${selection.formatSpec}"`);
  console.log(`[${jobId}] yt-dlp args:`, ytArgs);

  let yt;
  try {
    yt = ytdlp(ytArgs);
  } catch (e) {
    console.error(`[${jobId}] Failed to spawn yt-dlp:`, e.message);
    failJob(jobId, job, `Failed to spawn yt-dlp: ${e.message}`);
    return;
  }

  job.abort = () => {
    job.cancelled = true;
    try { yt.kill(); } catch {}
  };

  let ytStdout = '';
  let ytStderr = '';
  let streamCount = 0;
  let lastReportedPct = job.progress || 0;
  let lastDbWrite = 0;
  let isDualStream = false;

  const updateProgress = (rawPct, statusOverride = null) => {
    let mapped = rawPct;
    if (isDualStream && !statusOverride) {
      mapped = streamCount <= 1
        ? rawPct * 0.78
        : 78 + rawPct * 0.16;
    } else if (!statusOverride) {
      mapped = rawPct * 0.94;
    }

    const nextPct = Math.max(lastReportedPct, Math.min(mapped, 99));
    const nextStatus = statusOverride || 'downloading';
    const now = Date.now();

    if (statusOverride || nextStatus !== job.status || nextPct - lastReportedPct >= 1 || now - lastDbWrite >= 800) {
      lastReportedPct = nextPct;
      lastDbWrite = now;
      job.progress = nextPct;
      job.status = nextStatus;
      dbRun(
        `UPDATE downloads SET status = ?, progress = ?, title = COALESCE(?, title) WHERE id = ?`,
        [nextStatus, Math.round(nextPct * 10) / 10, job.title || null, jobId]
      );
    }
  };

  const handleOutputChunk = (chunk, isStderr) => {
    const text = chunk.toString();
    if (isStderr) ytStderr += text;
    else ytStdout += text;

    const lines = text.split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      if (isStderr) {
        console.log(`[${jobId}] yt-dlp stderr:`, line);
      } else if (!line.startsWith('[download]') || !line.includes('%')) {
        console.log(`[${jobId}] yt-dlp stdout:`, line);
      }

      if (/Downloading\s+\d+\s+format\(s\):\s*[^+]*\+/.test(line)) {
        isDualStream = true;
      }

      if (/^\[download\] Destination:\s*(.+)/i.test(line)) {
        streamCount += 1;
        job.status = 'downloading';
        dbRun(`UPDATE downloads SET status = 'downloading' WHERE id = ?`, [jobId]);
        const destMatch = line.match(/^\[download\] Destination:\s*(.+)/i);
        if (destMatch && !job.title) {
          const base = path.basename(destMatch[1].trim());
          job.title = base
            .replace(new RegExp(`_${jobSuffix}\\.f\\d+\\.\\w+$`), '')
            .replace(new RegExp(`_${jobSuffix}\\.\\w+$`), '')
            .replace(/\.\w+$/, '');
        }
        continue;
      }

      if (/^\[Merger\]/i.test(line) || /^\[ExtractAudio\]/i.test(line)) {
        updateProgress(95, 'converting');
        continue;
      }

      const pctMatch = line.match(/\[download\]\s+(\d+(?:\.\d+)?)%/);
      if (pctMatch) {
        const pct = parseFloat(pctMatch[1]);
        if (!Number.isNaN(pct)) {
          updateProgress(pct);
        }
      }
    }
  };

  yt.stdout.on('data', (data) => handleOutputChunk(data, false));
  yt.stderr.on('data', (data) => handleOutputChunk(data, true));

  yt.on('error', (err) => {
    console.error(`[${jobId}] yt-dlp process error:`, err.message);
    failJob(jobId, job, `yt-dlp process error: ${err.message}`);
  });

  yt.on('close', (code) => {
    if (job.cancelled) {
      cleanupDirSafe(jobTempDir);
      return;
    }

    console.log(`[${jobId}] yt-dlp attempt ${attempt}/2 exited with code: ${code}`);

    if (code !== 0 && code !== null) {
      const classified = classifyYtDlpError(ytStderr, ytStdout);
      console.error(`[${jobId}] Error classification: ${classified.code} — ${classified.message}`);
      console.error(`[${jobId}] Full stderr:\n${ytStderr}`);

      // Delete incomplete files immediately before any retry
      cleanupDirSafe(jobTempDir);
      job.tempDir = null;

      // Retry at most once with a clean temp folder and fresh metadata extraction
      if (classified.retryable && attempt < 2 && activeJobs.has(jobId) && !job.cancelled) {
        console.warn(`[${jobId}] ${classified.code} detected — retrying once in 2s with clean temp folder and fresh extraction...`);
        job.status = 'processing';
        job.progress = 0;
        dbRun(`UPDATE downloads SET status = 'processing', progress = 0 WHERE id = ?`, [jobId]);
        setTimeout(() => {
          if (activeJobs.has(jobId) && !job.cancelled) {
            startDownload(jobId, attempt + 1);
          }
        }, 2000);
        return;
      }

      failJob(jobId, job, classified.message);
      return;
    }

    let outputFile;
    try {
      outputFile = findCompletedOutputFile(
        jobTempDir,
        jobSuffix,
        selection.isMp3 ? 'mp3' : 'mp4'
      );
    } catch (e) {
      console.error(`[${jobId}] Failed to read temp dir:`, e.message);
      failJob(jobId, job, `Failed to access temporary download folder: ${e.message}`);
      return;
    }

    if (!outputFile) {
      console.error(`[${jobId}] No completed output file found in ${jobTempDir}`);
      console.error(`[${jobId}] Full stderr:\n${ytStderr}`);
      const classified = classifyYtDlpError(ytStderr, ytStdout);
      failJob(jobId, job, `Output file missing after download. ${classified.message}`);
      return;
    }

    const tempFullPath = path.join(jobTempDir, outputFile);

    if (selection.isMp3 && !tempFullPath.toLowerCase().endsWith('.mp3')) {
      convertToMp3(jobId, tempFullPath, job, jobTempDir);
      return;
    }

    // Move finalized file from isolated temp directory into public downloads folder
    const finalPath = path.join(DOWNLOAD_DIR, outputFile);
    let stats;
    try {
      moveFileToFinalDir(tempFullPath, finalPath);
      stats = fs.statSync(finalPath);
    } catch (e) {
      console.error(`[${jobId}] Failed to finalize output file:`, e.message);
      failJob(jobId, job, `Failed to save completed file: ${e.message}`);
      return;
    } finally {
      cleanupDirSafe(jobTempDir);
      job.tempDir = null;
    }

    const relativePath = `/downloads/${outputFile}`;
    job.status = 'completed';
    job.file_path = relativePath;
    job.progress = 100;
    dbRun(
      `UPDATE downloads SET status = ?, progress = ?, title = COALESCE(?, title), file_path = ?, file_size = ?, error = NULL, completed_at = ? WHERE id = ?`,
      ['completed', 100, job.title || null, relativePath, stats.size, new Date().toISOString(), jobId]
    );
    console.log(`[${jobId}] Download completed — File: ${relativePath} (${stats.size} bytes)`);
    activeJobs.delete(jobId);
  });
}

function convertToMp3(jobId, inputPath, job, jobTempDir) {
  if (!refreshFfmpegIfMissing()) {
    failJob(jobId, job, 'FFmpeg not installed. Install FFmpeg to convert audio to MP3.');
    return;
  }

  const outputName = path.basename(inputPath).replace(/\.\w+$/, '.mp3');
  const tempOutputPath = path.join(jobTempDir, outputName);
  const finalOutputPath = path.join(DOWNLOAD_DIR, outputName);

  job.status = 'converting';
  job.progress = 95;
  dbRun(`UPDATE downloads SET status = ?, progress = ? WHERE id = ?`, ['converting', 95, jobId]);

  const ff = spawn(FFMPEG_PATH, [
    '-i', inputPath,
    '-vn',
    '-codec:a', 'libmp3lame',
    '-qscale:a', '2',
    '-progress', 'pipe:1',
    '-y',
    tempOutputPath,
  ], { windowsHide: true });

  let ffStderr = '';
  let duration = 0;

  ff.on('error', (err) => {
    console.error(`[${jobId}] FFmpeg spawn error:`, err.message);
    failJob(jobId, job, `FFmpeg not installed or failed to start: ${err.message}`);
  });

  ff.stderr.on('data', (data) => {
    const text = data.toString();
    ffStderr += text;
    const durMatch = text.match(/Duration: (\d+):(\d+):(\d+)\.(\d+)/);
    if (durMatch) {
      duration = parseInt(durMatch[1], 10) * 3600 + parseInt(durMatch[2], 10) * 60 + parseInt(durMatch[3], 10);
    }
  });

  ff.stdout.on('data', (data) => {
    const line = data.toString();
    const timeMatch = line.match(/out_time_us=(\d+)/);
    if (timeMatch && duration > 0) {
      const elapsed = parseInt(timeMatch[1], 10) / 1_000_000;
      const pct = Math.min(95 + (elapsed / duration) * 4, 99);
      job.progress = pct;
      dbRun(`UPDATE downloads SET status = ?, progress = ? WHERE id = ?`, ['converting', Math.round(pct * 10) / 10, jobId]);
    }
  });

  ff.on('close', (code) => {
    if (code !== 0) {
      console.error(`[${jobId}] FFmpeg conversion failed:`, ffStderr);
      failJob(jobId, job, ffStderr.slice(0, 600) || 'FFmpeg conversion failed.');
      return;
    }

    let stats;
    try {
      moveFileToFinalDir(tempOutputPath, finalOutputPath);
      stats = fs.statSync(finalOutputPath);
    } catch (e) {
      failJob(jobId, job, `Failed to save converted MP3 file: ${e.message}`);
      return;
    } finally {
      cleanupDirSafe(jobTempDir);
      job.tempDir = null;
    }

    const relativePath = `/downloads/${outputName}`;
    job.status = 'completed';
    job.progress = 100;
    job.file_path = relativePath;
    dbRun(
      `UPDATE downloads SET status = ?, progress = ?, title = COALESCE(?, title), file_path = ?, file_size = ?, error = NULL, completed_at = ? WHERE id = ?`,
      ['completed', 100, job.title || null, relativePath, stats.size, new Date().toISOString(), jobId]
    );
    console.log(`[${jobId}] MP3 conversion completed — File: ${relativePath} (${stats.size} bytes)`);
    activeJobs.delete(jobId);
  });
}

app.get('/api/download/status/:jobId', (req, res) => {
  const jobId = req.params.jobId;
  const job = activeJobs.get(jobId);

  if (job) {
    return res.json({
      jobId: job.id,
      status: job.status,
      progress: job.progress,
      title: job.title,
      file_path: job.file_path || null,
      error: job.error || null,
    });
  }

  const row = dbGet(`SELECT * FROM downloads WHERE id = ?`, [jobId]);
  if (!row) return res.status(404).json({ error: 'Job not found' });

  res.json({
    jobId: row.id,
    status: row.status,
    progress: row.progress,
    title: row.title,
    file_path: row.file_path,
    error: row.error,
  });
});

app.get('/api/status/:jobId', (req, res) => {
  const job = activeJobs.get(req.params.jobId);
  if (job) {
    return res.json({ id: job.id, progress: job.progress, status: job.status, title: job.title });
  }

  const row = dbGet(`SELECT * FROM downloads WHERE id = ?`, [req.params.jobId]);
  if (!row) return res.status(404).json({ error: 'Job not found' });

  res.json({
    id: row.id,
    url: row.url,
    title: row.title,
    format: row.format,
    quality: row.quality,
    status: row.status,
    progress: row.progress,
    file_path: row.file_path,
    file_size: row.file_size,
    error: row.error,
    created_at: row.created_at,
    completed_at: row.completed_at,
  });
});

app.get('/api/history', (_req, res) => {
  const rows = dbAll(`SELECT * FROM downloads ORDER BY created_at DESC LIMIT 50`);
  res.json(rows);
});

app.delete('/api/downloads/:id', (req, res) => {
  const job = activeJobs.get(req.params.id);
  if (job) {
    if (job.abort) job.abort();
    if (job.tempDir) cleanupDirSafe(job.tempDir);
    activeJobs.delete(req.params.id);
  }

  const row = dbGet(`SELECT * FROM downloads WHERE id = ?`, [req.params.id]);
  if (row && row.file_path) {
    const fileName = path.basename(row.file_path);
    const filePath = path.join(DOWNLOAD_DIR, fileName);
    try { fs.unlinkSync(filePath); } catch {}
  }

  dbRun(`DELETE FROM downloads WHERE id = ?`, [req.params.id]);
  res.json({ message: 'Deleted' });
});

// ──────────────────────────────────────────────────────────────────────────────
// 9. START SERVER WITH PORT FALLBACK
// ──────────────────────────────────────────────────────────────────────────────

async function startServer() {
  try {
    cleanupOrphanedTempDirs();

    console.log('🗄️  Initializing database...');
    await initDb();
    console.log('✅ Database initialized.');

    console.log(`🔍 Checking port ${PREFERRED_PORT}...`);
    const port = await listenWithRetry(app, PREFERRED_PORT, MAX_PORT_ATTEMPTS);

    if (port === 0) {
      console.error(`\n❌ No free port in range ${PREFERRED_PORT}-${PREFERRED_PORT + MAX_PORT_ATTEMPTS - 1}.`);
      console.error('   Free up a port or set PORT in .env to a different value.');
      process.exit(1);
    }

    const message = port === PREFERRED_PORT
      ? `✅ MediaHub backend running on http://localhost:${port}`
      : `   Port ${PREFERRED_PORT} was busy.\n✅ MediaHub backend running on http://localhost:${port}`;

    console.log('\n══════════════════════════════════════════════════');
    console.log(message);
    console.log(`   Process PID: ${process.pid}`);
    console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
    console.log('══════════════════════════════════════════════════\n');
  } catch (err) {
    console.error('\n❌ Failed to start server:');
    console.error(err);
    process.exit(1);
  }
}

// ──────────────────────────────────────────────────────────────────────────────
// 10. BOOT
// ──────────────────────────────────────────────────────────────────────────────

startServer();

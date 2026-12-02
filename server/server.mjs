import http from 'node:http';
import path from 'node:path';
import { createReadStream, existsSync, readFileSync, promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));

// 本地开发时读取项目根目录的 .env；线上由部署配置注入环境变量，不包含 .env 文件。
loadDotEnv();

function loadDotEnv() {
  try {
    const text = readFileSync(path.join(SCRIPT_DIR, '..', '.env'), 'utf8');
    for (const line of text.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!match || process.env[match[1]] !== undefined) {
        continue;
      }
      process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
    }
  } catch {
    // 没有 .env 文件时直接使用当前环境变量
  }
}

// 部署时本文件被复制到构建产物根目录；本地开发时位于 server/ 下，静态文件在 dist/。
const STATIC_ROOT = process.env.STATIC_DIR
  ? path.resolve(process.env.STATIC_DIR)
  : ([SCRIPT_DIR, path.join(SCRIPT_DIR, '..', 'dist')]
    .find((dir) => existsSync(path.join(dir, 'index.html'))) || SCRIPT_DIR);

const PORT = Number(process.env.PORT) || 8000;

// ── 模型接入配置 ──────────────────────────────────────────────
// 接口地址、模型、密钥三项均可通过环境变量覆盖，也可直接修改这里的默认值。
const LLM_CONFIG = {
  baseUrl: (process.env.LLM_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/+$/, ''),
  model: process.env.LLM_MODEL || 'nvidia/nemotron-3-super-120b-a12b:free',
  apiKey: (process.env.LLM_API_KEY || '').trim(),
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json; charset=utf-8',
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/api/health') {
    sendJson(res, 200, { ok: true, model: LLM_CONFIG.model, key_configured: Boolean(LLM_CONFIG.apiKey) });
    return;
  }

  if (url.pathname === '/api/divine') {
    if (req.method !== 'POST') {
      sendJson(res, 405, { error: { message: 'Method Not Allowed' } });
      return;
    }
    handleDivine(req, res);
    return;
  }

  if (req.method === 'GET' || req.method === 'HEAD') {
    serveStatic(req, res, url).catch(() => {
      if (!res.headersSent) {
        sendJson(res, 500, { error: { message: '静态资源读取失败。' } });
      }
    });
    return;
  }

  sendJson(res, 405, { error: { message: 'Method Not Allowed' } });
});

async function handleDivine(req, res) {
  if (!LLM_CONFIG.apiKey) {
    sendJson(res, 503, { error: { message: '服务端还没有配置模型密钥。' } });
    return;
  }

  let messages;
  try {
    const raw = await readBody(req);
    const body = JSON.parse(raw || '{}');
    messages = normalizeMessages(body.messages);
  } catch (caught) {
    sendJson(res, 400, { error: { message: caught.message || '请求格式不正确。' } });
    return;
  }

  if (!messages) {
    sendJson(res, 400, { error: { message: '对话内容不合法。' } });
    return;
  }

  const controller = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  let upstream;
  try {
    upstream = await fetch(`${LLM_CONFIG.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${LLM_CONFIG.apiKey}`,
        'X-Title': 'Tarot Helper',
      },
      body: JSON.stringify({
        model: LLM_CONFIG.model,
        temperature: 0.7,
        stream: true,
        messages,
      }),
      signal: controller.signal,
    });
  } catch (caught) {
    if (controller.signal.aborted) {
      return;
    }
    sendJson(res, 502, { error: { message: `无法连接模型接口：${caught.message}` } });
    return;
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => '');
    sendJson(res, upstream.status || 502, {
      error: { message: text.slice(0, 500) || `模型请求失败（${upstream.status}）` },
    });
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });

  try {
    for await (const chunk of upstream.body) {
      res.write(chunk);
    }
    res.end();
  } catch {
    res.end();
  }
}

function normalizeMessages(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > 8) {
    return null;
  }

  const messages = [];
  let total = 0;

  for (const item of input) {
    if (!item || typeof item !== 'object') {
      return null;
    }
    const { role, content } = item;
    if (!['system', 'user', 'assistant'].includes(role)) {
      return null;
    }
    if (typeof content !== 'string' || !content.trim()) {
      return null;
    }
    total += content.length;
    if (total > 20000) {
      return null;
    }
    messages.push({ role, content });
  }

  return messages;
}

function readBody(req, limit = 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];

    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error('请求内容过大。'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function serveStatic(req, res, url) {
  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    sendJson(res, 400, { error: { message: '路径不合法。' } });
    return;
  }

  const relative = path.posix.normalize(pathname).replace(/^\/+/, '');
  if (relative.startsWith('..')) {
    sendJson(res, 403, { error: { message: 'Forbidden' } });
    return;
  }

  let filePath = path.join(STATIC_ROOT, relative);
  if (!filePath.startsWith(STATIC_ROOT) || relative.includes('\0')) {
    sendJson(res, 403, { error: { message: 'Forbidden' } });
    return;
  }

  let stats = await statOrNull(filePath);
  if (stats?.isDirectory()) {
    filePath = path.join(filePath, 'index.html');
    stats = await statOrNull(filePath);
  }

  // 单页应用：无扩展名的路径回退到 index.html
  if (!stats && path.extname(relative) === '') {
    filePath = path.join(STATIC_ROOT, 'index.html');
    stats = await statOrNull(filePath);
  }

  if (!stats) {
    sendJson(res, 404, { error: { message: 'Not Found' } });
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, {
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Content-Length': stats.size,
    'Cache-Control': filePath.includes(`${path.sep}assets${path.sep}`)
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }

  createReadStream(filePath).pipe(res);
}

async function statOrNull(target) {
  try {
    return await fs.stat(target);
  } catch {
    return null;
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Tarot Helper 服务已启动：http://0.0.0.0:${PORT}`);
  console.log(`静态目录：${STATIC_ROOT}`);
  console.log(`模型：${LLM_CONFIG.model}${LLM_CONFIG.apiKey ? '' : '（尚未配置 LLM_API_KEY）'}`);
});

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

// Load .env locally if present (without extra dependencies)
const envPath = path.join(ROOT_DIR, '.env');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
}

const PORT = Number(process.env.PORT || 3000);
const WISPR_ENDPOINT =
  process.env.WISPR_FLOW_API_URL || 'https://platform-api.wisprflow.ai/api/v1/dash/api';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readJsonBody(req, maxBytes = 28 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function handleApi(req, res, urlPath) {
  if (req.method === 'GET' && urlPath === '/api/health') {
    return sendJson(res, 200, {
      ok: true,
      service: 'kadaikural',
      wisprConfigured: Boolean(process.env.WISPR_FLOW_API_KEY),
    });
  }

  if (req.method === 'GET' && urlPath === '/api/wispr/status') {
    return sendJson(res, 200, {
      configured: Boolean(process.env.WISPR_FLOW_API_KEY),
      endpoint: WISPR_ENDPOINT,
    });
  }

  if (req.method === 'POST' && urlPath === '/api/wispr/transcribe') {
    const apiKey = process.env.WISPR_FLOW_API_KEY;
    if (!apiKey) {
      return sendJson(res, 503, {
        error: 'WISPR_FLOW_API_KEY_MISSING',
        message:
          'WISPR_FLOW_API_KEY is not set on the server. Using browser speech recognition fallback.',
      });
    }

    try {
      const body = await readJsonBody(req);
      if (!body.audio || typeof body.audio !== 'string') {
        return sendJson(res, 400, {
          error: 'INVALID_AUDIO',
          message: 'Base64-encoded 16kHz WAV audio is required.',
        });
      }

      const payload = {
        audio: body.audio,
        ...(Array.isArray(body.language) && body.language.length > 0
          ? { language: body.language }
          : {}),
        context: {
          app: {
            name: 'KadaiKural',
            type: 'other',
          },
          dictionary_context: Array.isArray(body.dictionaryContext)
            ? body.dictionaryContext.slice(0, 100)
            : [],
          user_first_name: body.ownerName || 'Shop Owner',
          ...(body.beforeText
            ? {
                textbox_contents: {
                  before_text: String(body.beforeText),
                  selected_text: '',
                  after_text: '',
                },
              }
            : {}),
        },
      };

      const upstream = await fetch(WISPR_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(payload),
      });

      const responseText = await upstream.text();
      let parsed;
      try {
        parsed = JSON.parse(responseText);
      } catch {
        parsed = { raw: responseText };
      }

      if (!upstream.ok) {
        return sendJson(res, upstream.status, {
          error: 'WISPR_UPSTREAM_ERROR',
          message: parsed?.message || parsed?.error || 'Wispr Flow transcription failed',
          details: parsed,
        });
      }

      const transcript =
        parsed?.text ||
        parsed?.transcript ||
        parsed?.data?.text ||
        '';

      return sendJson(res, 200, {
        text: transcript,
        language: parsed?.detected_language || parsed?.language || null,
        provider: 'wispr-flow',
      });
    } catch (err) {
      return sendJson(res, 500, {
        error: 'SERVER_ERROR',
        message: err instanceof Error ? err.message : 'Unexpected server error',
      });
    }
  }

  return sendJson(res, 404, { error: 'Not found' });
}

function serveStatic(req, res, urlPath) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('KadaiKural API server running. Build frontend with "npm run build".');
    return;
  }

  const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
  let filePath = path.join(DIST_DIR, safePath === '/' ? 'index.html' : safePath);

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(DIST_DIR, 'index.html');
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': contentType });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (reqUrl.pathname.startsWith('/api/')) {
    await handleApi(req, res, reqUrl.pathname);
    return;
  }
  serveStatic(req, res, reqUrl.pathname);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`KadaiKural server listening on http://0.0.0.0:${PORT}`);
  console.log(
    `Wispr Flow API: ${process.env.WISPR_FLOW_API_KEY ? 'CONFIGURED' : 'NOT CONFIGURED (fallback active)'}`,
  );
});

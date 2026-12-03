import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

interface OperatorCredential {
  username: string;
  operatorId: string;
  salt: string;
  passwordHash: string;
}

interface ActiveSession {
  username: string;
  operatorId: string;
  issuedAt: number;
}

let claimedCredential: OperatorCredential | null = null;
const activeSessions = new Map<string, ActiveSession>();

function hashPasswordScrypt(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function constantTimeMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function getEnvPasscode(): string | null {
  const raw = process.env.STORMX_OPERATOR_PASSCODE?.trim();
  return raw && raw.length > 0 ? raw : null;
}

function extractBearerToken(req: express.Request): string | null {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return token.length > 0 ? token : null;
}

function getSessionFromRequest(req: express.Request): ActiveSession | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  return activeSessions.get(token) ?? null;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'storm-x-nexus' });
  });

  app.get('/api/auth/status', (req, res) => {
    const envPasscode = getEnvPasscode();
    const configured = Boolean(envPasscode || claimedCredential);
    const session = getSessionFromRequest(req);
    res.json({
      configured,
      requiresInitialSetup: !configured,
      sessionValid: Boolean(session),
      operator: session ? { username: session.username, operatorId: session.operatorId } : null,
    });
  });

  app.post('/api/auth/claim', (req, res) => {
    if (getEnvPasscode() || claimedCredential) {
      res.status(409).json({
        error: 'Operator credentials are already initialized. Please sign in with your configured account.',
      });
      return;
    }

    const { username, operatorId, password } = req.body ?? {};
    if (
      typeof username !== 'string' ||
      typeof operatorId !== 'string' ||
      typeof password !== 'string' ||
      username.trim().length < 2 ||
      operatorId.trim().length < 2 ||
      password.length < 4
    ) {
      res.status(400).json({
        error: 'Provide a valid Username, Operator ID (min 2 chars), and Password (min 4 chars).',
      });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPasswordScrypt(password, salt);
    claimedCredential = {
      username: username.trim(),
      operatorId: operatorId.trim().toUpperCase(),
      salt,
      passwordHash,
    };

    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, {
      username: claimedCredential.username,
      operatorId: claimedCredential.operatorId,
      issuedAt: Date.now(),
    });

    res.json({
      token,
      operator: {
        username: claimedCredential.username,
        operatorId: claimedCredential.operatorId,
      },
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const { username, operatorId, password } = req.body ?? {};
    if (
      typeof username !== 'string' ||
      typeof operatorId !== 'string' ||
      typeof password !== 'string' ||
      !username.trim() ||
      !operatorId.trim() ||
      !password
    ) {
      res.status(400).json({
        error: 'Username, Operator ID, and Password are all required.',
      });
      return;
    }

    const cleanUser = username.trim();
    const cleanId = operatorId.trim().toUpperCase();
    const envPasscode = getEnvPasscode();

    if (envPasscode) {
      if (!constantTimeMatch(password, envPasscode)) {
        res.status(401).json({ error: 'Invalid operator credentials.' });
        return;
      }
    } else if (claimedCredential) {
      const candidateHash = hashPasswordScrypt(password, claimedCredential.salt);
      const userMatches = cleanUser.toLowerCase() === claimedCredential.username.toLowerCase();
      const idMatches = cleanId === claimedCredential.operatorId;
      const passMatches = constantTimeMatch(candidateHash, claimedCredential.passwordHash);
      if (!userMatches || !idMatches || !passMatches) {
        res.status(401).json({ error: 'Invalid Username, Operator ID, or Password.' });
        return;
      }
    } else {
      res.status(409).json({
        error: 'Operator credentials not initialized yet. Complete initial setup first.',
      });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    activeSessions.set(token, {
      username: cleanUser,
      operatorId: cleanId,
      issuedAt: Date.now(),
    });

    res.json({
      token,
      operator: {
        username: cleanUser,
        operatorId: cleanId,
      },
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      activeSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.post('/api/copilot', async (req, res) => {
    const authConfigured = Boolean(getEnvPasscode() || claimedCredential);
    const session = getSessionFromRequest(req);
    if (authConfigured && !session) {
      res.status(401).json({ error: 'Operator authentication required for AI Energy Copilot.' });
      return;
    }

    const { question, telemetryContext, history } = req.body ?? {};

    if (typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Pertanyaan operator tidak boleh kosong.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY belum dikonfigurasi pada Secrets panel. Tambahkan kunci API untuk mengaktifkan AI Energy Copilot.',
      });
      return;
    }

    const systemInstruction = `Anda adalah AI Energy Copilot untuk "Project Storm X Nexus" — Smart Coastal Defense & Renewable Energy Command Center.
Tugas Anda membantu operator ruang kendali menganalisis anomali energi, efisiensi Wave Energy Converter (WEC), Solar Array, Battery Storage (BMS), Power Grid, dan beban sistem pertahanan pesisir (Coastal Barrier System).
Aturan jawaban:
1. Jawab ringkas, teknis, akurat, dan terstruktur menggunakan data telemetri realtime yang diberikan.
2. Jika ditanya mengapa produksi energi turun, periksa secara spesifik: tinggi/periode gelombang laut (WEC), iradiasi surya (cloud cover), suhu panel/kabel, status turbin/generator, dan efisiensi inverter/konverter daya.
3. Selalu sertakan angka telemetri aktual (kW, Volt, Ampere, °C, SOC %, Hz) dan rekomendasi tindakan operator yang konkret.
4. Gunakan bahasa yang sama dengan pertanyaan pengguna (English, 中文, atau Bahasa Indonesia).`;

    const contextSummary = telemetryContext
      ? `\n\n[LIVE TELEMETRY SNAPSHOT]\n${JSON.stringify(telemetryContext, null, 2)}`
      : '';

    const priorTurns = Array.isArray(history)
      ? history
          .slice(-6)
          .filter(
            (m): m is { role: 'user' | 'model'; text: string } =>
              Boolean(m && (m.role === 'user' || m.role === 'model') && typeof m.text === 'string'),
          )
          .map((m) => `${m.role === 'user' ? 'Operator' : 'Copilot'}: ${m.text}`)
          .join('\n')
      : '';

    const prompt = `${priorTurns ? `Riwayat percakapan:\n${priorTurns}\n\n` : ''}Pertanyaan Operator: ${question.trim()}${contextSummary}`;

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
        },
      });

      const answer = response.text?.trim();
      if (!answer) {
        res.status(502).json({ error: 'Model tidak mengembalikan respons teks.' });
        return;
      }

      res.json({ answer });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghubungi Gemini API.';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Storm X Nexus command server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  generateExecutiveReport,
  runCommandQuery,
  runSwarmCoordination,
} from './server/agents.ts';
import type { OperationalSnapshot } from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

function isValidSnapshot(value: unknown): value is OperationalSnapshot {
  if (!value || typeof value !== 'object') return false;
  const s = value as Record<string, unknown>;
  return (
    (s.dataSourceMode === 'simulated' || s.dataSourceMode === 'firestore') &&
    Array.isArray(s.emergencies) &&
    Array.isArray(s.supplies) &&
    Array.isArray(s.suppliers) &&
    Array.isArray(s.vehicles) &&
    Array.isArray(s.reliefRequests) &&
    Array.isArray(s.routes)
  );
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const explicitStatus =
    err && typeof err === 'object' && 'statusCode' in err && typeof (err as { statusCode?: number }).statusCode === 'number'
      ? (err as { statusCode: number }).statusCode
      : 500;

  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 400, message: raw };
  }
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403') || raw.includes('401')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Please check or select your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please retry shortly or check quota in Settings > Secrets.',
    };
  }
  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 404,
      message: 'Requested Gemini model was not found or is unavailable for this key.',
    };
  }
  return { status: explicitStatus, message: raw || 'Upstream Gemini AI request failed.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const key = process.env.GEMINI_API_KEY;
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.trim().length > 0),
    });
  });

  app.post('/api/agents/swarm', async (req: Request, res: Response) => {
    try {
      const { focusArea, snapshot } = req.body ?? {};
      if (!isValidSnapshot(snapshot)) {
        res.status(400).json({ error: 'Invalid operational snapshot payload.' });
        return;
      }
      const safeFocus = typeof focusArea === 'string' ? focusArea.slice(0, 200) : undefined;
      const result = await runSwarmCoordination(snapshot, safeFocus);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/agents/command', async (req: Request, res: Response) => {
    try {
      const { message, history, snapshot } = req.body ?? {};
      if (typeof message !== 'string' || message.trim().length === 0 || message.length > 2000) {
        res.status(400).json({ error: 'Command message must be a non-empty string under 2000 characters.' });
        return;
      }
      if (!isValidSnapshot(snapshot)) {
        res.status(400).json({ error: 'Invalid operational snapshot payload.' });
        return;
      }
      const safeHistory = Array.isArray(history)
        ? history
            .filter(
              (item): item is { role: 'user' | 'assistant'; text: string } =>
                Boolean(item) &&
                (item.role === 'user' || item.role === 'assistant') &&
                typeof item.text === 'string'
            )
            .slice(-10)
            .map((item) => ({ role: item.role, text: item.text.slice(0, 2000) }))
        : [];
      const result = await runCommandQuery(message.trim(), safeHistory, snapshot);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/agents/report', async (req: Request, res: Response) => {
    try {
      const { snapshot } = req.body ?? {};
      if (!isValidSnapshot(snapshot)) {
        res.status(400).json({ error: 'Invalid operational snapshot payload.' });
        return;
      }
      const result = await generateExecutiveReport(snapshot);
      res.json(result);
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.use('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RESQ server running on http://0.0.0.0:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

startServer();

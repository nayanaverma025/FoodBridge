import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { initializeApp as initializeAdminApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth as getAdminAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let firebaseProjectId = '';
try {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
    firebaseProjectId = raw.projectId || '';
  }
} catch (err) {
  console.warn('Could not read firebase-applet-config.json:', err);
}

const adminApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeAdminApp({ projectId: firebaseProjectId })
  : null;

const ADMIN_EMAIL = 'naynaverma025@gmail.com';
const SRC_ASSETS_IMAGES_DIR = path.resolve(__dirname, 'src', 'assets', 'images');
const DIST_ASSETS_IMAGES_DIR = path.resolve(__dirname, 'dist', 'src', 'assets', 'images');
const ASSETS_IMAGES_DIR = fs.existsSync(SRC_ASSETS_IMAGES_DIR)
  ? SRC_ASSETS_IMAGES_DIR
  : DIST_ASSETS_IMAGES_DIR;

const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// In-memory rate limiter
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
function checkRateLimit(key: string, maxRequests = 50, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

const apiTelemetry = {
  foodRecognitionRequests: 0,
  assistantRequests: 0,
  insightRequests: 0,
  matchExplainRequests: 0,
};

interface AuthedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified?: boolean;
  };
}

async function attachOptionalAuthAndRateLimit(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  let rateKey = `ip:${req.ip || 'unknown'}`;
  if (authHeader && authHeader.startsWith('Bearer ') && adminApp) {
    const token = authHeader.slice('Bearer '.length).trim();
    if (token) {
      try {
        const decoded = await getAdminAuth(adminApp).verifyIdToken(token);
        req.user = {
          uid: decoded.uid,
          email: decoded.email,
          emailVerified: decoded.email_verified,
        };
        rateKey = `uid:${decoded.uid}`;
      } catch {
        res.status(401).json({ error: 'Invalid or expired authentication token.' });
        return;
      }
    }
  }
  if (!checkRateLimit(rateKey, 50)) {
    res.status(429).json({ error: 'Rate limit exceeded. Please wait a few minutes before making more AI requests.' });
    return;
  }
  next();
}

async function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ') || !adminApp) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await getAdminAuth(adminApp).verifyIdToken(token);
    if (!decoded.email_verified || decoded.email !== ADMIN_EMAIL) {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

const VALID_CATEGORIES = [
  'Prepared Meals',
  'Bakery & Bread',
  'Fresh Produce',
  'Dairy & Chilled',
  'Packaged & Dry',
  'Beverages',
] as const;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      firebaseConfigured: Boolean(firebaseProjectId),
    });
  });

  // Feature 1: AI Food Recognition (Gemini Vision)
  app.post('/api/ai/food-recognize', attachOptionalAuthAndRateLimit, async (req: AuthedRequest, res) => {
    try {
      apiTelemetry.foodRecognitionRequests += 1;
      const ai = getAiClient();
      let imageBase64 = clampString(req.body?.imageBase64, 6_000_000);
      let mimeType = clampString(req.body?.mimeType, 80);
      const imageAssetPath = clampString(req.body?.imageAssetPath, 240);

      if (!imageBase64 && imageAssetPath) {
        if (!imageAssetPath.startsWith('/src/assets/images/')) {
          res.status(400).json({ error: 'Invalid sample asset path.' });
          return;
        }
        const fileName = path.basename(imageAssetPath);
        const resolvedPath = path.resolve(ASSETS_IMAGES_DIR, fileName);
        if (!resolvedPath.startsWith(ASSETS_IMAGES_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
          res.status(404).json({ error: 'Sample image file not found.' });
          return;
        }
        imageBase64 = fs.readFileSync(resolvedPath).toString('base64');
        mimeType = resolvedPath.endsWith('.png') ? 'image/png' : 'image/jpeg';
      }

      const allowedMimes = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
      if (!imageBase64 || !allowedMimes.has(mimeType)) {
        res.status(400).json({ error: 'Please upload a valid JPEG, PNG, or WebP food image.' });
        return;
      }

      const buffer = Buffer.from(imageBase64, 'base64');
      if (buffer.length > 4 * 1024 * 1024) {
        res.status(400).json({ error: 'Image exceeds the 4 MB upload limit.' });
        return;
      }

      const normalizedMime = mimeType === 'image/jpg' ? 'image/jpeg' : mimeType;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: imageBase64,
              },
            },
            {
              text: `Inspect this surplus food image for a food donation listing on FoodBridge.
Identify only what is visibly present:
1. foodName: clear short title of the food shown.
2. category: strictly one of ${VALID_CATEGORIES.join(', ')}.
3. description: concise 1-2 sentence description suitable for an NGO donor listing.
4. tags: 3 to 6 relevant descriptive tags (e.g., "baked goods", "vegetarian", "catering tray", "chilled").
5. suggestedStorage: general safe-handling reminder appropriate for this category (e.g. refrigeration or sealed transport).

CRITICAL SAFETY RULE: Never state or imply that the food is safe, fresh, unspoiled, or free of allergens based on the image. Visual inspection cannot establish food safety.`,
            },
          ],
        },
        config: {
          systemInstruction:
            'You are a careful food redistribution listing assistant. Describe visible food items accurately. Never claim visual inspection establishes food safety, freshness, or allergen status.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              foodName: { type: Type.STRING },
              category: { type: Type.STRING },
              description: { type: Type.STRING },
              tags: { type: Type.ARRAY, items: { type: Type.STRING } },
              suggestedStorage: { type: Type.STRING },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        foodName?: string;
        category?: string;
        description?: string;
        tags?: string[];
        suggestedStorage?: string;
      };

      const safeCategory = VALID_CATEGORIES.includes(parsed.category as (typeof VALID_CATEGORIES)[number])
        ? parsed.category
        : 'Prepared Meals';

      res.json({
        foodName: clampString(parsed.foodName, 120) || 'Surplus Food Batch',
        category: safeCategory,
        description: clampString(parsed.description, 500) || 'Surplus food batch ready for donor verification.',
        tags: Array.isArray(parsed.tags) ? parsed.tags.map((t) => clampString(t, 32)).filter(Boolean).slice(0, 6) : [],
        suggestedStorage:
          clampString(parsed.suggestedStorage, 160) || 'Store at appropriate temperature and confirm handling checklist.',
        safetyDisclaimer:
          'Visual AI recognition cannot establish food safety, freshness, or allergen status. Donor verification is mandatory before publishing.',
      });
    } catch (err) {
      console.error('AI food recognition error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to analyze food image.' });
    }
  });

  // Feature 2: Transparent Match Rationale (AI-assisted operational summary, no fabricated distances/locations)
  app.post('/api/ai/match-explain', attachOptionalAuthAndRateLimit, async (req: AuthedRequest, res) => {
    try {
      apiTelemetry.matchExplainRequests += 1;
      const ai = getAiClient();
      const foodName = clampString(req.body?.foodName, 140);
      const category = clampString(req.body?.category, 60);
      const quantityLabel = clampString(req.body?.quantityLabel, 60);
      const ngoName = clampString(req.body?.ngoName, 140);
      const totalScore = Number(req.body?.totalScore) || 0;
      const distanceKm = req.body?.distanceKm !== null && req.body?.distanceKm !== undefined ? Number(req.body.distanceKm) : null;
      const breakdown = req.body?.breakdown || {};

      if (!foodName || !ngoName) {
        res.status(400).json({ error: 'foodName and ngoName are required.' });
        return;
      }

      const prompt = `Explain why "${ngoName}" received a ${totalScore}% match score for rescuing "${foodName}" (${category}, ${quantityLabel}) using ONLY these verified deterministic metrics:
- Estimated distance: ${distanceKm !== null ? `${distanceKm.toFixed(1)} km` : 'Coordinates unavailable'}
- Breakdown scores: ${JSON.stringify(breakdown)}
Provide 2 concise sentences explaining the logistics fit and 1 practical pickup coordination tip. Do NOT invent addresses, travel times, or availability not present in the metrics.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are a concise logistics coordinator for FoodBridge. Only reference supplied numbers and never invent locations or capacities.',
        },
      });

      res.json({ explanation: response.text?.trim() || 'Strong operational alignment across category and capacity.' });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate match explanation.' });
    }
  });

  // Feature 3: AI FoodBridge Assistant Chatbot
  app.post('/api/ai/assistant', attachOptionalAuthAndRateLimit, async (req: AuthedRequest, res) => {
    try {
      apiTelemetry.assistantRequests += 1;
      const ai = getAiClient();
      const message = clampString(req.body?.message, 3000);
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-16) : [];
      const userRole = clampString(req.body?.userRole, 40) || 'visitor';
      const platformContext = clampString(req.body?.platformContext, 2000);

      if (!message) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }

      const formattedHistory = history.map((m: { role?: string; text?: string }) => ({
        role: m.role === 'model' ? 'model' : 'user',
        parts: [{ text: clampString(m.text, 3000) }],
      }));

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: formattedHistory,
        config: {
          systemInstruction: `You are the FoodBridge Assistant for "FoodBridge — Rescue Food. Reduce Waste. Feed Communities."
Current user role: ${userRole}.
Help users:
- Create clear food donation listings (explain photo upload + donor safety verification checklist).
- Discover available donations and understand how Smart Matching works (30% proximity, 20% category, 20% quantity, 15% NGO availability, 15% timing).
- Understand the 7-stage lifecycle: AVAILABLE -> REQUESTED -> ACCEPTED -> PICKUP SCHEDULED -> COLLECTED -> DELIVERED -> COMPLETED.
- Coordinate volunteer pickup and drop-off.
- Navigate pages (Dashboards, Marketplace, Add Donation, Smart Matching, Live Map, Requests, Tracking, Impact Analytics).
NEVER claim an image proves food safety, never invent donation listings or GPS coordinates, and keep responses crisp and practical.
Live platform summary:
${platformContext || 'Standard FoodBridge workspace'}`,
        },
      });

      const response = await chat.sendMessage({ message });
      res.json({ reply: response.text || 'I could not generate a response right now.' });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Assistant request failed.' });
    }
  });

  // Feature 4: AI Impact Insights
  app.post('/api/ai/impact-insights', attachOptionalAuthAndRateLimit, async (req: AuthedRequest, res) => {
    try {
      apiTelemetry.insightRequests += 1;
      const ai = getAiClient();
      const summaryStats = req.body?.summaryStats;
      if (!summaryStats || typeof summaryStats !== 'object') {
        res.status(400).json({ error: 'summaryStats object is required.' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze these FoodBridge redistribution metrics and produce clear operational insights. Always distinguish between completed verified records and sample baseline metrics if indicated.\n\nMETRICS:\n${JSON.stringify(summaryStats).slice(0, 5000)}`,
        config: {
          systemInstruction:
            'You are a sustainability and food logistics analyst. Report exact figures from the input, label meal/CO2 figures explicitly as estimates, and offer actionable operational recommendations.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              keyFindings: { type: Type.ARRAY, items: { type: Type.STRING } },
              operationalRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              assumptionsNote: { type: Type.STRING },
            },
          },
        },
      });

      res.json(JSON.parse((response.text ?? '{}').trim()));
    } catch (err) {
      console.error('Impact insights error:', err);
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate impact insights.' });
    }
  });

  app.get('/api/admin/metrics', requireAdmin, (_req, res) => {
    res.json({
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
      firebaseConfigured: Boolean(firebaseProjectId),
      telemetry: apiTelemetry,
      uptimeSeconds: Math.round(process.uptime()),
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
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

  const server = http.createServer(app);
  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`FoodBridge server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

import { auth } from './firebase';
import type {
  ChatMessage,
  FoodRecognitionResult,
  ImpactInsightResult,
  MatchScoreBreakdown,
  UserRole,
} from '../types';

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (auth.currentUser) {
    try {
      const token = await auth.currentUser.getIdToken();
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Fall back to unauthenticated headers in demo mode
    }
  }
  return headers;
}

async function handleApiResponse<T>(resp: Response): Promise<T> {
  const data = (await resp.json().catch(() => ({}))) as { error?: string } & T;
  if (!resp.ok) {
    throw new Error(data.error || `Request failed with status ${resp.status}`);
  }
  return data;
}

export async function checkApiHealth(): Promise<{
  status: string;
  geminiConfigured: boolean;
  firebaseConfigured: boolean;
}> {
  const resp = await fetch('/api/health');
  return handleApiResponse(resp);
}

export async function recognizeFoodImage(payload: {
  imageBase64?: string;
  mimeType?: string;
  imageAssetPath?: string;
}): Promise<FoodRecognitionResult> {
  const headers = await getAuthHeaders();
  const resp = await fetch('/api/ai/food-recognize', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return handleApiResponse<FoodRecognitionResult>(resp);
}

export async function explainMatchRationale(payload: {
  foodName: string;
  category: string;
  quantityLabel: string;
  ngoName: string;
  totalScore: number;
  distanceKm: number | null;
  breakdown: MatchScoreBreakdown;
}): Promise<{ explanation: string }> {
  const headers = await getAuthHeaders();
  const resp = await fetch('/api/ai/match-explain', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return handleApiResponse<{ explanation: string }>(resp);
}

export async function sendAssistantMessage(payload: {
  message: string;
  history: Pick<ChatMessage, 'role' | 'text'>[];
  userRole: UserRole | 'visitor';
  platformContext: string;
}): Promise<{ reply: string }> {
  const headers = await getAuthHeaders();
  const resp = await fetch('/api/ai/assistant', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  return handleApiResponse<{ reply: string }>(resp);
}

export async function generateImpactInsights(summaryStats: Record<string, unknown>): Promise<ImpactInsightResult> {
  const headers = await getAuthHeaders();
  const resp = await fetch('/api/ai/impact-insights', {
    method: 'POST',
    headers,
    body: JSON.stringify({ summaryStats }),
  });
  return handleApiResponse<ImpactInsightResult>(resp);
}

export async function fetchAdminServerMetrics(): Promise<{
  geminiConfigured: boolean;
  firebaseConfigured: boolean;
  telemetry: Record<string, number>;
  uptimeSeconds: number;
}> {
  const headers = await getAuthHeaders();
  const resp = await fetch('/api/admin/metrics', { headers });
  return handleApiResponse(resp);
}

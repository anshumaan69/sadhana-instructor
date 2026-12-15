export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://1ph0wu2fwqrds0x698xm7a3q.200.234.41.65.sslip.io/v1';

const ACCESS_TOKEN_KEY = 'sadhana_instructor_access_token';
const REFRESH_TOKEN_KEY = 'sadhana_instructor_refresh_token';
const USER_KEY = 'sadhana_instructor_user';

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code = 'API_ERROR',
    fieldErrors?: Record<string, string[]>
  ) {
    super(message);
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

export function getStoredTokens() {
  if (typeof window === 'undefined') {
    return { accessToken: null, refreshToken: null };
  }
  return {
    accessToken: localStorage.getItem(ACCESS_TOKEN_KEY),
    refreshToken: localStorage.getItem(REFRESH_TOKEN_KEY),
  };
}

export function setStoredTokens(accessToken: string, refreshToken?: string | null) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function setStoredUser(user: unknown) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function getStoredUser<T = Record<string, unknown>>(): T | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function clearStoredAuth() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code?: string;
    message?: string;
    fieldErrors?: Record<string, string[]>;
  };
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  refreshPromise = (async () => {
    const { refreshToken } = getStoredTokens();
    if (!refreshToken) return null;
    try {
      const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as ApiResponse<{
        accessToken: string;
        refreshToken?: string;
      }>;
      if (json.success && json.data?.accessToken) {
        setStoredTokens(json.data.accessToken, json.data.refreshToken);
        return json.data.accessToken;
      }
      return null;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retry = true
): Promise<T> {
  const { accessToken } = getStoredTokens();
  const headers = new Headers(options.headers);
  if (
    !headers.has('Content-Type') &&
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401 && retry) {
    const newToken = await tryRefreshToken();
    if (newToken) {
      return apiFetch<T>(path, options, false);
    }
    clearStoredAuth();
  }

  let json: ApiResponse<T> | null = null;
  try {
    json = (await res.json()) as ApiResponse<T>;
  } catch {
    if (!res.ok) {
      throw new ApiError(res.statusText || 'Request failed', res.status);
    }
    return undefined as T;
  }

  if (!res.ok || !json.success) {
    throw new ApiError(
      json.error?.message || res.statusText || 'Request failed',
      res.status,
      json.error?.code || 'API_ERROR',
      json.error?.fieldErrors
    );
  }

  return json.data as T;
}

export const instructorAuthApi = {
  login: (username: string, password: string) =>
    apiFetch<{
      accessToken: string;
      refreshToken: string;
      user: Record<string, unknown>;
    }>('/auth/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  logout: (deviceId?: string) =>
    apiFetch('/auth/logout', {
      method: 'POST',
      body: JSON.stringify(deviceId ? { deviceId } : {}),
    }),
  logoutAll: () =>
    apiFetch('/auth/logout-all', {
      method: 'POST',
    }),
  listAuthSessions: () =>
    apiFetch<{ items?: Record<string, unknown>[] } | Record<string, unknown>[]>(
      '/auth/sessions'
    ),
  revokeAuthSession: (sessionId: string) =>
    apiFetch(`/auth/sessions/${sessionId}`, {
      method: 'DELETE',
    }),
};

export const instructorApi = {
  // Courses & Curriculum
  uploadMedia: (file: File, purpose = 'course_cover') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('purpose', purpose);
    return apiFetch<{ id: string; url: string; signedAccessPath: string }>(
      '/media/upload',
      {
        method: 'POST',
        body: formData,
      }
    );
  },
  listCourses: () =>
    apiFetch<{ items?: Record<string, unknown>[]; courses?: Record<string, unknown>[] }>(
      '/admin/courses'
    ),
  getCourse: (courseId: string) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}`),
  createCourse: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/admin/courses', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateCourse: (courseId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  createModule: (courseId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/modules`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  createLesson: (courseId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/lessons`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  reorderLessons: (courseId: string, orderedLessonIds: string[]) =>
    apiFetch<Record<string, unknown>>(
      `/admin/courses/${courseId}/lessons/reorder`,
      {
        method: 'PUT',
        body: JSON.stringify({ orderedLessonIds }),
      }
    ),
  addLessonBlock: (lessonId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/lessons/${lessonId}/blocks`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  deleteLessonBlock: (blockId: string) =>
    apiFetch<{ id: string; deleted: boolean }>(`/admin/blocks/${blockId}`, {
      method: 'DELETE',
    }),
  createQuiz: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/admin/quizzes', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  saveReleaseRules: (courseId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/rules`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  createCohort: (courseId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/cohorts`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  createOffer: (courseId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/offers`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  previewCourse: (courseId: string, body?: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/preview`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    }),
  validateCourse: (courseId: string) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/validate`, {
      method: 'POST',
    }),
  publishCourse: (courseId: string) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/publish`, {
      method: 'POST',
    }),
  archiveCourse: (courseId: string, reason: string) =>
    apiFetch<Record<string, unknown>>(`/admin/courses/${courseId}/archive`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // Live Sessions
  listSessions: () =>
    apiFetch<
      | Record<string, unknown>[]
      | { items?: Record<string, unknown>[]; sessions?: Record<string, unknown>[] }
    >('/sessions'),
  getGoogleStatus: () =>
    apiFetch<Record<string, unknown>>('/admin/integrations/google/status'),
  connectGoogleHost: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/admin/integrations/google/connect', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  createSession: (body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>('/admin/sessions', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  rescheduleSession: (sessionId: string, body: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/sessions/${sessionId}/reschedule`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  cancelSession: (sessionId: string, body?: Record<string, unknown>) =>
    apiFetch<Record<string, unknown>>(`/admin/sessions/${sessionId}/cancel`, {
      method: 'POST',
      body: JSON.stringify(body || {}),
    }),
  syncZoomRecordings: (sessionId: string) =>
    apiFetch<Record<string, unknown>>(
      `/admin/sessions/${sessionId}/zoom/sync-recordings`,
      { method: 'POST' }
    ),

  // Learner Progress
  listLearnerProgress: (courseId?: string) =>
    apiFetch<{ items?: Record<string, unknown>[] }>(
      `/admin/learners/progress${courseId ? `?courseId=${encodeURIComponent(courseId)}` : ''}`
    ),
};

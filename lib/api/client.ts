import type {
  ApiError,
  AuthSession,
  CreateScanRequest,
  DashboardStats,
  Finding,
  LoginInput,
  Organization,
  PatchFindingRequest,
  Scan,
  ScanStatus,
  SignupInput,
  User,
} from "@/types";

export const IS_MOCK_API = false;
export const IS_DEV_AUTH_BYPASS = process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === "true";
export const IS_DEV_AUTO_LOGIN = process.env.NEXT_PUBLIC_DEV_AUTO_LOGIN === "true";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";

let accessTokenMemory: string | null = null;

export function setAccessToken(token: string | null): void {
  accessTokenMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export class ApiClientError extends Error {
  public readonly apiError: ApiError;

  constructor(apiError: ApiError) {
    super(apiError.message);
    this.name = "ApiClientError";
    this.apiError = apiError;
  }
}

async function tryRefreshToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
      method: "POST",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { token?: string };
    if (data.token) {
      setAccessToken(data.token);
      return data.token;
    }
    return null;
  } catch {
    return null;
  }
}

async function requestJson<T>(
  path: string,
  init?: RequestInit,
  allowRefresh = true
): Promise<T> {
  const token = getAccessToken();
  const hasBody = init?.body !== undefined && !(init.body instanceof FormData);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(hasBody ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiClientError({
      code: "API_UNREACHABLE",
      message: `Cannot reach API at ${API_BASE_URL}. Is the backend running?`,
      status: 0,
    });
  }

  if (res.status === 401 && allowRefresh && !path.includes("/auth/")) {
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      return requestJson<T>(path, init, false);
    }
    setAccessToken(null);
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.assign("/login");
    }
  }

  if (!res.ok) {
    let payload: Partial<ApiError> = {};
    try {
      payload = (await res.json()) as Partial<ApiError>;
    } catch {
      // ignore parse error
    }
    throw new ApiClientError({
      code: payload.code ?? "HTTP_ERROR",
      message: payload.message ?? `Request failed with status ${res.status}`,
      status: res.status,
      details: payload.details,
    });
  }

  return (await res.json()) as T;
}

async function waitForScanCompletion(
  scanId: string,
  onStatusChange?: (status: ScanStatus) => void
): Promise<Scan> {
  if (typeof window !== "undefined" && typeof EventSource !== "undefined") {
    const token = getAccessToken();
    const url = `${API_BASE_URL}/api/v1/scans/${encodeURIComponent(scanId)}/events${
      token ? `?token=${encodeURIComponent(token)}` : ""
    }`;

    let needsPollingFallback = false;
    await new Promise<void>((resolve, reject) => {
      const es = new EventSource(url, { withCredentials: true });
      const timeout = setTimeout(() => {
        needsPollingFallback = true;
        es.close();
        resolve();
      }, 30_000);

      es.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as { status?: ScanStatus; error?: string };
          if (data.status) {
            onStatusChange?.(data.status);
          }
          if (data.status === "completed" || data.status === "cancelled") {
            clearTimeout(timeout);
            es.close();
            resolve();
          } else if (data.status === "failed") {
            clearTimeout(timeout);
            es.close();
            reject(new Error(data.error ?? "Scan failed"));
          }
        } catch {
          // ignore malformed SSE chunk
        }
      };

      es.onerror = () => {
        clearTimeout(timeout);
        needsPollingFallback = true;
        es.close();
        resolve();
      };
    });

    if (needsPollingFallback) {
      for (let i = 0; i < 40; i++) {
        const current = await getScanById(scanId);
        onStatusChange?.(current.status);
        if (current.status === "completed" || current.status === "cancelled") return current;
        if (current.status === "failed") {
          throw new Error("Scan failed during background execution");
        }
        await new Promise((r) => setTimeout(r, 500));
      }
    }
  }

  return getScanById(scanId);
}

export async function postScan(
  payload: CreateScanRequest,
  onStatusChange?: (status: ScanStatus) => void,
  onScanCreated?: (scanId: string) => void
): Promise<Scan> {
  onStatusChange?.("queued");
  const created = await requestJson<Scan>("/api/v1/scans", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  onScanCreated?.(created.id);
  onStatusChange?.(created.status);
  if (created.status === "completed" || created.status === "cancelled") return created;
  return waitForScanCompletion(created.id, onStatusChange);
}

export async function cancelScan(scanId: string): Promise<{ id: string; status: ScanStatus }> {
  return requestJson<{ id: string; status: ScanStatus }>(
    `/api/v1/scans/${encodeURIComponent(scanId)}/cancel`,
    { method: "POST" }
  );
}

export interface GetScansParams {
  q?: string;
  agent?: string;
  language?: string;
  status?: string;
  severity?: string;
  from?: string;
  to?: string;
  sort?: "date" | "score" | "findings";
  page?: number;
  pageSize?: number;
}

export interface GetScansResponse {
  items: Scan[];
  total: number;
  page: number;
  pageSize: number;
}

export async function getScans(params: GetScansParams = {}): Promise<GetScansResponse> {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.agent) query.set("agent", params.agent);
  if (params.language) query.set("language", params.language);
  if (params.status) query.set("status", params.status);
  if (params.severity) query.set("severity", params.severity);
  if (params.from) query.set("from", params.from);
  if (params.to) query.set("to", params.to);
  if (params.sort) query.set("sort", params.sort);
  if (params.page) query.set("page", String(params.page));
  if (params.pageSize) query.set("pageSize", String(params.pageSize));
  return requestJson<GetScansResponse>(`/api/v1/scans?${query.toString()}`);
}

export async function getScanById(id: string): Promise<Scan> {
  return requestJson<Scan>(`/api/v1/scans/${encodeURIComponent(id)}`);
}

export async function deleteScan(id: string): Promise<{ deleted: boolean; id: string }> {
  return requestJson<{ deleted: boolean; id: string }>(
    `/api/v1/scans/${encodeURIComponent(id)}`,
    { method: "DELETE" }
  );
}

export async function rerunScan(id: string): Promise<Scan> {
  return requestJson<Scan>(`/api/v1/scans/${encodeURIComponent(id)}/rerun`, {
    method: "POST",
  });
}

export async function bulkScansAction(
  ids: string[],
  action: "delete" | "export"
): Promise<{ affected?: number; items?: Scan[] }> {
  return requestJson<{ affected?: number; items?: Scan[] }>("/api/v1/scans/bulk", {
    method: "POST",
    body: JSON.stringify({ ids, action }),
  });
}

export async function patchFinding(
  findingId: string,
  payload: PatchFindingRequest & { scanId?: string }
): Promise<Finding> {
  return requestJson<Finding>(`/api/v1/findings/${encodeURIComponent(findingId)}`, {
    method: "PATCH",
    body: JSON.stringify({ status: payload.status, reason: payload.reason }),
  });
}

export async function verifyFindingFix(
  findingId: string,
  patchedCode: string,
  language: string
): Promise<{ verified: boolean; ruleId: string; remainingFindingsCount: number; finding: Finding }> {
  return requestJson(`/api/v1/findings/${encodeURIComponent(findingId)}/verify-fix`, {
    method: "POST",
    body: JSON.stringify({ patchedCode, language }),
  });
}

export async function exportScanReport(
  scanId: string,
  format: "json" | "markdown" | "sarif"
): Promise<string> {
  const token = getAccessToken();
  const res = await fetch(
    `${API_BASE_URL}/api/v1/scans/${encodeURIComponent(scanId)}/export?format=${format}`,
    {
      credentials: "include",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }
  );
  if (!res.ok) {
    throw new ApiClientError({
      code: "EXPORT_FAILED",
      message: `Export failed with status ${res.status}`,
      status: res.status,
    });
  }
  return res.text();
}

export async function devLogin(): Promise<AuthSession> {
  const session = await requestJson<AuthSession>("/api/v1/auth/dev-login", {
    method: "POST",
  });
  setAccessToken(session.token);
  return session;
}

export async function login(payload: LoginInput): Promise<AuthSession> {
  const session = await requestJson<AuthSession>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setAccessToken(session.token);
  return session;
}

export async function signup(payload: SignupInput): Promise<AuthSession> {
  const session = await requestJson<AuthSession>("/api/v1/auth/signup", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setAccessToken(session.token);
  return session;
}

export async function restoreSession(): Promise<{
  user: User;
  organizations: Organization[];
} | null> {
  if (!getAccessToken()) {
    const refreshed = await tryRefreshToken();
    if (!refreshed) return null;
  }
  try {
    return await requestJson<{ user: User; organizations: Organization[] }>(
      "/api/v1/auth/me",
      undefined,
      false
    );
  } catch {
    setAccessToken(null);
    return null;
  }
}

export async function logoutApi(): Promise<void> {
  setAccessToken(null);
  try {
    await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
  } catch {
    // ignore network failure on logout
  }
}

export async function getHealthStatus(): Promise<{ status: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (!res.ok) return { status: "down" };
    return (await res.json()) as { status: string };
  } catch {
    return { status: "down" };
  }
}

export interface OrgSettingsDto {
  requireAiConsent: boolean;
  redactSecrets: boolean;
  storeSourceCode: boolean;
  autoSarifOnCritical: boolean;
  retentionDays?: number;
  llmProvider: "mock" | "anthropic" | "openai" | "gemini" | "ollama";
  llmModel?: string;
  llmKeyConfigured?: boolean;
  llmKeyLast4?: string;
}

export async function getOrgSettings(): Promise<OrgSettingsDto> {
  return requestJson<OrgSettingsDto>("/api/v1/org/settings");
}

export async function updateOrgSettings(
  patch: Partial<OrgSettingsDto> & { llmApiKey?: string }
): Promise<OrgSettingsDto> {
  return requestJson<OrgSettingsDto>("/api/v1/org/settings", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  scopes?: string[];
  lastUsedAt: string | null;
  createdAt: string;
}

export async function getApiKeys(): Promise<ApiKeyItem[]> {
  const res = await requestJson<{ items: ApiKeyItem[] }>("/api/v1/api-keys");
  return res.items;
}

export async function createApiKey(
  name: string,
  scopes: string[] = ["scans:read", "scans:write"]
): Promise<ApiKeyItem & { apiKey: string }> {
  return requestJson<ApiKeyItem & { apiKey: string }>("/api/v1/api-keys", {
    method: "POST",
    body: JSON.stringify({ name, scopes }),
  });
}

export async function revokeApiKey(id: string): Promise<void> {
  await requestJson<{ revoked: boolean }>(`/api/v1/api-keys/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}

export async function getDashboardStats(params?: {
  range?: "7d" | "30d" | "90d" | "all";
  agent?: string;
  language?: string;
}): Promise<DashboardStats> {
  const query = new URLSearchParams();
  if (params?.range) query.set("range", params.range);
  if (params?.agent && params.agent !== "all") query.set("agent", params.agent);
  if (params?.language && params.language !== "all") query.set("language", params.language);
  const qs = query.toString();
  return requestJson<DashboardStats>(`/api/v1/dashboard/stats${qs ? `?${qs}` : ""}`);
}

export async function updateProfile(payload: {
  name?: string;
  email?: string;
  currentPassword?: string;
}): Promise<{ user: User }> {
  return requestJson<{ user: User }>("/api/v1/auth/me", {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export async function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ changed: boolean }> {
  return requestJson<{ changed: boolean }>("/api/v1/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export interface SessionItem {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export async function getSessions(): Promise<SessionItem[]> {
  const res = await requestJson<{ items: SessionItem[] }>("/api/v1/auth/sessions");
  return res.items;
}

export async function revokeSession(id: string): Promise<void> {
  await requestJson(`/api/v1/auth/sessions/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function revokeOtherSessions(): Promise<void> {
  await requestJson("/api/v1/auth/sessions", { method: "DELETE" });
}

export async function updateOrgName(name: string): Promise<Organization> {
  return requestJson<Organization>("/api/v1/org", {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
}

export interface OrgMemberItem {
  userId: string;
  name: string;
  email: string;
  role: "owner" | "admin" | "member" | "viewer";
  avatarInitials: string;
}

export async function getOrgMembers(): Promise<OrgMemberItem[]> {
  const res = await requestJson<{ items: OrgMemberItem[] }>("/api/v1/org/members");
  return res.items;
}

export async function updateMemberRole(
  userId: string,
  role: "owner" | "admin" | "member" | "viewer"
): Promise<void> {
  await requestJson(`/api/v1/org/members/${encodeURIComponent(userId)}`, {
    method: "PATCH",
    body: JSON.stringify({ role }),
  });
}

export async function removeOrgMember(userId: string): Promise<void> {
  await requestJson(`/api/v1/org/members/${encodeURIComponent(userId)}`, {
    method: "DELETE",
  });
}

export interface OrgInviteItem {
  id: string;
  email: string;
  role: string;
  inviteLink?: string;
  expiresAt: string;
}

export async function getOrgInvites(): Promise<OrgInviteItem[]> {
  const res = await requestJson<{ items: OrgInviteItem[] }>("/api/v1/org/invites");
  return res.items;
}

export async function createOrgInvite(
  email: string,
  role: "admin" | "member" | "viewer"
): Promise<OrgInviteItem> {
  return requestJson<OrgInviteItem>("/api/v1/org/invites", {
    method: "POST",
    body: JSON.stringify({ email, role }),
  });
}

export async function revokeOrgInvite(id: string): Promise<void> {
  await requestJson(`/api/v1/org/invites/${encodeURIComponent(id)}`, { method: "DELETE" });
}

export async function testLlmConnection(): Promise<{
  ok: boolean;
  provider: string;
  message: string;
}> {
  return requestJson("/api/v1/org/settings/test-llm", { method: "POST" });
}

export interface AuditLogItem {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  userId: string | null;
  metadata: Record<string, unknown>;
  ip: string | null;
  createdAt: string;
}

export async function getAuditLogs(params?: {
  action?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: AuditLogItem[]; total: number; page: number; limit: number }> {
  const q = new URLSearchParams();
  if (params?.action && params.action !== "all") q.set("action", params.action);
  if (params?.page) q.set("page", String(params.page));
  if (params?.limit) q.set("limit", String(params.limit));
  return requestJson(`/api/v1/audit-logs?${q.toString()}`);
}

export async function deleteAllOrgScans(): Promise<{ deletedScans: number }> {
  return requestJson("/api/v1/org/scans", {
    method: "DELETE",
    body: JSON.stringify({ confirm: "DELETE ALL SCANS" }),
  });
}

export async function deleteOrganization(confirmSlug: string): Promise<void> {
  await requestJson("/api/v1/org", {
    method: "DELETE",
    body: JSON.stringify({ confirmSlug }),
  });
}

export interface GithubStatusDto {
  configured: boolean;
  webhookConfigured?: boolean;
  appSlug?: string;
  connected?: boolean;
  repoCount?: number;
  installations: Array<{
    id: string;
    installationId: number;
    accountLogin: string;
    accountType: string;
    status: string;
    lastWebhookAt: string | null;
  }>;
  lastWebhookAt: string | null;
}

export interface GithubHealthDto {
  status: "healthy" | "disconnected" | "unconfigured";
  appConfigured: boolean;
  webhookConfigured: boolean;
  activeInstallations: number;
  enabledRepos: number;
  lastWebhookAt: string | null;
  checkedAt: string;
}

export interface GithubRepoItem {
  id: string;
  installationId: number;
  fullName: string;
  private: boolean;
  defaultBranch: string;
  enabled: boolean;
  paused: boolean;
  config: {
    failOn: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "NONE";
    aiEnabled: boolean;
    maxInlineComments: number;
    autoReviewDrafts: boolean;
    baseBranches: string[];
    includePaths: string[];
    excludePaths: string[];
    ignoredRules: string[];
  };
  lastReviewedAt: string | null;
}

export interface PrReviewItem {
  id: string;
  repoFullName: string;
  prNumber: number;
  prTitle: string;
  prAuthor: string;
  prUrl: string;
  headSha: string;
  baseSha?: string;
  lastReviewedHeadSha?: string | null;
  status: "queued" | "running" | "completed" | "failed" | "skipped";
  checkConclusion: "success" | "failure" | "neutral" | "action_required";
  scanId: string | null;
  postedCommentsCount: number;
  suppressedOverflowCount: number;
  severityCounts: Record<"CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO", number>;
  sourceAgent: string;
  durationMs: number;
  errorMessage?: string | null;
  createdAt: string;
}

export async function getGithubStatus(): Promise<GithubStatusDto> {
  return requestJson<GithubStatusDto>("/api/v1/integrations/github/status");
}

export async function getGithubHealth(): Promise<GithubHealthDto> {
  return requestJson<GithubHealthDto>("/api/v1/integrations/github/health");
}

export async function getGithubInstallUrl(): Promise<{ configured: boolean; installUrl: string }> {
  return requestJson("/api/v1/integrations/github/install-url");
}

export async function linkGithubInstallation(payload: {
  installationId: number;
  state?: string;
  setupAction?: string;
  accountLogin?: string;
}): Promise<{
  installationId: number;
  accountLogin: string;
  accountType?: string;
  status?: string;
  syncedRepos: number;
}> {
  return requestJson("/api/v1/integrations/github/callback", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function syncGithubRepos(): Promise<{
  syncedInstallations: number;
  syncedRepos: number;
}> {
  return requestJson("/api/v1/integrations/github/sync", {
    method: "POST",
  });
}

export async function disconnectGithubInstallation(
  installationId: number
): Promise<{ disconnected: boolean; installationId: number }> {
  return requestJson(`/api/v1/integrations/github/installations/${installationId}`, {
    method: "DELETE",
  });
}

export async function getGithubRepos(): Promise<GithubRepoItem[]> {
  const res = await requestJson<{ items: GithubRepoItem[] }>("/api/v1/integrations/github/repos");
  return res.items;
}

export async function updateRepoConfig(
  id: string,
  patch: {
    enabled?: boolean;
    paused?: boolean;
    config?: Partial<GithubRepoItem["config"]>;
  }
): Promise<GithubRepoItem> {
  return requestJson<GithubRepoItem>(`/api/v1/repos/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
}

export async function getPrReviews(params?: {
  repo?: string;
  status?: string;
  conclusion?: string;
  page?: number;
  limit?: number;
}): Promise<{ items: PrReviewItem[]; total: number; page: number; limit: number }> {
  const q = new URLSearchParams();
  if (params?.repo && params.repo !== "all") q.set("repo", params.repo);
  if (params?.status && params.status !== "all") q.set("status", params.status);
  if (params?.conclusion && params.conclusion !== "all") q.set("conclusion", params.conclusion);
  if (params?.page) q.set("page", String(params.page));
  if (params?.limit) q.set("limit", String(params.limit));
  return requestJson(`/api/v1/reviews?${q.toString()}`);
}

export async function getPrReviewById(id: string): Promise<PrReviewItem> {
  return requestJson<PrReviewItem>(`/api/v1/reviews/${encodeURIComponent(id)}`);
}

export async function getPolicies(): Promise<{
  orgDefaults: { requireAiConsent: boolean; redactSecrets: boolean };
  repositories: Array<{
    id: string;
    fullName: string;
    enabled: boolean;
    paused: boolean;
    config: GithubRepoItem["config"];
  }>;
  suppressions: Array<{
    id: string;
    repoFullName: string;
    fingerprint: string;
    ruleId: string;
    reason: string;
    suppressedBy: string;
    createdAt: string;
  }>;
}> {
  return requestJson("/api/v1/policies");
}

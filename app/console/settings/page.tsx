"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  FileText,
  KeyRound,
  Plus,
  Shield,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Tabs } from "@/components/ui/tabs";
import {
  changePassword,
  createApiKey,
  createOrgInvite,
  deleteAllOrgScans,
  deleteOrganization,
  getApiKeys,
  getAuditLogs,
  getOrgInvites,
  getOrgMembers,
  getOrgSettings,
  getSessions,
  removeOrgMember,
  restoreSession,
  revokeApiKey,
  revokeOrgInvite,
  revokeOtherSessions,
  revokeSession,
  testLlmConnection,
  updateMemberRole,
  updateOrgName,
  updateOrgSettings,
  updateProfile,
  type ApiKeyItem,
  type AuditLogItem,
  type OrgInviteItem,
  type OrgMemberItem,
  type OrgSettingsDto,
  type SessionItem,
} from "@/lib/api/client";
import { useAppStore } from "@/store/useAppStore";

type SettingsTab = "profile" | "org" | "keys" | "policy" | "audit" | "danger";

export default function SettingsPage() {
  const router = useRouter();
  const { user, organizations, activeOrgId, setSession, logout } = useAppStore();
  const activeOrg = organizations.find((o) => o.id === activeOrgId) ?? organizations[0];

  const [tab, setTab] = React.useState<SettingsTab>("profile");
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  // Profile & Sessions
  const [profileName, setProfileName] = React.useState("");
  const [profileEmail, setProfileEmail] = React.useState("");
  const [emailPassword, setEmailPassword] = React.useState("");
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [sessions, setSessions] = React.useState<SessionItem[]>([]);

  // Org & Members
  const [orgName, setOrgName] = React.useState("");
  const [members, setMembers] = React.useState<OrgMemberItem[]>([]);
  const [invites, setInvites] = React.useState<OrgInviteItem[]>([]);
  const [inviteEmail, setInviteEmail] = React.useState("");
  const [inviteRole, setInviteRole] = React.useState<"admin" | "member" | "viewer">("member");
  const [createdInviteLink, setCreatedInviteLink] = React.useState<string | null>(null);

  // API Keys
  const [apiKeys, setApiKeys] = React.useState<ApiKeyItem[]>([]);
  const [newKeyName, setNewKeyName] = React.useState("");
  const [newlyCreatedKey, setNewlyCreatedKey] = React.useState<string | null>(null);
  const [copiedNewKey, setCopiedNewKey] = React.useState(false);

  // Policy & LLM
  const [settings, setSettings] = React.useState<OrgSettingsDto>({
    requireAiConsent: true,
    redactSecrets: true,
    storeSourceCode: false,
    autoSarifOnCritical: false,
    retentionDays: 90,
    llmProvider: "mock",
    llmModel: "",
    llmKeyConfigured: false,
    llmKeyLast4: "",
  });
  const [llmApiKeyInput, setLlmApiKeyInput] = React.useState("");
  const [llmTestResult, setLlmTestResult] = React.useState<string | null>(null);

  // Audit Logs
  const [auditLogs, setAuditLogs] = React.useState<AuditLogItem[]>([]);
  const [auditActionFilter, setAuditActionFilter] = React.useState("all");
  const [auditPage, setAuditPage] = React.useState(1);

  // Danger Zone
  const [confirmDeleteScans, setConfirmDeleteScans] = React.useState("");
  const [confirmDeleteOrg, setConfirmDeleteOrg] = React.useState("");

  React.useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [orgCfg, keys, session, sessList, memberList, inviteList] = await Promise.all([
          getOrgSettings(),
          getApiKeys(),
          restoreSession(),
          getSessions(),
          getOrgMembers(),
          getOrgInvites(),
        ]);
        if (!active) return;
        setSettings(orgCfg);
        setApiKeys(keys);
        setSessions(sessList);
        setMembers(memberList);
        setInvites(inviteList);
        if (session) {
          setSession(session.user, session.organizations);
          setProfileName(session.user.name);
          setProfileEmail(session.user.email);
          const curOrg = session.organizations.find((o) => o.id === activeOrgId) ?? session.organizations[0];
          setOrgName(curOrg?.name ?? "");
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load settings");
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [activeOrgId, setSession]);

  React.useEffect(() => {
    if (tab !== "audit") return;
    void getAuditLogs({ action: auditActionFilter, page: auditPage, limit: 15 })
      .then((res) => setAuditLogs(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load audit logs"));
  }, [tab, auditActionFilter, auditPage]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setError(null);
    setTimeout(() => setNotice(null), 3500);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <Skeleton className="h-24 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge>Workspace Settings</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Account, Organization &amp; Policy</h1>
        </div>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        className="flex-wrap"
        items={[
          { value: "profile", label: "Profile & Sessions", icon: <UserIcon className="h-3.5 w-3.5" /> },
          { value: "org", label: "Org & Members", icon: <Building2 className="h-3.5 w-3.5" /> },
          { value: "keys", label: "API Keys", icon: <KeyRound className="h-3.5 w-3.5" /> },
          { value: "policy", label: "Data Policy & LLM", icon: <Shield className="h-3.5 w-3.5" /> },
          { value: "audit", label: "Audit Logs", icon: <FileText className="h-3.5 w-3.5" /> },
          { value: "danger", label: "Danger Zone", icon: <AlertTriangle className="h-3.5 w-3.5" /> },
        ]}
      />

      {error && (
        <div className="rounded-xl border border-[#F43F3A]/40 bg-[#F43F3A]/10 px-4 py-3 text-xs text-[#FF8A80]">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {notice}
        </div>
      )}

      {tab === "profile" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Operator Profile</CardTitle>
              <CardDescription>Update your display name or email (password required for email change).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-[#A1A1AA]">Full Name</label>
                  <Input value={profileName} onChange={(e) => setProfileName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#A1A1AA]">Email</label>
                  <Input value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} />
                </div>
              </div>
              {profileEmail !== user?.email && (
                <div>
                  <label className="mb-1.5 block text-xs text-[#A1A1AA]">
                    Current Password (required to change email)
                  </label>
                  <Input
                    type="password"
                    value={emailPassword}
                    onChange={(e) => setEmailPassword(e.target.value)}
                  />
                </div>
              )}
              <Button
                size="sm"
                onClick={() =>
                  void updateProfile({
                    name: profileName,
                    email: profileEmail,
                    ...(emailPassword ? { currentPassword: emailPassword } : {}),
                  })
                    .then((res) => {
                      setSession(res.user, organizations);
                      setEmailPassword("");
                      showNotice("Profile updated.");
                    })
                    .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                }
              >
                Save Profile
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Change Password</CardTitle>
              <CardDescription>
                Minimum 8 chars, 1 uppercase, 1 number. Revokes all other active sessions.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  type="password"
                  placeholder="Current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <Input
                  type="password"
                  placeholder="New password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  void changePassword({ currentPassword, newPassword })
                    .then(() => {
                      setCurrentPassword("");
                      setNewPassword("");
                      showNotice("Password changed and other sessions revoked.");
                    })
                    .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                }
              >
                Update Password
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base">Active Sessions</CardTitle>
                <CardDescription>Refresh token sessions for your account.</CardDescription>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void revokeOtherSessions()
                    .then(() => getSessions())
                    .then((list) => {
                      setSessions(list);
                      showNotice("Other sessions revoked.");
                    })
                }
              >
                Revoke Other Sessions
              </Button>
            </CardHeader>
            <CardContent>
              <ul className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
                {sessions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div>
                      <p className="font-medium text-white">
                        {s.userAgent.slice(0, 60)} {s.isCurrent && <Badge variant="accent">Current</Badge>}
                      </p>
                      <p className="font-mono text-[11px] text-[#71717A]">
                        IP: {s.ip} &bull; Created {new Date(s.createdAt).toLocaleString()}
                      </p>
                    </div>
                    {!s.isCurrent && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void revokeSession(s.id).then(() =>
                            setSessions((prev) => prev.filter((x) => x.id !== s.id))
                          )
                        }
                      >
                        Revoke
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "org" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Organization Profile</CardTitle>
              <CardDescription>Slug is immutable and used for tenant isolation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-[#A1A1AA]">Organization Name</label>
                  <Input value={orgName} onChange={(e) => setOrgName(e.target.value)} />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[#A1A1AA]">Slug (read-only)</label>
                  <Input value={activeOrg?.slug ?? ""} readOnly className="font-mono text-xs" />
                </div>
              </div>
              <Button
                size="sm"
                onClick={() =>
                  void updateOrgName(orgName)
                    .then(() => showNotice("Organization name updated."))
                    .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                }
              >
                Save Organization
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Members ({members.length})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
                {members.map((m) => (
                  <li key={m.userId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
                    <div>
                      <p className="font-medium text-white">{m.name}</p>
                      <p className="text-[#71717A]">{m.email}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Select
                        value={m.role}
                        aria-label={`Role for ${m.email}`}
                        onChange={(e) =>
                          void updateMemberRole(
                            m.userId,
                            e.target.value as OrgMemberItem["role"]
                          )
                            .then(() =>
                              setMembers((prev) =>
                                prev.map((x) =>
                                  x.userId === m.userId
                                    ? { ...x, role: e.target.value as OrgMemberItem["role"] }
                                    : x
                                )
                              )
                            )
                            .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                        }
                        className="h-8 w-28 text-xs"
                      >
                        <option value="owner">owner</option>
                        <option value="admin">admin</option>
                        <option value="member">member</option>
                        <option value="viewer">viewer</option>
                      </Select>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${m.email}`}
                        onClick={() =>
                          void removeOrgMember(m.userId)
                            .then(() =>
                              setMembers((prev) => prev.filter((x) => x.userId !== m.userId))
                            )
                            .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5 text-[#F43F3A]" />
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap gap-2 border-t border-white/[0.08] pt-4">
                <Input
                  placeholder="Invite email..."
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="max-w-xs"
                />
                <Select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as "admin" | "member" | "viewer")}
                  className="w-32"
                >
                  <option value="admin">admin</option>
                  <option value="member">member</option>
                  <option value="viewer">viewer</option>
                </Select>
                <Button
                  size="sm"
                  onClick={() =>
                    void createOrgInvite(inviteEmail, inviteRole)
                      .then((inv) => {
                        setInvites((prev) => [inv, ...prev]);
                        setCreatedInviteLink(inv.inviteLink ?? null);
                        setInviteEmail("");
                        showNotice("Invite created.");
                      })
                      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                  }
                >
                  Send Invite
                </Button>
              </div>

              {createdInviteLink && (
                <p className="rounded-lg border border-white/[0.1] bg-[#0A0A0A] p-2.5 font-mono text-xs text-emerald-300">
                  Invite link: {createdInviteLink}
                </p>
              )}

              {invites.length > 0 && (
                <ul className="space-y-1 text-xs text-[#A1A1AA]">
                  {invites.map((inv) => (
                    <li key={inv.id} className="flex items-center justify-between">
                      <span>
                        Pending: {inv.email} ({inv.role})
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() =>
                          void revokeOrgInvite(inv.id).then(() =>
                            setInvites((prev) => prev.filter((x) => x.id !== inv.id))
                          )
                        }
                      >
                        Revoke
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "keys" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">API Keys</CardTitle>
            <CardDescription>
              Authenticate CI/CD or CLI requests with `Authorization: Bearer vx_live_...` or `X-API-Key`.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newKeyName.trim()) return;
                void createApiKey(newKeyName.trim())
                  .then((created) => {
                    setNewlyCreatedKey(created.apiKey);
                    setApiKeys((prev) => [created, ...prev]);
                    setNewKeyName("");
                  })
                  .catch((err) => setError(err instanceof Error ? err.message : "Failed"));
              }}
              className="flex gap-2"
            >
              <Input
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Key label (e.g. GitHub Actions CI)"
              />
              <Button type="submit" size="sm">
                <Plus className="h-3.5 w-3.5" />
                Create Key
              </Button>
            </form>

            {newlyCreatedKey && (
              <div className="space-y-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3">
                <p className="text-xs font-medium text-emerald-300">
                  Copy your new API key now — it will not be shown again:
                </p>
                <div className="flex items-center gap-2">
                  <Input value={newlyCreatedKey} readOnly className="font-mono text-xs" />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      void navigator.clipboard.writeText(newlyCreatedKey);
                      setCopiedNewKey(true);
                      setTimeout(() => setCopiedNewKey(false), 1800);
                    }}
                  >
                    {copiedNewKey ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedNewKey ? "Copied" : "Copy"}
                  </Button>
                </div>
              </div>
            )}

            {apiKeys.length === 0 ? (
              <p className="text-xs text-[#71717A]">No active API keys.</p>
            ) : (
              <ul className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
                {apiKeys.map((k) => (
                  <li key={k.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <div>
                      <p className="font-medium text-white">{k.name}</p>
                      <p className="font-mono text-[11px] text-[#71717A]">
                        {k.prefix} &bull; Scopes: {(k.scopes ?? ["scans:read", "scans:write"]).join(", ")} &bull; Last used:{" "}
                        {k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : "Never"}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        void revokeApiKey(k.id).then(() =>
                          setApiKeys((prev) => prev.filter((x) => x.id !== k.id))
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#F43F3A]" />
                      Revoke
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "policy" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Data-Handling &amp; Retention Policy</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(
                [
                  ["requireAiConsent", "Require explicit LLM consent per scan", "Block AI analysis unless consent is confirmed."],
                  ["redactSecrets", "Redact detected secrets before storage", "Mask high-entropy literals in snippets."],
                  ["storeSourceCode", "Retain full source code after scan", "Default off: only findings & masked snippets stored."],
                  ["autoSarifOnCritical", "Auto-generate SARIF on critical findings", "Prepare SARIF 2.1.0 artifact automatically."],
                ] as const
              ).map(([key, title, desc]) => (
                <label key={key} className="flex items-center justify-between gap-4 text-sm cursor-pointer">
                  <div>
                    <p className="font-medium text-white">{title}</p>
                    <p className="text-xs text-[#71717A]">{desc}</p>
                  </div>
                  <Switch
                    checked={settings[key]}
                    onCheckedChange={(v) => {
                      const prev = settings;
                      setSettings((s) => ({ ...s, [key]: v }));
                      void updateOrgSettings({ [key]: v })
                        .then((u) => setSettings(u))
                        .catch((err) => {
                          setSettings(prev);
                          setError(err instanceof Error ? err.message : "Failed");
                        });
                    }}
                  />
                </label>
              ))}

              <div className="flex items-center gap-3 border-t border-white/[0.08] pt-4">
                <label className="text-xs text-[#A1A1AA]">Retention Days</label>
                <Input
                  type="number"
                  min={1}
                  max={3650}
                  value={settings.retentionDays ?? 90}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, retentionDays: Number(e.target.value) }))
                  }
                  className="w-28"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    void updateOrgSettings({ retentionDays: settings.retentionDays })
                      .then((u) => {
                        setSettings(u);
                        showNotice("Retention policy saved.");
                      })
                      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                  }
                >
                  Save Retention
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">LLM Provider Configuration</CardTitle>
              <CardDescription>
                Org-level API key is encrypted at rest (AES-256-GCM) and never returned.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <Select
                  value={settings.llmProvider}
                  onChange={(e) =>
                    setSettings((s) => ({
                      ...s,
                      llmProvider: e.target.value as OrgSettingsDto["llmProvider"],
                    }))
                  }
                >
                  <option value="mock">Mock (Testing)</option>
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic</option>
                  <option value="gemini">Google Gemini</option>
                  <option value="ollama">Ollama (Local)</option>
                </Select>
                <Input
                  placeholder="Model (optional)"
                  value={settings.llmModel ?? ""}
                  onChange={(e) => setSettings((s) => ({ ...s, llmModel: e.target.value }))}
                />
                <Input
                  type="password"
                  placeholder={
                    settings.llmKeyConfigured
                      ? `Configured (••••${settings.llmKeyLast4})`
                      : "Provider API Key"
                  }
                  value={llmApiKeyInput}
                  onChange={(e) => setLlmApiKeyInput(e.target.value)}
                />
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  onClick={() =>
                    void updateOrgSettings({
                      llmProvider: settings.llmProvider,
                      llmModel: settings.llmModel,
                      ...(llmApiKeyInput ? { llmApiKey: llmApiKeyInput } : {}),
                    })
                      .then((u) => {
                        setSettings(u);
                        setLlmApiKeyInput("");
                        showNotice("LLM provider settings saved.");
                      })
                      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                  }
                >
                  Save Provider
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    void testLlmConnection()
                      .then((res) => setLlmTestResult(`${res.ok ? "OK" : "FAILED"}: ${res.message}`))
                      .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                  }
                >
                  Test Connection
                </Button>
              </div>
              {llmTestResult && (
                <p className="font-mono text-xs text-[#A1A1AA]">{llmTestResult}</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === "audit" && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Audit Log</CardTitle>
              <CardDescription>Immutable security event trail for this organization.</CardDescription>
            </div>
            <Select
              value={auditActionFilter}
              onChange={(e) => {
                setAuditActionFilter(e.target.value);
                setAuditPage(1);
              }}
              className="w-48"
            >
              <option value="all">All Actions</option>
              <option value="auth.login">auth.login</option>
              <option value="scan.create">scan.create</option>
              <option value="scan.delete">scan.delete</option>
              <option value="finding.status_change">finding.status_change</option>
              <option value="api_key.create">api_key.create</option>
              <option value="org_settings.update">org_settings.update</option>
            </Select>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.08] bg-[#0E0E0E] font-mono text-[11px] uppercase text-[#71717A]">
                  <tr>
                    <th className="px-3 py-2.5">Action</th>
                    <th className="px-3 py-2.5">Resource</th>
                    <th className="px-3 py-2.5">IP</th>
                    <th className="px-3 py-2.5">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] bg-[#0A0A0A]">
                  {auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="px-3 py-2.5 font-mono text-white">{log.action}</td>
                      <td className="px-3 py-2.5 font-mono text-[#A1A1AA]">
                        {log.resourceType} {log.resourceId ?? ""}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#71717A]">{log.ip ?? "—"}</td>
                      <td className="px-3 py-2.5 font-mono text-[#71717A]">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="secondary" disabled={auditPage <= 1} onClick={() => setAuditPage((p) => p - 1)}>
                Prev
              </Button>
              <Button size="sm" variant="secondary" disabled={auditLogs.length < 15} onClick={() => setAuditPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "danger" && (
        <div className="space-y-4">
          <Card className="border-[#F43F3A]/35">
            <CardHeader>
              <CardTitle className="text-base text-[#FF8A80]">Delete All Scans</CardTitle>
              <CardDescription>Type DELETE ALL SCANS to soft-delete all scans in this org.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Input
                value={confirmDeleteScans}
                onChange={(e) => setConfirmDeleteScans(e.target.value)}
                placeholder="DELETE ALL SCANS"
                className="max-w-xs font-mono text-xs"
              />
              <Button
                variant="destructive"
                size="sm"
                disabled={confirmDeleteScans !== "DELETE ALL SCANS"}
                onClick={() =>
                  void deleteAllOrgScans()
                    .then((res) => {
                      setConfirmDeleteScans("");
                      showNotice(`Deleted ${res.deletedScans} scans.`);
                    })
                    .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                }
              >
                Delete All Scans
              </Button>
            </CardContent>
          </Card>

          <Card className="border-[#F43F3A]/50">
            <CardHeader>
              <CardTitle className="text-base text-[#F43F3A]">Delete Organization</CardTitle>
              <CardDescription>
                Permanently deletes organization &ldquo;{activeOrg?.slug}&rdquo; and all data. Type the slug to confirm.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Input
                value={confirmDeleteOrg}
                onChange={(e) => setConfirmDeleteOrg(e.target.value)}
                placeholder={activeOrg?.slug ?? "org-slug"}
                className="max-w-xs font-mono text-xs"
              />
              <Button
                variant="destructive"
                size="sm"
                disabled={!activeOrg?.slug || confirmDeleteOrg !== activeOrg.slug}
                onClick={() =>
                  void deleteOrganization(confirmDeleteOrg)
                    .then(() => {
                      logout();
                      router.push("/login");
                    })
                    .catch((err) => setError(err instanceof Error ? err.message : "Failed"))
                }
              >
                Delete Organization
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

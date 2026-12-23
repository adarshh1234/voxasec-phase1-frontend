"use client";

import * as React from "react";
import { ExternalLink, GitBranch, Plug, RefreshCw, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import {
  disconnectGithubInstallation,
  getGithubHealth,
  getGithubInstallUrl,
  getGithubRepos,
  getGithubStatus,
  linkGithubInstallation,
  syncGithubRepos,
  updateRepoConfig,
  type GithubHealthDto,
  type GithubRepoItem,
  type GithubStatusDto,
} from "@/lib/api/client";

export default function IntegrationsPage() {
  const [status, setStatus] = React.useState<GithubStatusDto | null>(null);
  const [health, setHealth] = React.useState<GithubHealthDto | null>(null);
  const [repos, setRepos] = React.useState<GithubRepoItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [syncing, setSyncing] = React.useState(false);
  const [linkingCallback, setLinkingCallback] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [installationIdInput, setInstallationIdInput] = React.useState("");
  const [accountLoginInput, setAccountLoginInput] = React.useState("");

  const loadAll = React.useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [st, hl, repoList] = await Promise.all([
        getGithubStatus(),
        getGithubHealth(),
        getGithubRepos(),
      ]);
      setStatus(st);
      setHealth(hl);
      setRepos(repoList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load GitHub integration");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawInstallationId = params.get("installation_id");
    const setupAction = params.get("setup_action") ?? undefined;
    const state = params.get("state") ?? undefined;

    if (rawInstallationId) {
      const installationId = Number(rawInstallationId);
      window.history.replaceState({}, "", window.location.pathname);

      if (Number.isInteger(installationId) && installationId > 0) {
        setLinkingCallback(true);
        setError(null);
        void linkGithubInstallation({ installationId, state, setupAction })
          .then((res) => {
            setNotice(
              `Connected ${res.accountLogin} (Installation #${res.installationId}) and synced ${res.syncedRepos} repositories.`
            );
          })
          .catch((err) => {
            setError(err instanceof Error ? err.message : "Failed to complete GitHub App installation");
          })
          .finally(() => {
            setLinkingCallback(false);
            void loadAll();
          });
        return;
      }
    }

    void loadAll();
  }, [loadAll]);

  const handleConnectGithub = async () => {
    setError(null);
    try {
      const { installUrl } = await getGithubInstallUrl();
      window.location.assign(installUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to generate install URL");
    }
  };

  const handleSyncRepos = async () => {
    setSyncing(true);
    setError(null);
    setNotice(null);
    try {
      const res = await syncGithubRepos();
      setNotice(
        `Synced ${res.syncedRepos} repositories across ${res.syncedInstallations} active installation(s).`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync repositories");
    } finally {
      setSyncing(false);
    }
  };

  const handleDisconnect = async (installationId: number) => {
    setError(null);
    setNotice(null);
    try {
      await disconnectGithubInstallation(installationId);
      setNotice(`Disconnected GitHub installation #${installationId}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to disconnect installation");
    }
  };

  const handleLinkInstallation = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const id = Number(installationIdInput);
    if (!Number.isInteger(id) || id <= 0) {
      setError("Enter a valid numeric GitHub Installation ID.");
      return;
    }
    try {
      const res = await linkGithubInstallation({
        installationId: id,
        accountLogin: accountLoginInput.trim() || undefined,
      });
      setInstallationIdInput("");
      setAccountLoginInput("");
      setNotice(
        `Linked ${res.accountLogin} (Installation #${res.installationId}) and synced ${res.syncedRepos} repositories.`
      );
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to link installation");
    }
  };

  if (loading || linkingCallback) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <Skeleton className="h-32 rounded-2xl" />
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Badge variant="accent">GitHub App</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Automated PR Review Integrations</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void loadAll()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
          {status?.connected && (
            <Button
              variant="secondary"
              size="sm"
              disabled={syncing}
              onClick={() => void handleSyncRepos()}
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
              {syncing ? "Syncing..." : "Sync Repos"}
            </Button>
          )}
          <Button size="sm" onClick={() => void handleConnectGithub()}>
            <ExternalLink className="h-3.5 w-3.5" />
            Connect GitHub App
          </Button>
        </div>
      </div>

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

      {/* Connection Health */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Plug className="h-4 w-4 text-[#F43F3A]" />
            Connection Health &amp; Installations
          </CardTitle>
          <CardDescription>
            App credentials:{" "}
            {status?.configured ? (
              <span className="text-emerald-400 font-medium">Configured</span>
            ) : (
              <span className="text-amber-300 font-medium">
                Not configured (set GITHUB_APP_ID &amp; GITHUB_APP_PRIVATE_KEY in backend/.env)
              </span>
            )}
            {" "}&bull; Webhook secret:{" "}
            {status?.webhookConfigured ? (
              <span className="text-emerald-400 font-medium">Configured</span>
            ) : (
              <span className="text-amber-300 font-medium">Not configured</span>
            )}
            {" "}&bull; Health:{" "}
            <span
              className={
                health?.status === "healthy"
                  ? "text-emerald-400 font-medium"
                  : health?.status === "disconnected"
                    ? "text-amber-300 font-medium"
                    : "text-[#A1A1AA] font-medium"
              }
            >
              {health?.status ?? "unknown"}
            </span>
            {" "}&bull; Last webhook:{" "}
            {status?.lastWebhookAt ? new Date(status.lastWebhookAt).toLocaleString() : "Never"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status && status.installations.length > 0 ? (
            <ul className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
              {status.installations.map((inst) => (
                <li key={inst.id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div>
                    <p className="font-medium text-white">
                      {inst.accountLogin} ({inst.accountType})
                    </p>
                    <p className="font-mono text-[11px] text-[#71717A]">
                      Installation #{inst.installationId}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={inst.status === "active" ? "deterministic" : "accent"}>
                      {inst.status}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Disconnect ${inst.accountLogin}`}
                      onClick={() => void handleDisconnect(inst.installationId)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-[#A1A1AA]" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#71717A]">No GitHub App installations linked yet.</p>
          )}

          <form onSubmit={(e) => void handleLinkInstallation(e)} className="flex flex-wrap gap-2 border-t border-white/[0.08] pt-4">
            <Input
              placeholder="Installation ID (from GitHub callback)"
              value={installationIdInput}
              onChange={(e) => setInstallationIdInput(e.target.value)}
              className="max-w-xs font-mono text-xs"
            />
            <Input
              placeholder="Account / Org login"
              value={accountLoginInput}
              onChange={(e) => setAccountLoginInput(e.target.value)}
              className="max-w-xs text-xs"
            />
            <Button type="submit" size="sm" variant="secondary">
              Link Installation
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Repositories */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <GitBranch className="h-4 w-4 text-[#F43F3A]" />
            Connected Repositories ({repos.length})
          </CardTitle>
          <CardDescription>
            Enable automated PR reviews and configure per-repo failure thresholds. `.voxasec.yaml` overrides console defaults.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {repos.length === 0 ? (
            <p className="text-xs text-[#71717A]">
              No repositories synced yet. Install the GitHub App and link an installation above.
            </p>
          ) : (
            <div className="divide-y divide-white/[0.08] rounded-xl border border-white/[0.08] bg-[#0A0A0A]">
              {repos.map((repo) => (
                <div
                  key={repo.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-white">
                        {repo.fullName}
                      </span>
                      <Badge variant="outline">{repo.private ? "Private" : "Public"}</Badge>
                      {repo.paused && <Badge variant="accent">Paused</Badge>}
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-[#71717A]">
                      Default branch: {repo.defaultBranch} &bull; Last reviewed:{" "}
                      {repo.lastReviewedAt ? new Date(repo.lastReviewedAt).toLocaleString() : "Never"}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Select
                      aria-label={`Fail threshold for ${repo.fullName}`}
                      value={repo.config.failOn}
                      onChange={(e) =>
                        void updateRepoConfig(repo.id, {
                          config: {
                            failOn: e.target.value as GithubRepoItem["config"]["failOn"],
                          },
                        }).then((updated) =>
                          setRepos((prev) =>
                            prev.map((r) => (r.id === repo.id ? { ...r, config: updated.config } : r))
                          )
                        )
                      }
                      className="h-8 w-36 text-xs"
                    >
                      <option value="CRITICAL">Fail: CRITICAL</option>
                      <option value="HIGH">Fail: HIGH+</option>
                      <option value="MEDIUM">Fail: MEDIUM+</option>
                      <option value="LOW">Fail: LOW+</option>
                      <option value="NONE">Fail: Never</option>
                    </Select>

                    <label className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
                      AI
                      <Switch
                        checked={repo.config.aiEnabled}
                        onCheckedChange={(v) =>
                          void updateRepoConfig(repo.id, { config: { aiEnabled: v } }).then(
                            (updated) =>
                              setRepos((prev) =>
                                prev.map((r) =>
                                  r.id === repo.id ? { ...r, config: updated.config } : r
                                )
                              )
                          )
                        }
                      />
                    </label>

                    <label className="flex items-center gap-1.5 text-xs text-white">
                      Enabled
                      <Switch
                        checked={repo.enabled}
                        onCheckedChange={(v) =>
                          void updateRepoConfig(repo.id, { enabled: v }).then((updated) =>
                            setRepos((prev) =>
                              prev.map((r) =>
                                r.id === repo.id ? { ...r, enabled: updated.enabled } : r
                              )
                            )
                          )
                        }
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

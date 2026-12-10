"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  ChevronDown,
  FileSearch,
  GitPullRequest,
  History,
  LogOut,
  Menu,
  Plug,
  Search,
  Settings,
  ShieldAlert,
  X,
} from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  IS_DEV_AUTH_BYPASS,
  IS_DEV_AUTO_LOGIN,
  IS_MOCK_API,
  devLogin,
  getHealthStatus,
  getScans,
  logoutApi,
  restoreSession,
} from "@/lib/api/client";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils/cn";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  comingSoon?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/console/dashboard", icon: Activity },
  { label: "Analyzer", href: "/console/analyzer", icon: FileSearch },
  { label: "PR Reviews", href: "/console/reviews", icon: GitPullRequest },
  { label: "Scans", href: "/console/scans", icon: History },
  { label: "Policies", href: "/console/policies", icon: ShieldAlert },
  { label: "Integrations", href: "/console/integrations", icon: Plug },
  { label: "Settings", href: "/console/settings", icon: Settings },
];

export function ConsoleShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    sidebarOpen,
    setSidebarOpen,
    user,
    organizations,
    activeOrgId,
    setActiveOrgId,
    setSession,
    logout,
  } = useAppStore();

  const [searchQuery, setSearchQuery] = React.useState("");
  const [orgMenuOpen, setOrgMenuOpen] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(false);
  const [notifOpen, setNotifOpen] = React.useState(false);
  const [recentEvents, setRecentEvents] = React.useState<
    Array<{ id: string; title: string; status: string; score: number }>
  >([]);
  const [authChecking, setAuthChecking] = React.useState(!IS_MOCK_API && !user);
  const [healthState, setHealthState] = React.useState<"ok" | "down" | "mock">(
    IS_MOCK_API ? "mock" : "ok"
  );

  React.useEffect(() => {
    let active = true;
    if (!IS_MOCK_API && !user) {
      void restoreSession().then(async (session) => {
        if (!active) return;
        if (session) {
          setSession(session.user, session.organizations);
          setAuthChecking(false);
          return;
        }
        if (IS_DEV_AUTH_BYPASS && IS_DEV_AUTO_LOGIN) {
          try {
            const devSession = await devLogin();
            if (!active) return;
            setSession(devSession.user, devSession.organizations);
            setAuthChecking(false);
            return;
          } catch {
            // fall through to login redirect
          }
        }
        router.replace("/login");
      });
    } else {
      setAuthChecking(false);
    }

    if (!IS_MOCK_API) {
      void getHealthStatus().then((h) => {
        if (active) setHealthState(h.status === "ok" ? "ok" : "down");
      });
      if (user) {
        void getScans({ pageSize: 5 })
          .then((res) => {
            if (active) {
              setRecentEvents(
                res.items.map((s) => ({
                  id: s.id,
                  title: s.title,
                  status: s.status,
                  score: s.score,
                }))
              );
            }
          })
          .catch(() => undefined);
      }
    }

    return () => {
      active = false;
    };
  }, [user, setSession, router]);

  if (authChecking || (!IS_MOCK_API && !user)) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0A0A0A] font-mono text-xs text-[#A1A1AA]">
        Verifying session...
      </div>
    );
  }

  const activeOrg = organizations.find((o) => o.id === activeOrgId) ?? organizations[0];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    router.push(`/console/scans?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="flex min-h-screen bg-[#0A0A0A] text-white">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Sidebar */}
      <aside
        aria-label="Console Navigation"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-white/[0.08] bg-[#0E0E0E] transition-transform duration-200 lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/[0.08] px-5">
          <Logo href="/console/dashboard" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-4 py-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F43F3A]/40 bg-[#F43F3A]/10 px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[#FF8A80]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#F43F3A]" />
            Behaviour Firewall
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/console/dashboard" && pathname.startsWith(`${item.href}/`));

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                  active
                    ? "border border-[#F43F3A]/35 bg-[#F43F3A]/12 text-white"
                    : "border border-transparent text-[#A1A1AA] hover:bg-white/[0.04] hover:text-white"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn("h-4 w-4", active ? "text-[#F43F3A]" : "text-[#71717A]")}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {item.comingSoon && (
                  <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
                    Soon
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.08] p-4">
          <div className="rounded-xl border border-white/[0.08] bg-[#141414] p-3">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#A1A1AA]">
              Engine Mode
            </p>
            <p className="mt-1 text-xs font-medium text-white">Deterministic + AI Advisory</p>
            <p className="mt-1 flex items-center gap-1.5 text-[11px] text-[#71717A]">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  healthState === "ok"
                    ? "bg-emerald-400"
                    : healthState === "mock"
                      ? "bg-amber-400"
                      : "bg-[#F43F3A]"
                )}
              />
              {IS_MOCK_API
                ? "Mock API"
                : healthState === "ok"
                  ? "Real API (Online)"
                  : "Real API (Offline)"}
            </p>
          </div>
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.08] bg-[#0A0A0A]/90 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-[#A1A1AA] hover:bg-white/[0.06] hover:text-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Org Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setOrgMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#141414] px-3 py-1.5 text-xs font-medium text-white hover:border-white/[0.16] cursor-pointer"
                aria-expanded={orgMenuOpen}
              >
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span className="max-w-[140px] truncate">{activeOrg?.name ?? "Organization"}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#A1A1AA]" />
              </button>

              {orgMenuOpen && (
                <div className="absolute left-0 mt-2 w-60 rounded-xl border border-white/[0.1] bg-[#141414] p-1.5 shadow-xl">
                  {organizations.map((org) => (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => {
                        setActiveOrgId(org.id);
                        setOrgMenuOpen(false);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                        org.id === activeOrgId
                          ? "bg-[#F43F3A]/15 text-white"
                          : "text-[#A1A1AA] hover:bg-white/[0.05] hover:text-white"
                      )}
                    >
                      <span className="truncate font-medium">{org.name}</span>
                      <span className="font-mono text-[10px] text-[#71717A]">{org.plan}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]"
                aria-hidden="true"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search scans, rules, or AI agents..."
                aria-label="Search scans"
                className="pl-9 bg-[#141414]"
              />
            </div>
          </form>

          <div className="flex items-center gap-2">
            {IS_DEV_AUTH_BYPASS && (
              <Badge variant="accent" className="hidden sm:inline-flex">
                DEV AUTH
              </Badge>
            )}
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                aria-label="Recent scan notifications"
                onClick={() => setNotifOpen((p) => !p)}
                className="relative rounded-xl border border-white/[0.08] bg-[#141414] p-2 text-[#A1A1AA] hover:border-white/[0.16] hover:text-white cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {recentEvents.length > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#F43F3A]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-white/[0.1] bg-[#141414] p-2 shadow-xl">
                  <p className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[#71717A]">
                    Recent Scan Events
                  </p>
                  {recentEvents.length === 0 ? (
                    <p className="px-2 py-3 text-xs text-[#71717A]">No recent scan events.</p>
                  ) : (
                    <ul className="space-y-1">
                      {recentEvents.map((ev) => (
                        <li key={ev.id}>
                          <Link
                            href={`/console/scans/${ev.id}`}
                            onClick={() => setNotifOpen(false)}
                            className="flex items-center justify-between rounded-lg px-2 py-1.5 text-xs hover:bg-white/[0.05]"
                          >
                            <span className="truncate text-white">{ev.title}</span>
                            <span className="ml-2 shrink-0 font-mono text-[10px] text-[#A1A1AA]">
                              {ev.status} ({ev.score})
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {/* User Menu */}
            <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen((prev) => !prev)}
              className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#141414] px-2.5 py-1.5 text-xs hover:border-white/[0.16] cursor-pointer"
              aria-expanded={userMenuOpen}
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#F43F3A]/20 font-mono text-[11px] font-semibold text-[#FF8A80]">
                {user?.avatarInitials ?? "VS"}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block font-medium text-white">{user?.name ?? "Guest"}</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#A1A1AA]" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-white/[0.1] bg-[#141414] p-1.5 shadow-xl">
                <div className="border-b border-white/[0.08] px-3 py-2">
                  <p className="text-xs font-medium text-white">{user?.name ?? "Guest"}</p>
                  <p className="truncate text-[11px] text-[#71717A]">
                    {user?.email ?? "session@voxasec.dev"}
                  </p>
                </div>
                <Link
                  href="/console/settings"
                  onClick={() => setUserMenuOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-[#A1A1AA] hover:bg-white/[0.05] hover:text-white"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    void logoutApi().then(() => {
                      logout();
                      setUserMenuOpen(false);
                      router.push("/login");
                    });
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs text-[#F43F3A] hover:bg-[#F43F3A]/10 cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            )}
          </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}

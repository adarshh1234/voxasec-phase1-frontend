"use client";

import { create } from "zustand";
import type { Organization, User } from "@/types";

const IS_MOCK_MODE =
  (process.env.NEXT_PUBLIC_USE_MOCKS ?? process.env.NEXT_PUBLIC_USE_MOCK_API) !== "false";

const DEFAULT_ORGS: Organization[] = [
  { id: "org_vox_01", name: "VoxaSec Core Engineering", slug: "voxasec-core", plan: "Pro Firewall" },
  { id: "org_vox_02", name: "Autonomous Agents Sandbox", slug: "agents-sandbox", plan: "Sandbox" },
];

const DEFAULT_USER: User = {
  id: "usr_01",
  name: "Alex Mercer",
  email: "alex.mercer@voxasec.dev",
  role: "owner",
  avatarInitials: "AM",
};

interface AppState {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  user: User | null;
  organizations: Organization[];
  activeOrgId: string;
  setActiveOrgId: (id: string) => void;
  setSession: (user: User, orgs: Organization[]) => void;
  logout: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  user: IS_MOCK_MODE ? DEFAULT_USER : null,
  organizations: IS_MOCK_MODE ? DEFAULT_ORGS : [],
  activeOrgId: IS_MOCK_MODE ? (DEFAULT_ORGS[0]?.id ?? "org_vox_01") : "",
  setActiveOrgId: (id) => set({ activeOrgId: id }),
  setSession: (user, organizations) =>
    set({
      user,
      organizations,
      activeOrgId: organizations[0]?.id ?? "",
    }),
  logout: () => set({ user: null, organizations: [], activeOrgId: "" }),
}));

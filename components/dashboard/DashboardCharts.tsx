"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SEVERITY_META } from "@/lib/utils/constants";
import type { DashboardStats } from "@/types";

const TOOLTIP_STYLE = {
  backgroundColor: "#141414",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: "12px",
  color: "#FFFFFF",
  fontSize: "12px",
};

export function DashboardCharts({ stats }: { stats: DashboardStats }) {
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      {/* Findings by Severity */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Open Findings by Severity</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.findingsBySeverity}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="severity" stroke="#71717A" fontSize={11} />
              <YAxis stroke="#71717A" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                {stats.findingsBySeverity.map((entry) => (
                  <Cell key={entry.severity} fill={SEVERITY_META[entry.severity].color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Trend Over Time */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Scan &amp; Finding Trend</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={stats.trendOverTime}>
              <defs>
                <linearGradient id="voxRedGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#F43F3A" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#F43F3A" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
              <YAxis stroke="#71717A" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Area
                type="monotone"
                dataKey="findings"
                stroke="#F43F3A"
                fill="url(#voxRedGrad)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="scans"
                stroke="#60A5FA"
                fill="transparent"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Findings by Category */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Findings by Category</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.findingsByCategory} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" stroke="#71717A" fontSize={11} allowDecimals={false} />
              <YAxis type="category" dataKey="label" stroke="#A1A1AA" fontSize={11} width={140} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="count" fill="#FB923C" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Findings by AI Agent */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Findings by Declared AI Agent</CardTitle>
        </CardHeader>
        <CardContent className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stats.findingsByAgent}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="label" stroke="#71717A" fontSize={11} />
              <YAxis stroke="#71717A" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="findings" fill="#F43F3A" radius={[6, 6, 0, 0]} />
              <Bar dataKey="scans" fill="#60A5FA" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

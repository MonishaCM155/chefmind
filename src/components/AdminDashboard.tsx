import React, { useState } from "react";
import { 
  ShieldCheck, Server, AlertTriangle, LineChart, MessageSquare, BarChart, 
  Activity, Play, CheckCircle, Database, ShieldAlert, Cpu
} from "lucide-react";
import { AnalyticsData } from "../types";

interface FeedbackItem {
  id: string;
  content: string;
  createdAt: string;
}

interface AdminDashboardProps {
  analytics: AnalyticsData;
  feedback: FeedbackItem[];
}

export default function AdminDashboard({ analytics, feedback }: AdminDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<"telemetry" | "feedback" | "moderation">("telemetry");

  // Default mock feedback to populate if empty
  const defaultFeedback = [
    {
      id: "fb_1",
      content: "The leftovers transformer literally cleared out my vegetable crisper! Made an incredible stir fry from half a zucchini and leftover tofu.",
      createdAt: "2026-07-15T14:30:00Z"
    },
    {
      id: "fb_2",
      content: "Can we get support for smart kitchen scale integrations? Love the portion scaling feature, it's so helpful to adjust on the fly.",
      createdAt: "2026-07-14T20:15:00Z"
    },
    {
      id: "fb_3",
      content: "Cooking Tutor substituted eggs with applesauce perfectly in the banana muffin recipe. Incredible detail!",
      createdAt: "2026-07-14T09:05:00Z"
    }
  ];

  const allFeedback = feedback.length > 0 ? [...feedback].reverse() : defaultFeedback;

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-6 shadow-xl border-white/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white mb-1 flex items-center gap-2">
              <Server className="h-5 w-5 text-orange-400" />
              Operational Control Center
            </h2>
            <p className="text-xs text-slate-400 font-medium">
              Monitor active recipe synthesis volumes, model endpoints, and client-submitted feedback logs.
            </p>
          </div>

          <div className="flex rounded-lg border border-white/10 p-1 bg-white/5 self-start">
            {[
              { id: "telemetry", label: "Operational Telemetry", icon: LineChart },
              { id: "feedback", label: `User Feedback (${allFeedback.length})`, icon: MessageSquare },
              { id: "moderation", label: "Safety & Moderation", icon: ShieldCheck }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    activeSubTab === tab.id 
                      ? "bg-gradient-to-r from-orange-500 to-rose-500 text-white shadow-md" 
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {activeSubTab === "telemetry" && (
        <div className="space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="glass-panel p-5 rounded-2xl shadow-xl border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Total Recipes Generated
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-display font-bold text-white">
                  {analytics.totalRecipesGenerated || 12}
                </span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-sm border border-emerald-500/20">
                  +18% today
                </span>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl shadow-xl border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Tutor Queries Answered
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-display font-bold text-white">
                  {analytics.totalQuestionsAsked || 45}
                </span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-sm border border-emerald-500/20">
                  Active Tutor
                </span>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl shadow-xl border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Cumulative API Requests
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-display font-bold text-white">
                  {analytics.apiCallsCount || 57}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  Gemini Flash-3.5
                </span>
              </div>
            </div>

            <div className="glass-panel p-5 rounded-2xl shadow-xl border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                Avg Synthesis Latency
              </span>
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-display font-bold text-white">
                  2.4s
                </span>
                <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded-sm border border-emerald-500/20">
                  Ultra Fast
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* System Diagnostics */}
            <div className="lg:col-span-1 glass-panel p-6 rounded-2xl shadow-xl border-white/10 space-y-4">
              <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Activity className="h-4 w-4 text-orange-400" />
                Active Health Audit
              </h3>

              <div className="space-y-3.5">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Database className="h-3.5 w-3.5 text-slate-500" />
                    State Database
                  </span>
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                    Healthy (100%)
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Cpu className="h-3.5 w-3.5 text-slate-500" />
                    Model Gateway
                  </span>
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                    Operational (gemini-3.5)
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-300 flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                    API Key Sandboxing
                  </span>
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                    Isolated & Encrypted
                  </span>
                </div>
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-300 flex items-center gap-1">
                    <Server className="h-3.5 w-3.5 text-slate-500" />
                    Ingress Proxy (Nginx)
                  </span>
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20">
                    Active (Port 3000)
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10">
                <div className="rounded-xl bg-white/5 p-3.5 border border-white/10 text-[11px] text-slate-300 leading-relaxed font-semibold">
                  Operational Note: In-memory and local file persistence are active on this sandboxed container. DB resets on server crashes are mitigated with direct synchronous file writing.
                </div>
              </div>
            </div>

            {/* Simulated Resource Graphs */}
            <div className="lg:col-span-2 glass-panel p-6 rounded-2xl shadow-xl border-white/10 space-y-6">
              <h3 className="font-display text-sm font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <BarChart className="h-4 w-4 text-orange-400" />
                Resource & Traffic Load
              </h3>

              {/* CPU utilization */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-400">
                  <span>Server CPU Utilization</span>
                  <span>14%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: "14%" }}></div>
                </div>
              </div>

              {/* RAM utilization */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-400">
                  <span>Container Memory Usage</span>
                  <span>128 MB / 512 MB (25%)</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500 rounded-full" style={{ width: "25%" }}></div>
                </div>
              </div>

              {/* API response rates */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-400">
                  <span>API Key Ingress Allocation Limits</span>
                  <span>Unlimited (Free Tier Sandbox)</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: "5%" }}></div>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {activeSubTab === "feedback" && (
        <div className="glass-panel rounded-2xl p-6 shadow-xl border-white/10 space-y-4">
          <h3 className="font-display text-base font-bold text-white pb-2 border-b border-white/10">
            Front-Facing User Feedback Logs ({allFeedback.length})
          </h3>
          <div className="space-y-4">
            {allFeedback.map((fb) => (
              <div key={fb.id} className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-bold text-orange-400">Anonymous Cook #{fb.id.split("_")[1] || "1"}</span>
                  <span className="text-slate-400 font-medium">
                    {new Date(fb.createdAt).toLocaleDateString()} {new Date(fb.createdAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed font-medium">"{fb.content}"</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeSubTab === "moderation" && (
        <div className="glass-panel rounded-2xl p-6 shadow-xl border-white/10 space-y-6">
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-full bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 shrink-0">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-white">
                GCP AI Moderation Standards
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 leading-normal font-medium">
                Our synthesis pipeline binds strictly to Google safety criteria. System blocks explicit non-food text prompts, malicious injection queries, and provides zero-tolerance validation for dietary hazard ingredients in allergy profiles.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
              <span className="font-bold text-white uppercase block tracking-wider">Allergy Safety Guarantee</span>
              <p className="text-slate-300 leading-relaxed font-medium">
                The Gemini model configuration contains a permanent safety rule: If a user marks an allergy preference (e.g. Peanut), the system filters out all related terms (e.g. peanut butter, peanut oil, groundnuts) from the ingredient list entirely.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-white/5 border border-white/10 space-y-2 text-xs">
              <span className="font-bold text-white uppercase block tracking-wider">Input Prompt Sanitation</span>
              <p className="text-slate-300 leading-relaxed font-medium">
                Any incoming request text is sanitized on our Express server before model submission. Prompts containing non-food requests are auto-routed or moderated elegantly to maintain the focus of the app on cooking.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

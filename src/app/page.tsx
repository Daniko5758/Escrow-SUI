"use client";

import { useState } from "react";
import WalletConnection from "../components/WalletConnection";
import JobExplorer from "../components/JobExplorer";
import JobDashboard from "../components/JobDashboard";
import CreateJob from "../components/CreateJob";
import MarketplaceJobs from "../components/MarketplaceJobs";

type TabType = "marketplace" | "explorer" | "dashboard" | "create";

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("marketplace");

  const tabs = [
    { id: "marketplace", label: "Marketplace", component: MarketplaceJobs },
    { id: "explorer", label: "My Jobs", component: JobExplorer },
    { id: "dashboard", label: "Dashboard", component: JobDashboard },
    { id: "create", label: "Post Job", component: CreateJob },
  ] as const;

  const ActiveComponent =
    tabs.find((tab) => tab.id === activeTab)?.component || MarketplaceJobs;

  return (
    <div className="space-y-6">
     <header
  className="
    w-screen relative left-1/2 -translate-x-1/2
    -mt-8
    border-b border-white/10
    bg-white/5 backdrop-blur-xl
  "
>
  {/* soft glow */}
  <div className="absolute inset-0 pointer-events-none opacity-80 [mask-image:radial-gradient(ellipse_at_center,black_45%,transparent_85%)] bg-[radial-gradient(700px_260px_at_12%_30%,rgba(56,189,248,0.16),transparent_65%),radial-gradient(620px_260px_at_86%_10%,rgba(168,85,247,0.14),transparent_65%)]" />

  <div className="container-app pt-8 pb-5 relative">
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div className="flex items-center gap-3">
        {/* Logo Sui */}
        <div className="h-11 w-11 rounded-2xl border border-white/10 bg-white/5 backdrop-blur flex items-center justify-center shadow-[0_0_30px_rgba(56,189,248,0.35)]">
          <img
            src="/sui-sui-logo.svg"
            alt="SUI Logo"
            className="h-6 w-6 object-contain drop-shadow-[0_0_10px_rgba(56,189,248,0.45)]"
          />
        </div>

        <div>
          <div className="text-xl font-semibold tracking-tight neon-title">
            SUI Freelance Marketplace
          </div>
        </div>
      </div>

<div className="hidden sm:flex">
  <div className="btn-wallet-neon">
    <WalletConnection />
  </div>
</div>

    </div>
  </div>
</header>


      {/* Tabs (BALIK KE NORMAL BIAR NGGAK DOUBLE BAR) */}
      <div className="panel p-2 inline-flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;

          const base =
            "px-4 py-2 rounded-2xl text-sm font-semibold transition-all select-none";

          const inactive =
            "bg-white/5 text-white/70 hover:text-white hover:bg-white/7 border border-white/10";

          const activeCls =
            "bg-[rgba(56,189,248,0.12)] text-sky-300 border border-sky-400/35 " +
            "shadow-[0_0_0_1px_rgba(56,189,248,0.15),0_0_22px_rgba(56,189,248,0.18)]";

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`${base} ${active ? activeCls : inactive}`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Content */}
      <section className="panel p-6 min-h-[650px]">
        <ActiveComponent />
      </section>
    </div>
  );
}

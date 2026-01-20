// components/MarketplaceJobs.tsx
"use client";

import { useCurrentAccount } from "@mysten/dapp-kit";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useProgressiveEscrow, useJobRefresh } from "../hooks/useProgressiveEscrow";
import MilestoneSubmitForm from "./MilestoneSubmitForm";
import { JOB_STATUS, JOB_STATUS_LABELS, ARBITER_ADDRESS } from "../config/constants";

interface Job {
  id: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  deadline: string;
  client: string;
  freelancer: string;
  status: number;
  skills: string[];
  postedAt: string;
  totalMilestones: number;
  completedMilestones: number;
  currentMilestone: number;
  milestoneAmount: number;
  rejectionReason?: string;
  milestoneReports?: string[];
}

function cn(...a: Array<string | false | undefined | null>) {
  return a.filter(Boolean).join(" ");
}

function formatAddress(addr: string) {
  if (!addr) return "Unknown";
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

function pct(n: number) {
  return Number.isFinite(n) ? Math.max(0, Math.min(100, n)) : 0;
}

export default function MarketplaceJobs() {
  const currentAccount = useCurrentAccount();

  const {
    getAllJobs,
    startWork,
    submitWork,
    approveMilestone,
    rejectMilestone,
    raiseDispute,
    arbiterDecide,
    isLoading,
  } = useProgressiveEscrow();

  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectReason, setRejectReason] = useState("");

  const [activeFilter, setActiveFilter] = useState<"all" | "my_jobs" | "my_work" | "disputes">(
    "all"
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "budget_high" | "budget_low">("newest");

  const [jobs, setJobs] = useState<Job[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const isArbiter = currentAccount?.address === ARBITER_ADDRESS;

  const disputedJobsCount = useMemo(
    () => jobs.filter((j) => j.status === JOB_STATUS.DISPUTED).length,
    [jobs]
  );

  const getStatusBadge = (status: number) => {
    const label =
      JOB_STATUS_LABELS[status as keyof typeof JOB_STATUS_LABELS] ?? "Unknown";

    const map: Record<number, string> = {
      [JOB_STATUS.ASSIGNED]: "bg-accent-cyan/15 text-accent-cyan border-accent-cyan/25",
      [JOB_STATUS.WORKING]: "bg-accent-blue/15 text-accent-blue border-accent-blue/25",
      [JOB_STATUS.IN_REVIEW]: "bg-accent-orange/15 text-accent-orange border-accent-orange/25",
      [JOB_STATUS.REJECTED]: "bg-accent-red/15 text-accent-red border-accent-red/25",
      [JOB_STATUS.DISPUTED]: "bg-accent-purple/15 text-accent-purple border-accent-purple/25",
      [JOB_STATUS.COMPLETED]: "bg-accent-green/15 text-accent-green border-accent-green/25",
      [JOB_STATUS.CANCELLED]: "bg-dark-800/40 text-dark-400 border-dark-700/60",
    };

    return (
      <span
        className={cn(
          "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold border",
          map[status] || "bg-dark-800/40 text-dark-400 border-dark-700/60"
        )}
      >
        {label}
      </span>
    );
  };

  const transformJobs = useCallback((blockchainJobs: any[]): Job[] => {
    return blockchainJobs.map((job: any) => {
      const extractSkills = (description: string): string[] => {
        const keys = [
          "React",
          "Node.js",
          "TypeScript",
          "Python",
          "Figma",
          "UI/UX",
          "Move",
          "Sui",
          "Smart Contract",
          "Web3",
          "Frontend",
          "Backend",
          "Full Stack",
          "Design",
          "Development",
        ];
        return keys.filter((k) => description?.toLowerCase().includes(k.toLowerCase()));
      };

      const extractCategory = (description: string, title?: string): string => {
        const text = `${title || ""} ${description || ""}`.toLowerCase();
        if (text.includes("web") || text.includes("frontend") || text.includes("react"))
          return "Web Development";
        if (text.includes("mobile") || text.includes("app") || text.includes("ios"))
          return "Mobile Development";
        if (text.includes("design") || text.includes("ui") || text.includes("ux"))
          return "UI/UX Design";
        if (text.includes("smart contract") || text.includes("blockchain") || text.includes("move"))
          return "Blockchain Development";
        if (text.includes("data") || text.includes("analytics") || text.includes("python"))
          return "Data Science";
        return "Other";
      };

      const budget =
        job.milestoneAmount && job.totalMilestones
          ? (Number(job.milestoneAmount) * Number(job.totalMilestones)) / 1_000_000_000
          : 0;

      return {
        id: job.id,
        title: job.title || "Untitled Job",
        description: job.description || "No description provided",
        category: extractCategory(job.description, job.title),
        budget,
        deadline: job.deadline || "Not specified",
        client: job.client || "Unknown",
        freelancer: job.freelancer,
        status: Number(job.status),
        skills: extractSkills(job.description || ""),
        postedAt: job.createdAt
          ? new Date(Number(job.createdAt)).toISOString().split("T")[0]
          : "Unknown",
        totalMilestones: Number(job.totalMilestones) || 1,
        completedMilestones: Number(job.completedMilestones) || 0,
        currentMilestone: Number(job.currentMilestone) || 1,
        milestoneAmount: Number(job.milestoneAmount) || 0,
        rejectionReason: job.rejectionReason,
        milestoneReports: job.milestoneReports || [],
      };
    });
  }, []);

  const loadJobs = useCallback(
    async (forceRefresh = false) => {
      try {
        setIsLoadingJobs(true);
        setError(null);

        const chain = await getAllJobs(forceRefresh);
        const next = transformJobs(chain);
        setJobs(next);

        if (selectedJob) {
          const updated = next.find((j) => j.id === selectedJob.id);
          if (updated) setSelectedJob(updated);
        }
      } catch (e) {
        setError(`Failed to load jobs: ${e instanceof Error ? e.message : "Unknown error"}`);
      } finally {
        setIsLoadingJobs(false);
      }
    },
    [getAllJobs, transformJobs, selectedJob]
  );

  useJobRefresh(
    useCallback(() => {
      loadJobs(true);
    }, [loadJobs])
  );

  useEffect(() => {
    loadJobs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (currentAccount?.address) {
      loadJobs(true);
      if (currentAccount.address === ARBITER_ADDRESS) setActiveFilter("disputes");
    }
  }, [currentAccount?.address, loadJobs]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  const filteredJobs = useMemo(() => {
    let arr = [...jobs];

    if (activeFilter === "my_jobs") {
      arr = arr.filter((j) => j.client === currentAccount?.address);
    } else if (activeFilter === "my_work") {
      arr = arr.filter((j) => j.freelancer === currentAccount?.address);
    } else if (activeFilter === "disputes") {
      arr = arr.filter((j) => j.status === JOB_STATUS.DISPUTED);
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      arr = arr.filter(
        (j) =>
          j.title.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          j.skills.some((s) => s.toLowerCase().includes(q))
      );
    }

    if (sortBy === "budget_high") arr.sort((a, b) => b.budget - a.budget);
    else if (sortBy === "budget_low") arr.sort((a, b) => a.budget - b.budget);
    else arr.sort((a, b) => new Date(b.postedAt).getTime() - new Date(a.postedAt).getTime());

    return arr;
  }, [jobs, activeFilter, currentAccount?.address, searchTerm, sortBy]);

  const onJobClick = (job: Job) => {
    setSelectedJob(job);
    setShowSubmitForm(false);
    setShowRejectForm(false);
    setRejectReason("");
  };

  const isClient = selectedJob?.client === currentAccount?.address;
  const isFreelancer = selectedJob?.freelancer === currentAccount?.address;

  const handleStartWork = async () => {
    if (!selectedJob) return;
    try {
      await startWork(selectedJob.id);
      setToast({ type: "success", message: "Work started. Good luck!" });
      await loadJobs(true);
    } catch (e) {
      setToast({ type: "error", message: e instanceof Error ? e.message : "Failed to start work" });
    }
  };

  const handleSubmitMilestone = async (description: string) => {
    if (!selectedJob) return;
    try {
      await submitWork(selectedJob.id, description);
      setToast({ type: "success", message: "Milestone submitted for review." });
      setShowSubmitForm(false);
      await loadJobs(true);
    } catch (e) {
      setToast({
        type: "error",
        message: e instanceof Error ? e.message : "Failed to submit milestone",
      });
      throw e;
    }
  };

  const handleApproveMilestone = async () => {
    if (!selectedJob) return;
    try {
      await approveMilestone(selectedJob.id);
      setToast({ type: "success", message: "Approved. Payment released." });
      await loadJobs(true);
    } catch (e) {
      setToast({
        type: "error",
        message: e instanceof Error ? e.message : "Failed to approve milestone",
      });
    }
  };

  const handleRejectMilestone = async () => {
    if (!selectedJob || !rejectReason.trim()) {
      setToast({ type: "error", message: "Please provide rejection reason." });
      return;
    }
    try {
      await rejectMilestone(selectedJob.id, rejectReason);
      setToast({ type: "success", message: "Rejected. Freelancer will revise." });
      setShowRejectForm(false);
      setRejectReason("");
      await loadJobs(true);
    } catch (e) {
      setToast({
        type: "error",
        message: e instanceof Error ? e.message : "Failed to reject milestone",
      });
    }
  };

  const handleRaiseDispute = async () => {
    if (!selectedJob) return;
    try {
      await raiseDispute(selectedJob.id);
      setToast({ type: "success", message: "Dispute raised. Waiting arbiter." });
      await loadJobs(true);
    } catch (e) {
      setToast({ type: "error", message: e instanceof Error ? e.message : "Failed to raise dispute" });
    }
  };

  const handleArbiterDecision = async (clientWins: boolean) => {
    if (!selectedJob) return;
    try {
      await arbiterDecide(selectedJob.id, clientWins);
      setToast({
        type: "success",
        message: clientWins
          ? "✅ Client wins. Freelancer must revise."
          : "✅ Freelancer wins. Milestone paid.",
      });
      setSelectedJob(null);
      await loadJobs(true);
    } catch (e) {
      setToast({ type: "error", message: e instanceof Error ? e.message : "Failed to decide" });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Toast */}
      {toast && (
        <div
          className={cn(
            "fixed top-4 right-4 z-50 max-w-md px-4 py-3 rounded-2xl border backdrop-blur shadow-soft",
            toast.type === "success"
              ? "bg-accent-green/15 border-accent-green/30 text-accent-green"
              : "bg-accent-red/15 border-accent-red/30 text-accent-red"
          )}
        >
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold">{toast.message}</span>
            <button
              onClick={() => setToast(null)}
              className="ml-auto text-dark-300 hover:text-dark-100 transition"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="text-center space-y-3">
        <h1 className="text-4xl font-bold tracking-tight text-dark-50">Jobs Marketplace</h1>
        <p className="text-dark-300 max-w-2xl mx-auto">
          {currentAccount
            ? isArbiter
              ? "You are the Arbiter. Review disputes and make decisions."
              : `Connected: ${formatAddress(currentAccount.address)}`
            : "Connect your wallet to view jobs and actions."}
        </p>
      </div>

      {/* Arbiter Banner */}
      {isArbiter && (
        <div className="rounded-2xl border border-dark-800/70 bg-dark-950/40 backdrop-blur shadow-soft p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-dark-50 font-bold text-lg">Arbiter Mode</div>
              <div className="text-dark-300 text-sm">
                You can resolve disputes between clients and freelancers.
              </div>
            </div>
            <div className="rounded-2xl border border-dark-800/70 bg-dark-900/40 backdrop-blur px-5 py-3 text-center">
              <div className="text-2xl font-black text-dark-50">{disputedJobsCount}</div>
              <div className="text-xs text-dark-300">Pending Disputes</div>
            </div>
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="rounded-2xl border border-dark-800/70 bg-dark-950/35 backdrop-blur shadow-soft p-5 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px_160px] gap-4">
          {/* Search */}
          <div>
            <div className="text-xs text-dark-300 mb-2">Search</div>
            <div className="relative">
              <input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder='Search title, description, skills... (try "react", "move", "web3")'
                className="w-full h-11 pl-11 pr-4 rounded-xl border border-dark-800/70 bg-dark-900/40 text-dark-100 placeholder:text-dark-500 outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue/40"
              />
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-500">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
            </div>
          </div>

          {/* Sort */}
          <div>
            <div className="text-xs text-dark-300 mb-2">Sort</div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full h-11 px-4 rounded-xl border border-dark-800/70 bg-dark-900/40 text-dark-100 outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue/40"
            >
              <option value="newest">Newest First</option>
              <option value="budget_high">Highest Budget</option>
              <option value="budget_low">Lowest Budget</option>
            </select>
          </div>

          {/* Refresh */}
          <div>
            <div className="text-xs text-dark-300 mb-2">Refresh</div>
            <button
              onClick={() => loadJobs(true)}
              disabled={isLoadingJobs}
              className="w-full h-11 rounded-xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-100 font-semibold transition disabled:opacity-60"
            >
              {isLoadingJobs ? "Refreshing..." : "Refresh"}
            </button>
            <div className="text-xs text-dark-500 mt-2">Force refetch.</div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {[
            { key: "all", label: "All Jobs", show: true },
            { key: "my_jobs", label: "My Posted Jobs", show: true },
            { key: "my_work", label: "My Freelance Work", show: true },
            {
              key: "disputes",
              label: `Disputes${disputedJobsCount > 0 ? ` (${disputedJobsCount})` : ""}`,
              show: isArbiter || disputedJobsCount > 0,
            },
          ]
            .filter((x) => x.show)
            .map((t) => (
              <button
                key={t.key}
                onClick={() => setActiveFilter(t.key as any)}
                className={cn(
                  "px-4 py-2 rounded-xl border text-sm font-semibold transition",
                  activeFilter === t.key
                    ? "border-accent-blue/40 bg-accent-blue/15 text-accent-blue"
                    : "border-dark-800/70 bg-dark-900/30 text-dark-200 hover:bg-dark-800/40"
                )}
              >
                {t.label}
              </button>
            ))}
        </div>
      </div>

      {/* Loading / Error */}
      {isLoadingJobs && (
        <div className="rounded-2xl border border-dark-800/70 bg-dark-950/35 backdrop-blur shadow-soft p-10 text-center">
          <div className="mx-auto w-10 h-10 rounded-full border-2 border-dark-700 border-t-accent-blue animate-spin" />
          <div className="mt-4 text-dark-100 font-semibold">Loading jobs...</div>
          <div className="text-dark-400 text-sm mt-1">Fetching from blockchain</div>
        </div>
      )}

      {error && !isLoadingJobs && (
        <div className="rounded-2xl border border-accent-red/30 bg-accent-red/10 backdrop-blur shadow-soft p-6">
          <div className="text-accent-red font-semibold">{error}</div>
          <button
            onClick={() => loadJobs(true)}
            className="mt-4 px-4 py-2 rounded-xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-100 font-semibold transition"
          >
            Retry
          </button>
        </div>
      )}

      {/* Grid */}
      {!isLoadingJobs && !error && filteredJobs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredJobs.map((job) => {
            const progress = pct((job.completedMilestones / job.totalMilestones) * 100);
            const needsDecision = isArbiter && job.status === JOB_STATUS.DISPUTED;

            return (
              <button
                key={job.id}
                type="button"
                onClick={() => onJobClick(job)}
                className={cn(
                  "text-left rounded-2xl border bg-dark-950/35 backdrop-blur shadow-soft p-6 transition",
                  needsDecision
                    ? "border-accent-blue/35 hover:border-accent-blue/55"
                    : "border-dark-800/70 hover:border-dark-700/80"
                )}
              >
                {needsDecision && (
                  <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-accent-blue/30 bg-accent-blue/10 text-accent-blue text-xs font-semibold">
                    Decision required
                  </div>
                )}

                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg font-bold text-dark-50 line-clamp-2">{job.title}</h3>
                      {getStatusBadge(job.status)}
                    </div>
                    <div className="mt-2 flex items-center gap-2 text-sm text-dark-300">
                      <span className="px-2 py-0.5 rounded-lg border border-dark-800/70 bg-dark-900/30">
                        {job.category}
                      </span>
                      <span className="text-dark-600">•</span>
                      <span>Posted {job.postedAt}</span>
                      <span className="text-dark-600">•</span>
                      <span>Deadline: {job.deadline}</span>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="text-xl font-black text-dark-50">{job.budget.toFixed(2)} SUI</div>
                    <div className="text-xs text-dark-400 mt-1">
                      {job.completedMilestones}/{job.totalMilestones} milestones
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-dark-300 text-sm leading-relaxed line-clamp-2">
                  {job.description}
                </p>

                {/* Progress */}
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-dark-400 mb-2">
                    <span>Progress</span>
                    <span className="text-dark-200 font-semibold">{Math.round(progress)}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-dark-800/60 overflow-hidden">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-accent-green to-accent-blue"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                {/* Footer */}
                <div className="mt-5 pt-4 border-t border-dark-800/70 flex items-center justify-between gap-4 text-xs text-dark-300">
                  <div className="truncate">
                    <span className="text-dark-500">Client:</span>{" "}
                    <span className="font-mono text-dark-200">{formatAddress(job.client)}</span>
                    {job.client === currentAccount?.address && (
                      <span className="text-accent-blue font-semibold"> (you)</span>
                    )}
                  </div>
                  <div className="truncate text-right">
                    <span className="text-dark-500">Freelancer:</span>{" "}
                    <span className="font-mono text-dark-200">{formatAddress(job.freelancer)}</span>
                    {job.freelancer === currentAccount?.address && (
                      <span className="text-accent-blue font-semibold"> (you)</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Empty */}
      {!isLoadingJobs && !error && filteredJobs.length === 0 && (
        <div className="rounded-2xl border border-dark-800/70 bg-dark-950/35 backdrop-blur shadow-soft p-12 text-center">
          <div className="text-dark-50 font-bold text-xl">
            {activeFilter === "disputes" ? "No disputes" : "No jobs found"}
          </div>
          <div className="text-dark-300 mt-2">
            {activeFilter === "my_jobs" && "You haven't posted any jobs yet."}
            {activeFilter === "my_work" && "You don't have any assigned work yet."}
            {activeFilter === "disputes" && "All disputes have been resolved."}
            {activeFilter === "all" && "No jobs available at the moment."}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedJob && !showSubmitForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-4xl rounded-3xl border border-dark-800/70 bg-dark-950/70 backdrop-blur shadow-soft overflow-hidden">
            <div className="p-6 sm:p-8">
              {/* Header */}
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-2xl font-black text-dark-50">{selectedJob.title}</h2>
                    {getStatusBadge(selectedJob.status)}
                  </div>
                  <div className="mt-2 text-sm text-dark-300">
                    <span className="text-dark-500">Category:</span>{" "}
                    <span className="text-dark-200 font-semibold">{selectedJob.category}</span>
                    <span className="text-dark-600 mx-2">•</span>
                    <span className="text-dark-500">Deadline:</span>{" "}
                    <span className="text-dark-200 font-semibold">{selectedJob.deadline}</span>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedJob(null)}
                  className="w-10 h-10 rounded-2xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-200 transition"
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              {/* Arbiter Panel */}
              {isArbiter && selectedJob.status === JOB_STATUS.DISPUTED && (
                <div className="mt-7 rounded-2xl border border-accent-blue/25 bg-accent-blue/10 p-5">
                  <div className="text-dark-50 font-bold text-lg">Arbiter Decision Panel</div>
                  <p className="text-dark-300 text-sm mt-2">
                    Milestone {selectedJob.currentMilestone} is disputed. Review the rejection reason and decide.
                  </p>

                  {selectedJob.rejectionReason && (
                    <div className="mt-4 rounded-xl border border-accent-red/20 bg-accent-red/10 p-4">
                      <div className="text-accent-red font-semibold text-sm">Client Rejection Reason</div>
                      <div className="text-dark-200 text-sm mt-1">{selectedJob.rejectionReason}</div>
                    </div>
                  )}

                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => handleArbiterDecision(true)}
                      disabled={isLoading}
                      className="h-11 rounded-xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-100 font-semibold transition disabled:opacity-60"
                    >
                      {isLoading ? "Processing..." : "Client is Right (Revise)"}
                    </button>
                    <button
                      onClick={() => handleArbiterDecision(false)}
                      disabled={isLoading}
                      className="h-11 rounded-xl bg-gradient-to-r from-accent-blue to-accent-purple text-white font-semibold shadow-soft hover:opacity-95 transition disabled:opacity-60"
                    >
                      {isLoading ? "Processing..." : "Freelancer is Right (Pay)"}
                    </button>
                  </div>
                </div>
              )}

              {/* Stats */}
              <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-dark-800/70 bg-dark-900/30 p-4 text-center">
                  <div className="text-dark-400 text-xs">Total Budget</div>
                  <div className="text-dark-50 text-2xl font-black mt-1">
                    {selectedJob.budget.toFixed(2)} SUI
                  </div>
                </div>
                <div className="rounded-2xl border border-dark-800/70 bg-dark-900/30 p-4 text-center">
                  <div className="text-dark-400 text-xs">Milestones</div>
                  <div className="text-dark-50 text-2xl font-black mt-1">
                    {selectedJob.completedMilestones}/{selectedJob.totalMilestones}
                  </div>
                </div>
                <div className="rounded-2xl border border-dark-800/70 bg-dark-900/30 p-4 text-center">
                  <div className="text-dark-400 text-xs">Per Milestone</div>
                  <div className="text-dark-50 text-2xl font-black mt-1">
                    {(selectedJob.milestoneAmount / 1_000_000_000).toFixed(2)} SUI
                  </div>
                </div>
              </div>

              {/* Body */}
              <div className="mt-7 space-y-6">
                <div>
                  <div className="text-dark-50 font-bold">Description</div>
                  <p className="text-dark-300 mt-2 leading-relaxed">{selectedJob.description}</p>
                </div>

                {selectedJob.milestoneReports?.length ? (
                  <div>
                    <div className="text-dark-50 font-bold">Milestone Reports</div>
                    <div className="mt-3 space-y-3">
                      {selectedJob.milestoneReports.map((r, i) => (
                        <div key={i} className="rounded-2xl border border-dark-800/70 bg-dark-900/25 p-4">
                          <div className="text-xs font-semibold text-accent-blue mb-2">
                            Milestone {i + 1}
                          </div>
                          <div className="text-dark-200 text-sm whitespace-pre-wrap">{r}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-dark-800/70 bg-dark-900/25 p-4">
                    <div className="text-dark-400 text-xs mb-1">Client</div>
                    <div className="text-dark-100 font-mono">{formatAddress(selectedJob.client)}{isClient ? " (you)" : ""}</div>
                  </div>
                  <div className="rounded-2xl border border-dark-800/70 bg-dark-900/25 p-4">
                    <div className="text-dark-400 text-xs mb-1">Freelancer</div>
                    <div className="text-dark-100 font-mono">{formatAddress(selectedJob.freelancer)}{isFreelancer ? " (you)" : ""}</div>
                  </div>
                </div>
              </div>

              {/* Reject form */}
              {showRejectForm && isClient && (
                <div className="mt-7 rounded-2xl border border-dark-800/70 bg-dark-900/25 p-5">
                  <div className="text-dark-50 font-bold">Rejection reason</div>
                  <textarea
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Explain what needs to be revised..."
                    className="mt-3 w-full h-28 px-4 py-3 rounded-xl border border-dark-800/70 bg-dark-950/30 text-dark-100 placeholder:text-dark-500 outline-none focus:ring-2 focus:ring-accent-blue/30 focus:border-accent-blue/40"
                  />
                  <div className="mt-4 flex flex-wrap gap-3">
                    <button
                      onClick={handleRejectMilestone}
                      disabled={isLoading}
                      className="h-11 px-4 rounded-xl bg-gradient-to-r from-accent-blue to-accent-purple text-white font-semibold shadow-soft hover:opacity-95 transition disabled:opacity-60"
                    >
                      {isLoading ? "Rejecting..." : "Confirm Rejection"}
                    </button>
                    <button
                      onClick={() => {
                        setShowRejectForm(false);
                        setRejectReason("");
                      }}
                      className="h-11 px-4 rounded-xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-100 font-semibold transition"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="mt-8 pt-6 border-t border-dark-800/70 flex flex-wrap gap-3">
                {isFreelancer && (
                  <>
                    {selectedJob.status === JOB_STATUS.ASSIGNED && (
                      <button
                        onClick={handleStartWork}
                        disabled={isLoading}
                        className="h-11 px-4 rounded-xl bg-gradient-to-r from-accent-blue to-accent-purple text-white font-semibold shadow-soft hover:opacity-95 transition disabled:opacity-60"
                      >
                        {isLoading ? "Starting..." : "Start Working"}
                      </button>
                    )}
                    {(selectedJob.status === JOB_STATUS.WORKING ||
                      selectedJob.status === JOB_STATUS.REJECTED) && (
                      <button
                        onClick={() => setShowSubmitForm(true)}
                        disabled={isLoading}
                        className="h-11 px-4 rounded-xl bg-gradient-to-r from-accent-blue to-accent-purple text-white font-semibold shadow-soft hover:opacity-95 transition disabled:opacity-60"
                      >
                        Submit Milestone
                      </button>
                    )}
                    {selectedJob.status === JOB_STATUS.REJECTED && (
                      <button
                        onClick={handleRaiseDispute}
                        disabled={isLoading}
                        className="h-11 px-4 rounded-xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-100 font-semibold transition disabled:opacity-60"
                      >
                        Raise Dispute
                      </button>
                    )}
                  </>
                )}

                {isClient && selectedJob.status === JOB_STATUS.IN_REVIEW && (
                  <>
                    <button
                      onClick={handleApproveMilestone}
                      disabled={isLoading}
                      className="h-11 px-4 rounded-xl bg-gradient-to-r from-accent-blue to-accent-purple text-white font-semibold shadow-soft hover:opacity-95 transition disabled:opacity-60"
                    >
                      {isLoading ? "Approving..." : "Approve Milestone"}
                    </button>
                    <button
                      onClick={() => setShowRejectForm(true)}
                      disabled={isLoading}
                      className="h-11 px-4 rounded-xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-100 font-semibold transition disabled:opacity-60"
                    >
                      Reject
                    </button>
                  </>
                )}

                <button
                  onClick={() => setSelectedJob(null)}
                  className="ml-auto h-11 px-4 rounded-xl border border-dark-800/70 bg-dark-900/30 hover:bg-dark-800/40 text-dark-100 font-semibold transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Submit form modal */}
      {selectedJob && showSubmitForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
          <div className="w-full max-w-2xl">
            <MilestoneSubmitForm
              jobId={selectedJob.id}
              currentMilestone={selectedJob.currentMilestone}
              totalMilestones={selectedJob.totalMilestones}
              onSubmit={handleSubmitMilestone}
              onCancel={() => setShowSubmitForm(false)}
              isLoading={isLoading}
            />
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import { useCurrentAccount } from "@mysten/dapp-kit";
import { useState, useEffect, useCallback } from "react";
import { useProgressiveEscrow, useJobRefresh } from "../hooks/useProgressiveEscrow";
import { JOB_STATUS, JOB_STATUS_LABELS, ARBITER_ADDRESS } from "../config/constants";

interface DashboardJob {
  id: string;
  title: string;
  description: string;
  status: number;
  budget: number;
  freelancer: string;
  client: string;
  milestones: {
    total: number;
    completed: number;
    current: number;
  };
  postedAt: string;
  deadline: string;
}

interface DashboardStats {
  totalJobsPosted: number;
  totalJobsWorked: number;
  jobsInProgress: number;
  completedJobs: number;
  totalSpent: number;
  totalEarned: number;
}

const JobDashboard = () => {
  const currentAccount = useCurrentAccount();
  const { getAllJobs, getUserActivity } = useProgressiveEscrow();

  const [clientJobs, setClientJobs] = useState<DashboardJob[]>([]);
  const [freelancerJobs, setFreelancerJobs] = useState<DashboardJob[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    totalJobsPosted: 0,
    totalJobsWorked: 0,
    jobsInProgress: 0,
    completedJobs: 0,
    totalSpent: 0,
    totalEarned: 0,
  });

  const [isLoadingData, setIsLoadingData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"client" | "freelancer">("client");

  const isArbiter = currentAccount?.address === ARBITER_ADDRESS;

  const formatAddress = (address: string) => {
    if (!address) return "Unknown";
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const badgeForStatus = (status: number) => {
    const label =
      JOB_STATUS_LABELS[status as keyof typeof JOB_STATUS_LABELS] || "Unknown";

    // map to theme badges (using your globals)
    let cls = "badge";
    if (status === JOB_STATUS.WORKING || status === JOB_STATUS.ASSIGNED) cls = "badge badge-cyan";
    if (status === JOB_STATUS.IN_REVIEW) cls = "badge badge-amber";
    if (status === JOB_STATUS.REJECTED) cls = "badge badge-red";
    if (status === JOB_STATUS.DISPUTED) cls = "badge badge-purple";
    if (status === JOB_STATUS.COMPLETED) cls = "badge badge-green";
    if (status === JOB_STATUS.CANCELLED) cls = "badge";

    return <span className={`${cls} text-xs`}>{label}</span>;
  };

  const transformJobs = useCallback((allJobs: any[], userAddress: string) => {
    const transform = (job: any): DashboardJob => {
      const budget =
        job.milestoneAmount && job.totalMilestones
          ? (Number(job.milestoneAmount) * Number(job.totalMilestones)) / 1_000_000_000
          : 0;

      return {
        id: job.id,
        title: job.title || "Untitled Job",
        description: job.description || "No description provided",
        status: Number(job.status),
        budget,
        freelancer: job.freelancer,
        client: job.client,
        milestones: {
          total: Number(job.totalMilestones) || 1,
          completed: Number(job.completedMilestones) || 0,
          current: Number(job.currentMilestone) || 1,
        },
        postedAt: job.createdAt
          ? new Date(Number(job.createdAt)).toISOString().split("T")[0]
          : "Unknown",
        deadline: job.deadline || "Not specified",
      };
    };

    return {
      posted: allJobs.filter((job) => job.client === userAddress).map(transform),
      worked: allJobs.filter((job) => job.freelancer === userAddress).map(transform),
    };
  }, []);

  const fetchDashboardData = useCallback(
    async (forceRefresh = false) => {
      if (!currentAccount) return;

      try {
        setIsLoadingData(true);
        setError(null);

        const [allJobs, userActivity] = await Promise.all([
          getAllJobs(forceRefresh),
          getUserActivity(currentAccount.address, forceRefresh),
        ]);

        const { posted, worked } = transformJobs(allJobs, currentAccount.address);

        setClientJobs(posted);
        setFreelancerJobs(worked);

        const totalJobsPosted = posted.length;
        const totalJobsWorked = worked.length;

        const uniqueJobs = [...posted, ...worked].filter(
          (job, index, self) => index === self.findIndex((j) => j.id === job.id)
        );

        const jobsInProgress = uniqueJobs.filter(
          (job) =>
            job.status === JOB_STATUS.WORKING ||
            job.status === JOB_STATUS.IN_REVIEW ||
            job.status === JOB_STATUS.ASSIGNED
        ).length;

        const completedJobs = uniqueJobs.filter((job) => job.status === JOB_STATUS.COMPLETED).length;

        const totalSpent = posted
          .filter((job) => job.status === JOB_STATUS.COMPLETED)
          .reduce((sum, job) => sum + job.budget, 0);

        const totalEarned = (userActivity?.totalEarnings || 0) / 1_000_000_000;

        setStats({
          totalJobsPosted,
          totalJobsWorked,
          jobsInProgress,
          completedJobs,
          totalSpent,
          totalEarned,
        });

        if (worked.length > 0 && posted.length === 0) setActiveTab("freelancer");
      } catch (err) {
        setError(`Failed to load dashboard: ${err instanceof Error ? err.message : "Unknown error"}`);
      } finally {
        setIsLoadingData(false);
      }
    },
    [currentAccount, getAllJobs, getUserActivity, transformJobs]
  );

  useJobRefresh(
    useCallback(() => {
      fetchDashboardData(true);
    }, [fetchDashboardData])
  );

  useEffect(() => {
    if (currentAccount) fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (currentAccount?.address) fetchDashboardData(true);
  }, [currentAccount?.address, fetchDashboardData]);

  if (!currentAccount) {
    return (
      <div className="panel text-center py-14">
        <div className="badge inline-flex mb-4">
          <span className="badge-dot" />
          <span className="mono text-xs">wallet</span>
          <span className="muted text-xs">required</span>
        </div>
        <h3 className="text-3xl font-semibold tracking-tight">Dashboard</h3>
        <p className="muted mt-3">Connect your wallet to view your jobs and work.</p>
      </div>
    );
  }

  if (isLoadingData) {
    return (
      <div className="panel text-center py-14">
        <div className="loading-spinner mx-auto mb-4" />
        <h3 className="text-2xl font-semibold tracking-tight">Loading dashboard…</h3>
        <p className="muted mt-2">Fetching your data from the chain.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel text-center py-14">
        <div className="badge badge-red inline-flex mb-4">
          <span className="badge-dot" />
          <span className="mono text-xs">error</span>
          <span className="muted text-xs">rpc</span>
        </div>
        <h3 className="text-2xl font-semibold tracking-tight">Error loading dashboard</h3>
        <p className="muted mt-2 mb-6">{error}</p>
        <button className="btn btn-primary" onClick={() => fetchDashboardData(true)}>
          Retry
        </button>
      </div>
    );
  }

  const currentJobs = activeTab === "client" ? clientJobs : freelancerJobs;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">
        <div className="badge inline-flex">
          <span className="badge-dot" />
          <span className="mono text-xs">dashboard</span>
          <span className="muted text-xs">overview</span>
        </div>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">My Dashboard</h1>
        <p className="muted">
          {isArbiter ? "You are the Arbiter. Check disputes in the Marketplace." : `Connected: ${formatAddress(currentAccount.address)}`}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="panel text-center">
          <div className="text-2xl font-semibold">{stats.totalJobsPosted}</div>
          <div className="muted text-sm mt-1">Jobs Posted</div>
        </div>
        <div className="panel text-center">
          <div className="text-2xl font-semibold">{stats.totalJobsWorked}</div>
          <div className="muted text-sm mt-1">Jobs Worked</div>
        </div>
        <div className="panel text-center">
          <div className="text-2xl font-semibold">{stats.jobsInProgress}</div>
          <div className="muted text-sm mt-1">In Progress</div>
        </div>
        <div className="panel text-center">
          <div className="text-2xl font-semibold">{stats.completedJobs}</div>
          <div className="muted text-sm mt-1">Completed</div>
        </div>
        <div className="panel text-center">
          <div className="text-2xl font-semibold">{stats.totalSpent.toFixed(2)}</div>
          <div className="muted text-sm mt-1">SUI Spent</div>
        </div>
        <div className="panel text-center">
          <div className="text-2xl font-semibold">{stats.totalEarned.toFixed(2)}</div>
          <div className="muted text-sm mt-1">SUI Earned</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="panel flex items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab("client")}
            className={`btn btn-sm ${activeTab === "client" ? "btn-primary" : "btn-ghost"}`}
          >
            My Posted Jobs <span className="muted">({clientJobs.length})</span>
          </button>
          <button
            onClick={() => setActiveTab("freelancer")}
            className={`btn btn-sm ${activeTab === "freelancer" ? "btn-primary" : "btn-ghost"}`}
          >
            My Freelance Work <span className="muted">({freelancerJobs.length})</span>
          </button>
        </div>

        <button className="btn btn-secondary btn-sm" onClick={() => fetchDashboardData(true)}>
          Refresh
        </button>
      </div>

      {/* Jobs */}
      <div className="panel">
        <div className="flex items-end justify-between gap-3 mb-6">
          <h2 className="text-xl font-semibold tracking-tight">
            {activeTab === "client" ? "Jobs I've Posted" : "Jobs I'm Working On"}
          </h2>
          <div className="muted text-sm">{currentJobs.length} items</div>
        </div>

        {currentJobs.length === 0 ? (
          <div className="panel-soft text-center py-12">
            <h3 className="text-lg font-semibold">No activity yet</h3>
            <p className="muted mt-2">
              {activeTab === "client"
                ? "Create a job to start hiring freelancers."
                : "Wait for clients to assign you work."}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {currentJobs.map((job) => {
              const pct = Math.round((job.milestones.completed / job.milestones.total) * 100);
              return (
                <div key={job.id} className="panel-soft">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="font-semibold truncate">{job.title}</div>
                        {badgeForStatus(job.status)}
                      </div>
                      <div className="muted text-sm mt-1 line-clamp-2">{job.description}</div>

                      <div className="flex flex-wrap items-center gap-3 mt-3 text-sm">
                        <span className="badge mono text-xs">ID {formatAddress(job.id)}</span>
                        <span className="muted">Posted: {job.postedAt}</span>
                        <span className="muted">Deadline: {job.deadline}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-lg font-semibold">{job.budget.toFixed(2)} SUI</div>
                      <div className="muted text-xs mt-1">Budget</div>
                    </div>
                  </div>

                  <div className="mt-5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="muted">Progress</span>
                      <span className="mono text-xs">
                        {job.milestones.completed}/{job.milestones.total} • {pct}%
                      </span>
                    </div>

                    <div className="mt-2 h-2 rounded-full bg-white/5 border border-white/10 overflow-hidden">
                      <div
                        className="h-full"
                        style={{
                          width: `${pct}%`,
                          background:
                            "linear-gradient(90deg, rgba(56,189,248,1), rgba(168,85,247,1))",
                        }}
                      />
                    </div>

                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                      <div className="flex items-center justify-between">
                        <span className="muted">{activeTab === "client" ? "Freelancer" : "Client"}</span>
                        <span className="mono">{formatAddress(activeTab === "client" ? job.freelancer : job.client)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="muted">Current milestone</span>
                        <span className="mono">{job.milestones.current}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {isArbiter && (
        <div className="panel">
          <div className="badge badge-purple inline-flex mb-3">
            <span className="badge-dot" />
            <span className="mono text-xs">arbiter</span>
            <span className="muted text-xs">role</span>
          </div>
          <div className="text-sm muted">
            Go to Marketplace → filter Disputes to resolve cases.
          </div>
        </div>
      )}
    </div>
  );
};

export default JobDashboard;

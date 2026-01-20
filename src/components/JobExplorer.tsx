"use client";

import { useCurrentAccount } from "@mysten/dapp-kit";
import { useState, useEffect } from "react";
import { useProgressiveEscrow } from "../hooks/useProgressiveEscrow";

interface JobSummary {
  id: string;
  client: string;
  freelancer: string;
  title: string;
  description: string;
  status: number;
  completed_milestones: number;
  total_milestones: number;
  balance: number;
  proposals: any[];
  created_at: number;
}

const JobExplorer = () => {
  const currentAccount = useCurrentAccount();
  const { getAllJobs, submitWork } = useProgressiveEscrow();

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [isLoadingJobs, setIsLoadingJobs] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [showSubmitForm, setShowSubmitForm] = useState<string | null>(null);
  const [submissionDescription, setSubmissionDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadMyJobs = async () => {
      if (!currentAccount) return;

      try {
        setIsLoadingJobs(true);
        setError(null);

        const allJobs = await getAllJobs();

        const myFreelancerJobs = allJobs
          .filter((job: any) => job.freelancer === currentAccount.address)
          .map((job: any, index: number) => ({
            id: job.id || `job_${index}`,
            client: job.client || "Unknown",
            freelancer: job.freelancer || currentAccount.address,
            title:
              job.title ||
              job.description?.substring(0, 60) ||
              `Job #${index + 1}`,
            description: job.description || "No description provided",
            status: Number(job.status) || 0,
            completed_milestones: Number(job.completedMilestones) || 0,
            total_milestones: Number(job.totalMilestones) || 1,
            balance: job.milestoneAmount
              ? Number(job.milestoneAmount) / 1_000_000_000
              : 0,
            proposals: [],
            created_at: job.createdAt ? Number(job.createdAt) : Date.now(),
          }));

        setJobs(myFreelancerJobs);
      } catch (err) {
        setError(
          `Failed to load jobs: ${
            err instanceof Error ? err.message : "Unknown error"
          }`
        );
      } finally {
        setIsLoadingJobs(false);
      }
    };

    if (currentAccount) loadMyJobs();
  }, [currentAccount, getAllJobs]);

  const getStatusLabel = (status: number): string => {
    switch (status) {
      case 0:
        return "Open";
      case 1:
        return "Reviewing";
      case 2:
        return "Assigned";
      case 3:
        return "In Progress";
      case 4:
        return "In Review";
      case 5:
        return "Disputed";
      case 6:
        return "Completed";
      case 7:
        return "Cancelled";
      default:
        return "Unknown";
    }
  };

  const getStatusBadgeClass = (status: number): string => {
    switch (status) {
      case 2:
        return "badge status-accepted";
      case 3:
        return "badge status-working";
      case 4:
        return "badge status-review";
      case 5:
        return "badge status-disputed";
      case 6:
        return "badge status-completed";
      case 7:
        return "badge status-cancelled";
      default:
        return "badge status-pending";
    }
  };

  const getUserRole = (job: JobSummary): string => {
    if (!currentAccount) return "None";
    if (job.client === currentAccount.address) return "Client";
    if (job.freelancer === currentAccount.address) return "Freelancer";
    const hasProposal = job.proposals.some(
      (p: any) => p.freelancer === currentAccount.address
    );
    if (hasProposal) return "Applicant";
    return "Observer";
  };

  const copyToClipboard = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      (window as any).showToast?.("Copied to clipboard", "success");
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      (window as any).showToast?.("Failed to copy", "error");
    }
  };

  const formatAddress = (address: string) =>
    `${address.slice(0, 6)}...${address.slice(-4)}`;

  const formatTimeAgo = (timestamp: number): string => {
    const now = Date.now();
    const diff = now - timestamp;
    const days = Math.floor(diff / 86400000);
    const hours = Math.floor(diff / 3600000);
    if (days > 0) return `${days} day${days > 1 ? "s" : ""} ago`;
    if (hours > 0) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
    return "Recently";
  };

  const handleSubmitWork = async (jobId: string) => {
    if (!submissionDescription.trim()) {
      (window as any).showToast?.(
        "Please enter a description of your completed work",
        "warning"
      );
      return;
    }

    try {
      setIsSubmitting(true);
      (window as any).showGlobalLoading?.();

      await submitWork(jobId, submissionDescription);

      (window as any).showToast?.("Milestone submitted successfully!", "success");
      setShowSubmitForm(null);
      setSubmissionDescription("");
      window.location.reload();
    } catch (err) {
      (window as any).showToast?.(
        `Failed to submit work: ${
          err instanceof Error ? err.message : "Unknown error"
        }`,
        "error"
      );
    } finally {
      (window as any).hideGlobalLoading?.();
      setIsSubmitting(false);
    }
  };

  if (!currentAccount) {
    return (
      <div className="panel text-center py-14">
        <div className="badge inline-flex mb-4">
          <span className="badge-dot" />
          <span className="mono text-xs">wallet</span>
          <span className="muted text-xs">required</span>
        </div>
        <h3 className="text-2xl font-semibold tracking-tight">My Jobs</h3>
        <p className="muted mt-2">Connect your wallet to view your job activity.</p>
      </div>
    );
  }

  if (isLoadingJobs) {
    return (
      <div className="panel text-center py-14">
        <div className="loading-spinner mx-auto mb-4" />
        <h3 className="text-2xl font-semibold tracking-tight">Loading jobs…</h3>
        <p className="muted mt-2">Pulling data from chain.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="panel text-center py-14">
        <div className="badge inline-flex mb-4">
          <span className="badge-dot" />
          <span className="mono text-xs">error</span>
          <span className="muted text-xs">jobs</span>
        </div>
        <h3 className="text-2xl font-semibold tracking-tight">Error loading jobs</h3>
        <p className="muted mt-2 mb-6">{error}</p>
        <button onClick={() => window.location.reload()} className="btn btn-primary">
          Retry
        </button>
      </div>
    );
  }

  const postedCount = jobs.filter((j) => getUserRole(j) === "Client").length;
  const activeCount = jobs.filter((j) => getUserRole(j) === "Freelancer").length;
  const appliedCount = jobs.filter((j) => getUserRole(j) === "Applicant").length;
  const completedCount = jobs.filter((j) => j.status === 6).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-3">
        <div className="badge inline-flex">
          <span className="badge-dot" />
          <span className="mono text-xs">explorer</span>
          <span className="muted text-xs">my jobs</span>
        </div>

        <div className="panel-soft">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="muted text-sm">Connected</p>
              <p className="mono text-sm mt-1 truncate">
                {currentAccount.address.slice(0, 12)}...
                {currentAccount.address.slice(-8)}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="muted text-sm">Total</p>
              <p className="text-2xl font-semibold mt-1">{jobs.length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="panel text-center py-5">
          <div className="text-2xl font-semibold">{postedCount}</div>
          <div className="muted text-sm mt-1">Posted</div>
        </div>
        <div className="panel text-center py-5">
          <div className="text-2xl font-semibold">{activeCount}</div>
          <div className="muted text-sm mt-1">Active</div>
        </div>
        <div className="panel text-center py-5">
          <div className="text-2xl font-semibold">{appliedCount}</div>
          <div className="muted text-sm mt-1">Applied</div>
        </div>
        <div className="panel text-center py-5">
          <div className="text-2xl font-semibold">{completedCount}</div>
          <div className="muted text-sm mt-1">Completed</div>
        </div>
      </div>

      {/* Jobs */}
      <div className="panel">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-lg font-semibold tracking-tight">Job Activity</h3>
          <div className="muted text-sm">
            {jobs.length} job{jobs.length !== 1 ? "s" : ""}
          </div>
        </div>

        {jobs.length === 0 ? (
          <div className="panel-soft text-center py-12">
            <h4 className="text-lg font-semibold">No Jobs Found</h4>
            <p className="muted mt-2 mb-5">You haven’t taken any jobs yet.</p>
            <button
              onClick={() => (window.location.href = "/?tab=marketplace")}
              className="btn btn-primary"
            >
              Browse Marketplace
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {jobs.map((job) => {
              const role = getUserRole(job);
              const pct =
                job.total_milestones > 0
                  ? Math.round((job.completed_milestones / job.total_milestones) * 100)
                  : 0;

              return (
                <div key={job.id} className="panel-soft">
                  {/* Top row: title + badges + amount */}
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold truncate max-w-[58ch]">
                          {job.title}
                        </h3>
                        <span className={`${getStatusBadgeClass(job.status)} text-xs`}>
                          {getStatusLabel(job.status)}
                        </span>
                        <span className="badge text-xs">{role}</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        <button
                          onClick={() => copyToClipboard(job.id, job.id)}
                          className="badge mono text-xs hover:border-white/25 transition"
                          title="Copy full Job ID"
                        >
                          ID {formatAddress(job.id)}
                        </button>
                        <span className="muted text-sm">• {formatTimeAgo(job.created_at)}</span>
                      </div>
                    </div>

                    <div className="text-left md:text-right shrink-0">
                      <div className="text-xl font-semibold leading-tight">
                        {job.balance} <span className="mono text-base">SUI</span>
                      </div>
                      <div className="muted text-sm">
                        {job.completed_milestones}/{job.total_milestones} milestones
                      </div>
                    </div>
                  </div>

                  {/* Description */}
                  <p className="muted text-sm mt-4 line-clamp-3">{job.description}</p>

                  {/* Progress */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="muted">Progress</span>
                      <span className="mono text-xs">{pct}%</span>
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
                  </div>

                  {/* Footer actions */}
                  <div className="mt-5 pt-4 border-t border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => copyToClipboard(job.id, job.id)}
                        className="btn btn-secondary btn-sm"
                      >
                        {copiedId === job.id ? "Copied" : "Copy ID"}
                      </button>

                      {role === "Freelancer" && job.status === 3 && (
                        <button
                          onClick={() => setShowSubmitForm(job.id)}
                          className="btn btn-primary btn-sm"
                        >
                          Submit Milestone
                        </button>
                      )}
                    </div>

                    <div className="muted text-sm">
                      Role: <span className="text-white font-medium">{role}</span>
                    </div>
                  </div>

                  {/* Submit Form */}
                  {showSubmitForm === job.id && (
                    <div className="mt-4 panel">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-semibold">Submit Milestone Work</h4>
                        <button
                          onClick={() => {
                            setShowSubmitForm(null);
                            setSubmissionDescription("");
                          }}
                          className="btn btn-ghost btn-sm"
                        >
                          ✕
                        </button>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="muted text-sm">Work Description</label>
                          <textarea
                            value={submissionDescription}
                            onChange={(e) => setSubmissionDescription(e.target.value)}
                            placeholder="Explain what you completed, deliverables, links, notes…"
                            className="input h-32 resize-none mt-2"
                            disabled={isSubmitting}
                          />
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <button
                            onClick={() => handleSubmitWork(job.id)}
                            disabled={isSubmitting || !submissionDescription.trim()}
                            className="btn btn-primary flex-1"
                          >
                            {isSubmitting ? (
                              <div className="flex items-center justify-center gap-2">
                                <div className="loading-spinner !w-5 !h-5 !border-2" />
                                Submitting…
                              </div>
                            ) : (
                              "Submit Work"
                            )}
                          </button>
                          <button
                            onClick={() => {
                              setShowSubmitForm(null);
                              setSubmissionDescription("");
                            }}
                            disabled={isSubmitting}
                            className="btn btn-secondary"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default JobExplorer;

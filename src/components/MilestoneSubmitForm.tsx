"use client";

import { useState } from "react";

interface MilestoneSubmitFormProps {
  jobId: string;
  currentMilestone: number;
  totalMilestones: number;
  onSubmit: (description: string) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

const MilestoneSubmitForm = ({
  jobId,
  currentMilestone,
  totalMilestones,
  onSubmit,
  onCancel,
  isLoading = false,
}: MilestoneSubmitFormProps) => {
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!description.trim()) {
      setError("Please provide a description of your work for this milestone");
      return;
    }
    if (description.trim().length < 10) {
      setError("Description must be at least 10 characters long");
      return;
    }

    try {
      setIsSubmitting(true);
      await onSubmit(description);
      setDescription("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit milestone");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="panel">
      <div className="flex items-start justify-between gap-3 mb-5">
        <div>
          <div className="badge inline-flex mb-2">
            <span className="badge-dot" />
            <span className="mono text-xs">milestone</span>
            <span className="muted text-xs">{currentMilestone}/{totalMilestones}</span>
          </div>

          <h3 className="text-2xl font-semibold tracking-tight">
            Submit Milestone {currentMilestone} of {totalMilestones}
          </h3>
          <p className="muted mt-2">
            Provide a clear report: what’s done, evidence, links, notes for the client.
          </p>
        </div>

        <button className="btn btn-ghost btn-sm" onClick={onCancel} disabled={isSubmitting || isLoading}>
          ✕
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="milestoneDescription" className="label">
            Milestone Report <span className="text-[rgb(var(--danger))]">*</span>
          </label>
          <textarea
            id="milestoneDescription"
            className="input h-44 resize-none"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={"Example:\n\n- Implemented X\n- Added tests\n- Deployed to testnet\n\nLinks:\n- Repo: ...\n- Demo: ..."}
            disabled={isSubmitting || isLoading}
          />
          <p className="help">
            <span className="mono">{description.length}</span> chars
          </p>
        </div>

        {error && (
          <div className="panel-soft" style={{ borderColor: "rgba(244,63,94,0.35)" }}>
            <p className="text-sm" style={{ color: "rgb(var(--danger))" }}>
              {error}
            </p>
          </div>
        )}

        <div className="panel-soft">
          <div className="font-semibold mb-2">Tips</div>
          <ul className="text-sm muted space-y-1">
            <li>• List deliverables clearly</li>
            <li>• Mention changes vs previous milestone</li>
            <li>• Add links (repo/demo/docs)</li>
            <li>• Note any blockers or questions</li>
          </ul>
        </div>

        <div className="flex gap-3">
          <button type="submit" className="btn btn-primary flex-1" disabled={isSubmitting || isLoading}>
            {isSubmitting || isLoading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="loading-spinner" />
                Submitting…
              </div>
            ) : (
              "Submit Milestone"
            )}
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={onCancel}
            disabled={isSubmitting || isLoading}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default MilestoneSubmitForm;

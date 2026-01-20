"use client";

import { useState } from "react";
import { useCurrentAccount } from "@mysten/dapp-kit";
import { useProgressiveEscrow } from "../hooks/useProgressiveEscrow";
import { ARBITER_ADDRESS } from "../config/constants";

const CreateJob = () => {
  const currentAccount = useCurrentAccount();
  const { postJob } = useProgressiveEscrow();

  const [isPending, setIsPending] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    requirements: "",
    deadline: "",
    freelancerAddress: "",
    milestones: "3",
    payment: "",
  });

  const formatAddress = (address: string) => {
    if (!address) return "";
    return `${address.slice(0, 10)}...${address.slice(-8)}`;
  };

  const paymentPerMilestone = (() => {
    const pay = parseFloat(formData.payment || "0");
    const ms = parseInt(formData.milestones || "0");
    if (!pay || !ms) return "0.00";
    return (pay / ms).toFixed(2);
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentAccount) {
      (window as any).showToast?.("Please connect your wallet first!", "warning");
      return;
    }

    setIsPending(true);

    try {
      if (!formData.title.trim()) throw new Error("Job title is required");
      if (!formData.description.trim()) throw new Error("Job description is required");
      if (!formData.freelancerAddress.trim())
        throw new Error("Freelancer wallet address is required");
      if (!formData.payment || parseFloat(formData.payment) <= 0)
        throw new Error("Valid payment amount is required");

      const freelancerAddr = formData.freelancerAddress.trim();

      if (!freelancerAddr.startsWith("0x")) {
        throw new Error("Freelancer address must start with 0x");
      }
      if (freelancerAddr.length !== 66) {
        throw new Error(
          `Freelancer address must be 66 characters. Current: ${freelancerAddr.length}`
        );
      }
      if (freelancerAddr === currentAccount.address) {
        throw new Error("You cannot assign yourself as the freelancer");
      }

      const jobData = {
        title: formData.title,
        description: formData.description,
        requirements: formData.requirements,
        deadline: formData.deadline,
        freelancerAddress: freelancerAddr,
        milestones: parseInt(formData.milestones),
        payment: parseFloat(formData.payment),
      };

      (window as any).showGlobalLoading?.();

      await postJob(jobData);

      (window as any).showToast?.("Job posted successfully! Freelancer assigned.", "success");

      setFormData({
        title: "",
        description: "",
        requirements: "",
        deadline: "",
        freelancerAddress: "",
        milestones: "3",
        payment: "",
      });
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : typeof error === "string"
          ? error
          : "Unknown error";

      (window as any).showToast?.(`Failed to post job: ${msg}`, "error");
    } finally {
      (window as any).hideGlobalLoading?.();
      setIsPending(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="text-center space-y-3">

        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">
          Create Job for Freelancer
        </h1>
        <p className="muted text-base md:text-lg max-w-2xl mx-auto">
          Post a job with milestone escrow. Funds lock on-chain and release per approval.
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="panel space-y-6">
        {/* Job Title */}
        <div className="space-y-2">
          <label htmlFor="title" className="label">
            Job Title <span className="text-[rgb(var(--danger))]">*</span>
          </label>
          <input
            type="text"
            id="title"
            className="input"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="e.g., Build a Sui dApp frontend + escrow integration"
            required
          />
          <p className="help">Clear title = faster agreement.</p>
        </div>

        {/* Freelancer Address */}
        <div className="space-y-2">
          <label htmlFor="freelancerAddress" className="label">
            Freelancer Wallet Address <span className="text-[rgb(var(--danger))]">*</span>
          </label>
          <input
            type="text"
            id="freelancerAddress"
            className="input mono"
            value={formData.freelancerAddress}
            onChange={(e) => setFormData({ ...formData, freelancerAddress: e.target.value })}
            placeholder="0x..."
            required
          />
          <div className="panel-soft">
            <div className="text-sm font-semibold">Address format</div>
            <ul className="text-sm muted mt-2 space-y-1">
              <li>• Starts with 0x</li>
              <li>• Total length 66 characters</li>
              <li>• Ask freelancer for their Sui address</li>
            </ul>
          </div>
        </div>

        {/* Requirements */}
        <div className="space-y-2">
          <label htmlFor="requirements" className="label">
            Technical Requirements
          </label>
          <textarea
            id="requirements"
            className="input h-28 resize-none"
            value={formData.requirements}
            onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
            placeholder="Stack, deliverables, constraints, acceptance criteria..."
          />
          <p className="help">Optional, but helps prevent disputes.</p>
        </div>

        {/* Deadline */}
        <div className="space-y-2">
          <label htmlFor="deadline" className="label">
            Project Deadline
          </label>
          <input
            type="text"
            id="deadline"
            className="input"
            value={formData.deadline}
            onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
            placeholder="e.g., 14 days / 30 days / Dec 2026"
          />
          <p className="help">Optional. Put something realistic.</p>
        </div>

        {/* Numbers */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label htmlFor="milestones" className="label">
              Total Milestones <span className="text-[rgb(var(--danger))]">*</span>
            </label>
            <input
              type="number"
              id="milestones"
              className="input"
              value={formData.milestones}
              onChange={(e) => setFormData({ ...formData, milestones: e.target.value })}
              min="1"
              required
            />
            <p className="help">Split payment into on-chain checkpoints.</p>
          </div>

          <div className="space-y-2">
            <label htmlFor="payment" className="label">
              Total Budget (SUI) <span className="text-[rgb(var(--danger))]">*</span>
            </label>
            <input
              type="number"
              id="payment"
              className="input"
              step="0.1"
              value={formData.payment}
              onChange={(e) => setFormData({ ...formData, payment: e.target.value })}
              min="0.1"
              required
            />
            <p className="help">
              Est. per milestone: <span className="mono">{paymentPerMilestone} SUI</span>
            </p>
          </div>
        </div>

        {/* Description */}
        <div className="space-y-2">
          <label htmlFor="description" className="label">
            Project Description <span className="text-[rgb(var(--danger))]">*</span>
          </label>
          <textarea
            id="description"
            className="input h-36 resize-none"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Milestone breakdown, definitions of done, deliverables, links..."
            required
          />
          <p className="help">This is stored and used as your “agreement context”.</p>
        </div>

        {/* Arbiter */}
        <div className="panel-soft">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="font-semibold">Dispute Resolution</div>
              <p className="text-sm muted mt-1">
                If rejected and disputed, arbiter can decide to force payment or require revision.
              </p>
            </div>
            <div className="badge mono text-xs">{formatAddress(ARBITER_ADDRESS)}</div>
          </div>
        </div>

        {/* Submit */}
        <button type="submit" className="btn btn-primary w-full py-4" disabled={isPending}>
          {isPending ? (
            <div className="flex items-center justify-center gap-3">
              <div className="loading-spinner" />
              Creating Job…
            </div>
          ) : (
            "Create Job & Assign Freelancer"
          )}
        </button>
      </form>

      {/* Info */}
      <div className="panel">
        <div className="font-semibold mb-3">How it works</div>
        <ul className="text-sm muted space-y-2">
          <li>• You lock funds into escrow on-chain.</li>
          <li>• Freelancer submits milestone report.</li>
          <li>• You approve → milestone payment releases automatically.</li>
          <li>• If rejected → freelancer revises or raises dispute for arbiter.</li>
        </ul>
      </div>
    </div>
  );
};

export default CreateJob;

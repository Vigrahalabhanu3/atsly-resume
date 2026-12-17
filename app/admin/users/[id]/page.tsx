"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Coins,
  TrendingDown,
  Gift,
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  X,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { getAdminUserDetails, adminGrantCreditsApi } from "@/lib/api/credits";

export default function AdminUserDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: userId } = use(params);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Grant credits modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [grantAmount, setGrantAmount] = useState(5);
  const [grantReason, setGrantReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadUserDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getAdminUserDetails(userId);
      setData(res);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load user details";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUserDetails();
  }, [userId]);

  const handleConfirmGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);

    if (!grantAmount || grantAmount <= 0 || !Number.isInteger(grantAmount)) {
      setModalError("Please specify a positive integer amount.");
      return;
    }

    if (!grantReason.trim() || grantReason.trim().length < 3) {
      setModalError("A reason (at least 3 characters) is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await adminGrantCreditsApi(userId, grantAmount, grantReason.trim());
      setToastMessage(`Successfully granted ${grantAmount} credits!`);
      setIsModalOpen(false);
      loadUserDetails();
      setTimeout(() => setToastMessage(null), 4000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to grant credits";
      setModalError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="py-16 text-center text-sm text-slate-400">
        <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        Loading user account details...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600"
        >
          <ArrowLeft size={14} /> Back to Users
        </Link>
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm border border-rose-200">
          {error || "User could not be found."}
        </div>
      </div>
    );
  }

  const { user, credits, analyses, transactions, creditRequests } = data;
  const isUnlimited = user.role === "admin";

  return (
    <div className="space-y-8">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-50 p-4 rounded-2xl bg-emerald-600 text-white shadow-xl flex items-center gap-3 text-sm animate-in fade-in duration-200">
          <CheckCircle2 size={18} />
          <span className="font-semibold">{toastMessage}</span>
          <button type="button" onClick={() => setToastMessage(null)} className="ml-2 hover:opacity-75">
            <X size={16} />
          </button>
        </div>
      )}

      {/* Back Link & Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/users"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 mb-1"
          >
            <ArrowLeft size={14} /> Back to User Directory
          </Link>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            {user.name}
          </h1>
          <p className="text-xs text-slate-500">{user.email} • ID: {user.id}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setGrantAmount(5);
            setGrantReason("Administrative user grant");
            setModalError(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <PlusCircle size={15} />
          <span>Add Credits</span>
        </button>
      </div>

      {/* User Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Available Balance
          </span>
          <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            {isUnlimited ? (
              <span className="text-indigo-600">Unlimited</span>
            ) : (
              user.creditsBalance
            )}
          </div>
          <span className="text-[11px] text-slate-500 capitalize">{user.role} Account</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Credits Used
          </span>
          <div className="mt-3 text-2xl font-black text-amber-600">
            {user.totalCreditsUsed}
          </div>
          <span className="text-[11px] text-slate-500">Analyses performed</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Total Credits Granted
          </span>
          <div className="mt-3 text-2xl font-black text-emerald-600">
            {user.totalCreditsGranted}
          </div>
          <span className="text-[11px] text-slate-500">Lifetime grants</span>
        </div>

        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Registration Date
          </span>
          <div className="mt-3 text-base font-bold text-slate-900 dark:text-white">
            {new Date(user.createdAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </div>
          <span className="text-[11px] text-slate-500">Plan: {user.plan}</span>
        </div>
      </div>

      {/* Two Column Layout: Resume Analyses & Credit Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Analysis History */}
        <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Recent Resume Analyses ({analyses.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {analyses.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No analyses performed yet.</p>
            ) : (
              analyses.map((a: any) => (
                <div key={a.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {a.resumeFileName}
                    </p>
                    <p className="text-[11px] text-slate-400">Target Role: {a.jobTitle}</p>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-indigo-600">{a.atsScore}% ATS</span>
                    <span className="block text-[10px] text-slate-400">
                      {new Date(a.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Credit Requests by this user */}
        <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-xs space-y-3">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            Credit Requests ({creditRequests.length})
          </h3>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {creditRequests.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No requests submitted.</p>
            ) : (
              creditRequests.map((r: any) => (
                <div key={r.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white">
                      +{r.requestedCredits} Credits
                    </span>
                    <p className="text-[11px] text-slate-500 mt-0.5">&ldquo;{r.reason}&rdquo;</p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      r.status === "APPROVED"
                        ? "bg-emerald-50 text-emerald-700"
                        : r.status === "PENDING"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {r.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Credit Transactions Ledger for this User */}
      <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-bold text-sm text-slate-900 dark:text-white">
            User Credit Ledger & Audit Trail
          </h3>
          <p className="text-xs text-slate-500">Every change to this user&apos;s balance is recorded permanently.</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/75 dark:bg-slate-900/40 text-[11px] font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="px-6 py-3">Date</th>
                <th className="px-6 py-3">Type</th>
                <th className="px-6 py-3">Amount</th>
                <th className="px-6 py-3">Balance Before</th>
                <th className="px-6 py-3">Balance After</th>
                <th className="px-6 py-3">Reason / Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    No transactions recorded for this user yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx: any) => (
                  <tr key={tx.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                    <td className="px-6 py-3 text-slate-400 whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-3 font-semibold text-slate-700 dark:text-slate-300">
                      {tx.type}
                    </td>
                    <td className="px-6 py-3 font-bold text-emerald-600">
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                    </td>
                    <td className="px-6 py-3 text-slate-500">{tx.balanceBefore}</td>
                    <td className="px-6 py-3 font-bold text-slate-900 dark:text-white">
                      {tx.balanceAfter}
                    </td>
                    <td className="px-6 py-3 text-slate-600 dark:text-slate-400">{tx.reason}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Grant Credits */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-[#171A30] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 dark:border-slate-800 relative">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 p-1 rounded-full"
            >
              <X size={20} />
            </button>

            <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
              Add Credits to {user.name}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Current balance: <span className="font-bold">{user.creditsBalance} Credits</span>.
            </p>

            {modalError && (
              <div className="mt-4 p-3 rounded-xl bg-rose-50 text-rose-700 text-xs border border-rose-200">
                {modalError}
              </div>
            )}

            <form onSubmit={handleConfirmGrant} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Credits to Add
                </label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={grantAmount}
                  onChange={(e) => setGrantAmount(parseInt(e.target.value, 10) || 1)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                  Audit Reason
                </label>
                <input
                  type="text"
                  value={grantReason}
                  onChange={(e) => setGrantReason(e.target.value)}
                  placeholder="e.g. Additional credits for active student"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm focus:outline-hidden"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition-colors cursor-pointer"
                >
                  {isSubmitting ? "Granting..." : "Confirm Grant"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

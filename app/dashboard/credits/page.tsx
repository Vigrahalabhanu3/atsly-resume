"use client";

import { useState, useEffect, useCallback } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import {
  Coins,
  TrendingDown,
  Gift,
  ShieldCheck,
  Send,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import {
  CreditBalanceResponse,
  CreditTransactionItem,
  CreditRequestItem,
} from "@/types/credits";
import {
  getCredits,
  getCreditHistory,
  submitCreditRequest,
  getMyCreditRequests,
} from "@/lib/api/credits";

export default function StudentCreditsPage() {
  const [credits, setCredits] = useState<CreditBalanceResponse | null>(null);
  const [transactions, setTransactions] = useState<CreditTransactionItem[]>([]);
  const [myRequests, setMyRequests] = useState<CreditRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  // Request credits modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [requestedAmount, setRequestedAmount] = useState<number>(2);
  const [requestReason, setRequestReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalSuccess, setModalSuccess] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const [creditData, requestsData] = await Promise.all([
        getCredits(),
        getMyCreditRequests().catch(() => []),
      ]);
      setCredits(creditData);
      setMyRequests(requestsData);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load credits";
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadHistory = useCallback(async (targetPage: number) => {
    try {
      setHistoryLoading(true);
      const historyData = await getCreditHistory(targetPage, 10);
      setTransactions(historyData.transactions || []);
      setPage(historyData.pagination.page);
      setTotalPages(historyData.pagination.pages || 1);
    } catch {
      // Silently fail or keep existing
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    loadHistory(1);
  }, [loadData, loadHistory]);

  const handleOpenModal = () => {
    setRequestedAmount(2);
    setRequestReason("");
    setModalError(null);
    setModalSuccess(null);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setModalSuccess(null);

    if (!requestedAmount || requestedAmount <= 0 || !Number.isInteger(requestedAmount)) {
      setModalError("Please specify a valid positive number of credits.");
      return;
    }

    if (requestedAmount > 50) {
      setModalError("You can request at most 50 credits per submission.");
      return;
    }

    if (!requestReason.trim() || requestReason.trim().length < 5) {
      setModalError("Please provide a reason of at least 5 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitCreditRequest(requestedAmount, requestReason.trim());
      setModalSuccess(res.message || "Your credit request has been submitted. The admin will review it.");
      setRequestReason("");
      // Refresh requests list
      getMyCreditRequests().then(setMyRequests).catch(() => {});
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to submit credit request";
      setModalError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTypeBadge = (type: string) => {
    switch (type) {
      case "INITIAL_GRANT":
      case "ALLOCATED":
        return {
          label: "Initial Free Grant",
          className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800",
        };
      case "ADMIN_GRANT":
        return {
          label: "Admin Grant",
          className: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800",
        };
      case "ADMIN_ADJUSTMENT":
      case "ADJUSTED":
        return {
          label: "Adjustment",
          className: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400 border-blue-200 dark:border-blue-800",
        };
      case "ANALYSIS_DEDUCTION":
      case "CONSUMED":
      case "RESERVED":
        return {
          label: "ATS Analysis",
          className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border-amber-200 dark:border-amber-800",
        };
      case "REFUND":
      case "REFUNDED":
        return {
          label: "Refunded",
          className: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-400 border-purple-200 dark:border-purple-800",
        };
      default:
        return {
          label: type.replace(/_/g, " "),
          className: "bg-slate-50 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700",
        };
    }
  };

  const isUnlimited = credits?.isUnlimited;
  const isZeroCredits = credits && !isUnlimited && credits.balance <= 0;

  return (
    <DashboardLayout title="Credit Management">
      <div className="px-4 sm:px-8 py-8 max-w-7xl mx-auto space-y-8">
        {/* Header Title with Action */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Credit Management & History
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              View your ATS resume analysis balance, permanent transaction ledger, and request additional credits.
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenModal}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 shadow-sm transition-all cursor-pointer shrink-0"
          >
            <Send size={15} />
            <span>Request Credits</span>
          </button>
        </div>

        {/* Zero Credits Warning Alert if applicable */}
        {isZeroCredits && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 flex items-start gap-3">
            <AlertCircle size={20} className="text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="text-sm font-bold text-amber-900 dark:text-amber-300">
                You have exhausted your available ATS analysis credits
              </h4>
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-0.5">
                Each ATS resume scan costs 1 credit. You can request more credits from your administrator using the button above. Previous analyses and reports remain fully accessible.
              </p>
            </div>
            <button
              type="button"
              onClick={handleOpenModal}
              className="text-xs font-bold text-amber-800 dark:text-amber-300 underline hover:no-underline shrink-0"
            >
              Request Now
            </button>
          </div>
        )}

        {/* Credit Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Card 1: Available Credits */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Available Credits
              </span>
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <Coins size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {loading ? (
                  <div className="h-9 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                ) : isUnlimited ? (
                  <span className="text-indigo-600 dark:text-indigo-400">Unlimited</span>
                ) : (
                  credits?.balance ?? 0
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {isUnlimited ? "Unlimited ATS scans enabled" : "1 credit consumed per resume check"}
              </p>
            </div>
          </div>

          {/* Card 2: Total Credits Used */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Total Credits Used
              </span>
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <TrendingDown size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {loading ? (
                  <div className="h-9 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                ) : (
                  credits?.totalUsed ?? credits?.used ?? 0
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Completed ATS evaluations
              </p>
            </div>
          </div>

          {/* Card 3: Total Credits Granted */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Total Granted
              </span>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <Gift size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                {loading ? (
                  <div className="h-9 w-20 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                ) : isUnlimited ? (
                  "Unlimited"
                ) : (
                  credits?.totalGranted ?? 2
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Free signup & admin approved grants
              </p>
            </div>
          </div>

          {/* Card 4: Account Status */}
          <div className="p-6 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                Account Status
              </span>
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/50 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <ShieldCheck size={20} />
              </div>
            </div>
            <div className="mt-4">
              <div className="text-xl font-black text-slate-900 dark:text-white tracking-tight capitalize">
                {loading ? (
                  <div className="h-9 w-28 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                ) : isUnlimited ? (
                  "Admin / Unlimited"
                ) : (
                  `${credits?.plan || "Free"} Plan`
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
                Active Student Account
              </p>
            </div>
          </div>
        </div>

        {/* Section: My Submitted Credit Requests */}
        {myRequests.length > 0 && (
          <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  My Credit Requests
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Track the status of your requests submitted to the administrator.
                </p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                {myRequests.length} submitted
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {myRequests.map((req) => (
                <div key={req.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900 dark:text-white">
                        +{req.requestedCredits} Credits requested
                      </span>
                      {req.status === "PENDING" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 border border-amber-200 dark:border-amber-800">
                          <Clock size={12} /> Pending Review
                        </span>
                      )}
                      {req.status === "APPROVED" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800">
                          <CheckCircle2 size={12} /> Approved
                        </span>
                      )}
                      {req.status === "REJECTED" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200 dark:border-rose-800">
                          <XCircle size={12} /> Declined
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Reason: &ldquo;{req.reason}&rdquo;
                    </p>
                    {req.adminResponse && (
                      <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                        Admin Note: &ldquo;{req.adminResponse}&rdquo;
                      </p>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 shrink-0">
                    {new Date(req.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Section: Permanent Transaction Ledger */}
        <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Credit Usage & Transaction History
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Auditable append-only ledger tracking all credit grants, analysis deductions, and refunds.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50/75 dark:bg-slate-900/40 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="px-6 py-3.5">Date & Time</th>
                  <th className="px-6 py-3.5">Type</th>
                  <th className="px-6 py-3.5">Credits</th>
                  <th className="px-6 py-3.5">Previous Balance</th>
                  <th className="px-6 py-3.5">Updated Balance</th>
                  <th className="px-6 py-3.5">Description / Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {historyLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={6} className="px-6 py-4">
                        <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                      </td>
                    </tr>
                  ))
                ) : transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                      <Sparkles size={28} className="mx-auto mb-2 opacity-40" />
                      <p className="text-sm font-semibold">No transactions recorded yet</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Your credit activity and resume evaluations will appear here.
                      </p>
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => {
                    const badge = formatTypeBadge(tx.type);
                    const isPositive =
                      tx.type === "INITIAL_GRANT" ||
                      tx.type === "ADMIN_GRANT" ||
                      tx.type === "REFUND" ||
                      tx.type === "ALLOCATED" ||
                      tx.type === "REFUNDED" ||
                      tx.amount > 0;

                    return (
                      <tr
                        key={tx.id}
                        className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {new Date(tx.createdAt).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span
                            className={`font-black text-sm ${
                              isPositive
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-amber-600 dark:text-amber-400"
                            }`}
                          >
                            {isPositive ? `+${tx.amount}` : `-${Math.abs(tx.amount)}`}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {tx.balanceBefore}
                        </td>
                        <td className="px-6 py-4 text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          {tx.balanceAfter}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600 dark:text-slate-400">
                          {tx.reason || tx.description}
                          {tx.analysisId && (
                            <span className="block text-[10px] text-slate-400 mt-0.5 font-mono">
                              Analysis ID: {tx.analysisId}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadHistory(page - 1)}
                  disabled={page <= 1 || historyLoading}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft size={14} className="inline mr-1" />
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => loadHistory(page + 1)}
                  disabled={page >= totalPages || historyLoading}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Next
                  <ChevronRight size={14} className="inline ml-1" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal: Request Credits */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
            <div className="bg-white dark:bg-[#171A30] rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 dark:border-slate-800 relative animate-in zoom-in-95 duration-200">
              <button
                type="button"
                onClick={handleCloseModal}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Close"
              >
                <X size={20} />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                <Coins size={24} />
              </div>

              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">
                Request Additional Credits
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Submit a formal request to your administrator for additional ATS resume analysis credits.
              </p>

              {modalError && (
                <div className="mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-400 text-xs border border-rose-200 dark:border-rose-900 flex items-start gap-2">
                  <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  <span>{modalError}</span>
                </div>
              )}

              {modalSuccess && (
                <div className="mt-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs border border-emerald-200 dark:border-emerald-900 flex items-start gap-2">
                  <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
                  <span>{modalSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSubmitRequest} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Credits to Request (1 - 50)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={requestedAmount}
                    onChange={(e) => setRequestedAmount(parseInt(e.target.value, 10) || 1)}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1.5">
                    Reason for Request
                  </label>
                  <textarea
                    rows={3}
                    value={requestReason}
                    onChange={(e) => setRequestReason(e.target.value)}
                    placeholder="e.g. Applying for Software Engineering roles this week and need to optimize my resume for 2 job postings."
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white text-sm focus:outline-hidden focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-600 transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    {isSubmitting ? (
                      <span>Submitting...</span>
                    ) : (
                      <>
                        <Send size={13} />
                        <span>Submit Request</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}

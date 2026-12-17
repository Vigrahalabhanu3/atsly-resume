"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  History,
  Filter,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import { getAdminTransactions } from "@/lib/api/credits";

export default function AdminAuditLedgerPage() {
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchLedger = useCallback(async () => {
    try {
      setLoading(true);
      const res = await getAdminTransactions({
        type: typeFilter !== "all" ? typeFilter : undefined,
        page,
        limit: 20,
      });
      setTransactions(res.transactions || []);
      setTotalPages(res.pagination?.pages || 1);
      setTotalCount(res.pagination?.total || 0);
    } catch (err: unknown) {
      console.error("Failed to load audit ledger:", err);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, page]);

  useEffect(() => {
    fetchLedger();
  }, [fetchLedger]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Permanent Credit Audit Ledger
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Append-only database transaction records documenting every grant, reservation, deduction, and refund.
          </p>
        </div>

        {/* Transaction Type Filter */}
        <div className="flex items-center gap-2">
          <Filter size={15} className="text-slate-400 shrink-0" />
          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-hidden"
          >
            <option value="all">All Transaction Types</option>
            <option value="INITIAL_GRANT">INITIAL_GRANT</option>
            <option value="ADMIN_GRANT">ADMIN_GRANT</option>
            <option value="ANALYSIS_DEDUCTION">ANALYSIS_DEDUCTION</option>
            <option value="REFUND">REFUND</option>
            <option value="ADMIN_ADJUSTMENT">ADMIN_ADJUSTMENT</option>
          </select>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50/75 dark:bg-slate-900/40 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800">
              <tr>
                <th className="px-6 py-3.5">Timestamp</th>
                <th className="px-6 py-3.5">User</th>
                <th className="px-6 py-3.5">Transaction Type</th>
                <th className="px-6 py-3.5">Amount</th>
                <th className="px-6 py-3.5">Balance Before</th>
                <th className="px-6 py-3.5">Balance After</th>
                <th className="px-6 py-3.5">Performed By</th>
                <th className="px-6 py-3.5">Audit Reason / Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-6 py-4">
                      <div className="h-6 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
                    </td>
                  </tr>
                ))
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-slate-400">
                    <History size={28} className="mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-semibold">No audit transactions found</p>
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const isPositive =
                    tx.type === "INITIAL_GRANT" ||
                    tx.type === "ADMIN_GRANT" ||
                    tx.type === "REFUND" ||
                    tx.amount > 0;

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-6 py-4 text-xs text-slate-400 whitespace-nowrap">
                        {new Date(tx.createdAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <Link
                          href={`/admin/users/${tx.userId}`}
                          className="font-bold text-xs text-slate-900 dark:text-white hover:text-indigo-600 block"
                        >
                          {tx.userName}
                        </Link>
                        <span className="text-[11px] text-slate-400">{tx.userEmail}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200">
                          {tx.type}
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
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {tx.balanceBefore}
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {tx.balanceAfter}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap font-mono">
                        {tx.performedBy || "system"}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600 dark:text-slate-400">
                        {tx.reason || tx.description}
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
              Page {page} of {totalPages} ({totalCount} total entries)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1 || loading}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <ChevronLeft size={14} className="inline mr-1" />
                Previous
              </button>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages || loading}
                className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Next
                <ChevronRight size={14} className="inline ml-1" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

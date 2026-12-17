"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  BarChart3,
  Coins,
  Gift,
  Inbox,
  ArrowRight,
  TrendingDown,
  Clock,
  Sparkles,
} from "lucide-react";
import { getAdminOverview } from "@/lib/api/credits";

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    activeUsers: number;
    totalAnalyses: number;
    totalCreditsGranted: number;
    totalCreditsConsumed: number;
    pendingRequests: number;
  };
  recentTransactions: Array<{
    id: string;
    type: string;
    amount: number;
    balanceBefore: number;
    balanceAfter: number;
    reason: string;
    userName: string;
    userEmail: string;
    createdAt: string;
  }>;
  recentUsers: Array<{
    id: string;
    name: string;
    email: string;
    role: string;
    creditsBalance: number | string;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAdminOverview()
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        setError(err.message || "Failed to load overview data");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
          Administrator Overview & Insights
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Live database-backed metrics covering registered users, credit distribution, and pending student requests.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 text-rose-700 text-sm border border-rose-200">
          {error}
        </div>
      )}

      {/* 6 Key Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Users */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Users</span>
            <Users size={16} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            {loading ? "--" : data?.stats.totalUsers ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Registered accounts</p>
        </div>

        {/* Active Users */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Users</span>
            <Sparkles size={16} className="text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            {loading ? "--" : data?.stats.activeUsers ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Analyzed at least 1 resume</p>
        </div>

        {/* Total ATS Analyses */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">ATS Analyses</span>
            <BarChart3 size={16} className="text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            {loading ? "--" : data?.stats.totalAnalyses ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Successful scans</p>
        </div>

        {/* Total Credits Consumed */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Credits Used</span>
            <TrendingDown size={16} className="text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            {loading ? "--" : data?.stats.totalCreditsConsumed ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Analysis deductions</p>
        </div>

        {/* Total Credits Granted */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Granted</span>
            <Gift size={16} className="text-purple-600 dark:text-purple-400" />
          </div>
          <div className="mt-3 text-2xl font-black text-slate-900 dark:text-white">
            {loading ? "--" : data?.stats.totalCreditsGranted ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Initial + admin grants</p>
        </div>

        {/* Pending Requests */}
        <div className="p-5 rounded-2xl bg-white dark:bg-[#15182D] border border-slate-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Pending Requests</span>
            <Inbox size={16} className="text-rose-600 dark:text-rose-400" />
          </div>
          <div className="mt-3 text-2xl font-black text-rose-600 dark:text-rose-400">
            {loading ? "--" : data?.stats.pendingRequests ?? 0}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">Awaiting admin review</p>
        </div>
      </div>

      {/* Two Column Layout: Quick Actions & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Column: Recent Credit Transactions */}
        <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                Recent Audit Ledger Activity
              </h3>
              <p className="text-xs text-slate-500">Latest credit ledger entries across all users.</p>
            </div>
            <Link
              href="/admin/credits"
              className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              View All <ArrowRight size={13} />
            </Link>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading ledger...</div>
            ) : !data?.recentTransactions || data.recentTransactions.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No transactions recorded yet.</div>
            ) : (
              data.recentTransactions.map((tx) => (
                <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {tx.userName} <span className="text-slate-400 font-normal">({tx.userEmail})</span>
                    </p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{tx.reason}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`font-black text-xs ${
                        tx.amount > 0 ? "text-emerald-600" : "text-amber-600"
                      }`}
                    >
                      {tx.amount > 0 ? `+${tx.amount}` : tx.amount} Credits
                    </span>
                    <span className="block text-[10px] text-slate-400">
                      Balance: {tx.balanceAfter}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Right Column: Pending Requests & New Users */}
        <div className="space-y-6">
          {/* Quick Action: Pending Requests Banner */}
          <div className="bg-gradient-to-br from-indigo-500 to-indigo-700 rounded-2xl p-6 text-white shadow-md flex items-center justify-between">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-200">
                Action Required
              </span>
              <h4 className="text-xl font-black">
                {data?.stats.pendingRequests ?? 0} Pending Credit Requests
              </h4>
              <p className="text-xs text-indigo-100 max-w-sm">
                Students have submitted credit requests waiting for administrative review and approval.
              </p>
            </div>
            <Link
              href="/admin/credit-requests"
              className="px-4 py-2.5 rounded-xl bg-white text-indigo-700 text-xs font-bold hover:bg-indigo-50 shadow-xs transition-colors shrink-0"
            >
              Review Requests
            </Link>
          </div>

          {/* Recently Registered Users */}
          <div className="bg-white dark:bg-[#15182D] rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  Recently Registered Users
                </h3>
                <p className="text-xs text-slate-500">New student accounts on ATSly.</p>
              </div>
              <Link
                href="/admin/users"
                className="text-xs font-bold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
              >
                Manage Users <ArrowRight size={13} />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <div className="py-6 text-center text-xs text-slate-400">Loading users...</div>
              ) : !data?.recentUsers || data.recentUsers.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">No users found.</div>
              ) : (
                data.recentUsers.map((u) => (
                  <div key={u.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900 dark:text-white">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.email}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {u.creditsBalance} Credits
                      </span>
                      <span className="block text-[10px] text-slate-400 capitalize">{u.role}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

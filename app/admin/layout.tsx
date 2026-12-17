"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Users,
  Coins,
  Inbox,
  LayoutDashboard,
  ShieldAlert,
  ArrowLeft,
  History,
} from "lucide-react";
import DashboardLayout from "@/components/layout/DashboardLayout";

const adminNavItems = [
  { label: "Overview", href: "/admin", icon: LayoutDashboard },
  { label: "User Management", href: "/admin/users", icon: Users },
  { label: "Credit Requests", href: "/admin/credit-requests", icon: Inbox },
  { label: "Audit Ledger", href: "/admin/credits", icon: History },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [authorized, setAuthorized] = useState<boolean | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("atsly_user");
      if (stored) {
        const u = JSON.parse(stored);
        if (u.role === "admin") {
          setAuthorized(true);
          return;
        }
      }
    } catch {}

    // Verify role directly with server
    fetch("/api/credits")
      .then((res) => res.json())
      .then((data) => {
        if (data?.role === "admin" || data?.data?.role === "admin") {
          setAuthorized(true);
        } else {
          setAuthorized(false);
          router.replace("/dashboard");
        }
      })
      .catch(() => {
        setAuthorized(false);
        router.replace("/dashboard");
      });
  }, [router]);

  if (authorized === null) {
    return (
      <DashboardLayout title="Admin Portal">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </DashboardLayout>
    );
  }

  if (authorized === false) {
    return (
      <DashboardLayout title="Admin Portal">
        <div className="p-8 max-w-md mx-auto text-center space-y-4">
          <ShieldAlert size={40} className="mx-auto text-rose-500" />
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Access Restricted
          </h2>
          <p className="text-sm text-slate-500">
            You do not have administrator permissions to access this management area.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-bold"
          >
            <ArrowLeft size={14} /> Back to Dashboard
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout title="Admin Management Portal">
      <div className="px-4 sm:px-8 py-6 max-w-7xl mx-auto space-y-6">
        {/* Admin Navigation Pills */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3 overflow-x-auto">
          <div className="flex items-center gap-2">
            {adminNavItems.map((item) => {
              const active =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    active
                      ? "bg-indigo-600 text-white shadow-xs"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <Icon size={14} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <Link
            href="/dashboard"
            className="text-xs font-semibold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 flex items-center gap-1 shrink-0 ml-4"
          >
            <ArrowLeft size={13} /> Student Dashboard
          </Link>
        </div>

        {children}
      </div>
    </DashboardLayout>
  );
}

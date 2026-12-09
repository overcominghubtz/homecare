"use client";

import { COMPANY } from "@/lib/brand";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Menu,
  X,
  Search,
  Bell,
  Plus,
  ChevronDown,
  LogOut,
} from "@/components/icons";
import { Sidebar } from "./sidebar";
import { TopNav } from "./top-nav";
import { TableLabels } from "./table-labels";
import type { UserRole } from "@/lib/types";

const CREATE_LINKS = [
  { label: "New Patient", href: "/patients/new" },
  { label: "New Home Visit", href: "/home-visits/new" },
  { label: "New Booking", href: "/bookings/new" },
  { label: "New Invoice/Quotation", href: "/billing/new" },
  { label: "New Inventory Item", href: "/inventory/new" },
  { label: "New Staff Member", href: "/staff/new" },
];

/** Red bar at the very top of every page until the nurse checks in today. */
function AttendanceReminder({ shiftStart, lateNow }: { shiftStart: string; lateNow: boolean }) {
  return (
    <div
      role="alert"
      className="sticky top-0 z-30 m-3 mb-0 flex flex-col gap-3 rounded-xl border-2 border-red-300 bg-red-50 p-4 shadow-md sm:m-4 sm:mb-0 sm:flex-row sm:items-center sm:justify-between print:hidden"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 animate-pulse items-center justify-center rounded-full bg-red-600 text-lg text-white">
          ⏰
        </span>
        <div className="min-w-0">
          <p className="text-base font-bold text-red-800">You haven't checked in today</p>
          <p className="text-sm text-red-700">
            {lateNow
              ? `Your shift started at ${shiftStart}. When you reach the patient, tap "Check in" now (selfie + GPS).`
              : `Your shift starts at ${shiftStart}. When you reach the patient, tap "Check in" (selfie + GPS).`}{" "}
            Today's report can't be filled in before that.
          </p>
        </div>
      </div>
      <a
        href="/dashboard#mahudhurio"
        className="shrink-0 rounded-lg bg-red-600 px-4 py-2.5 text-center text-sm font-bold text-white shadow hover:bg-red-700"
      >
        Check in →
      </a>
    </div>
  );
}

export function DashboardShell({
  fullName,
  role,
  canBilling,
  canClinical,
  canPartTime,
  canMarketing = false,
  isChiefCo = false,
  accountTitle = null,
  pendingStaffCount,
  lowStockCount,
  outstandingCount,
  newBookingsCount,
  newStrategiesCount = 0,
  notificationCount,
  attendanceReminder = null,
  children,
}: {
  fullName: string;
  role: UserRole;
  canBilling: boolean;
  canClinical: boolean;
  canPartTime: boolean;
  canMarketing?: boolean;
  isChiefCo?: boolean;
  /** Set per account by the Admin, e.g. "C.E.O"; otherwise from the role. */
  accountTitle?: string | null;
  pendingStaffCount: number;
  lowStockCount: number;
  outstandingCount: number;
  newBookingsCount: number;
  newStrategiesCount?: number;
  notificationCount: number;
  attendanceReminder?: { shiftStart: string; lateNow: boolean } | null;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [search, setSearch] = useState("");

  const onSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      router.push(`/patients?search=${encodeURIComponent(search.trim())}`);
      setSidebarOpen(false);
    }
  };

  const onLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen flex-1 flex-col">
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 bg-gradient-to-r from-brand-blue-dark via-brand-blue-dark to-brand-blue px-4 text-white shadow-md shadow-brand-blue-dark/20 after:absolute after:inset-x-0 after:bottom-0 after:h-[3px] after:bg-gradient-to-r after:from-brand-orange after:via-brand-orange/70 after:to-transparent sm:px-6 print:hidden">
          <button
            type="button"
            className="text-white lg:hidden"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2.5"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={COMPANY.logoMark}
              alt=""
              className="h-14 w-14 rounded-full bg-white object-contain shadow-md ring-2 ring-white/40"
            />
            <span className="hidden leading-tight sm:block lg:hidden xl:block">
              <span className="font-display block text-[15px] font-bold">
                <span className="text-white">{COMPANY.name}</span>
              </span>
              <span className="block text-[10px] text-brand-orange">
                {role === "ADMIN"
                  ? COMPANY.tagline
                  : accountTitle
                    ? `${accountTitle} Portal`
                    : isChiefCo
                      ? "Chief C.O Portal"
                      : "Staff Portal"}
              </span>
            </span>
          </Link>

          <TopNav
            role={role}
            canBilling={canBilling}
            canClinical={canClinical}
            canPartTime={canPartTime}
            canMarketing={canMarketing}
            badges={{
              pendingStaff: pendingStaffCount,
              lowStock: lowStockCount,
              outstanding: outstandingCount,
              newBookings: newBookingsCount,
              newStrategies: newStrategiesCount,
            }}
          />

          <form
            onSubmit={onSearchSubmit}
            className="ml-auto hidden w-64 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 transition-colors focus-within:bg-white/20 xl:flex"
          >
            <Search className="h-4 w-4 text-blue-100" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search patients, staff, invoices..."
              className="w-full !bg-transparent text-sm !text-white !shadow-none outline-none placeholder:!text-blue-100/70"
            />
          </form>

          <div className="ml-auto flex items-center gap-2 sm:gap-3 xl:ml-0">
            <Link
              href={role === "ADMIN" ? "/dashboard" : "/dashboard#missed-visits"}
              className="relative rounded-xl p-2 text-blue-50 hover:bg-white/10"
              aria-label={
                notificationCount > 0
                  ? `Notifications: ${notificationCount} need attention`
                  : "Notifications"
              }
              title={
                role === "ADMIN"
                  ? "Notifications"
                  : notificationCount > 0
                    ? "You have missed visits"
                    : "No notifications"
              }
            >
              <Bell className="h-5 w-5" />
              {notificationCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold text-white">
                  {notificationCount > 9 ? "9+" : notificationCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setCreateOpen((v) => !v)}
                className="flex items-center gap-1 rounded-lg bg-brand-orange px-3 py-1.5 text-sm font-semibold text-brand-blue-dark shadow-sm transition-colors hover:bg-brand-orange-dark"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Create</span>
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {createOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setCreateOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-56 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 text-zinc-700 shadow-xl">
                    {CREATE_LINKS.filter((link) =>
                      // Admins add staff from Staff Management (with salary); the Chief C.O uses /staff/new.
                      link.href === "/staff/new"
                        ? role !== "ADMIN" && isChiefCo
                        : role === "ADMIN" ||
                        (isChiefCo && link.href === "/patients/new") ||
                        (link.href !== "/patients/new" &&
                          link.href !== "/bookings/new" &&
                          (link.href !== "/home-visits/new" || canClinical) &&
                          (link.href !== "/billing/new" || canBilling))
                    ).map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setCreateOpen(false)}
                        className="block px-4 py-2 text-sm text-zinc-700 hover:bg-brand-blue-light hover:text-brand-blue"
                      >
                        {link.label}
                      </Link>
                    ))}
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl px-2 py-1.5 hover:bg-white/10"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-sm font-bold text-brand-blue ring-2 ring-brand-orange">
                  {fullName.charAt(0).toUpperCase()}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block text-sm font-medium text-white">
                    {fullName}
                  </span>
                  <span className="block text-xs text-blue-100">
                    {accountTitle ??
                      (role === "ADMIN" ? "Super Administrator" : isChiefCo ? "Chief C.O" : "Staff")}
                  </span>
                </span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-blue-200 sm:block" />
              </button>
              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="absolute right-0 z-20 mt-2 w-44 overflow-hidden rounded-xl border border-zinc-200 bg-white py-1 shadow-xl">
                    <button
                      type="button"
                      onClick={onLogout}
                      className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Logout
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

      <div className="flex flex-1">
        {sidebarOpen && (
          <div
            className="fixed inset-0 top-16 z-40 bg-black/30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside
          className={`fixed top-16 bottom-0 left-0 z-50 flex w-64 flex-col border-r border-zinc-200 bg-white transition-transform duration-200 lg:hidden print:hidden ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <Sidebar
            role={role}
            canBilling={canBilling}
            canClinical={canClinical}
            canPartTime={canPartTime}
            canMarketing={canMarketing}
            pendingStaffCount={pendingStaffCount}
            lowStockCount={lowStockCount}
            outstandingCount={outstandingCount}
            newBookingsCount={newBookingsCount}
            newStrategiesCount={newStrategiesCount}
            onNavigate={() => setSidebarOpen(false)}
          />

          <div className="border-t border-zinc-200 p-3">
            <a
              href={`mailto:${COMPANY.email}`}
              className="flex items-center justify-center gap-2 rounded-lg bg-brand-blue px-3 py-2 text-sm font-medium text-white hover:bg-brand-blue-dark"
            >
              Need Help? Contact Support
            </a>
          </div>
        </aside>

        <main className="min-w-0 flex-1 print:bg-white">
          <div className="mx-auto flex w-full max-w-[1500px] flex-col">
            <TableLabels />
            {attendanceReminder && <AttendanceReminder {...attendanceReminder} />}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

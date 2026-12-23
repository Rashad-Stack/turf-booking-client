"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authHeaders } from "@/lib/auth";

const API = "";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  isBlocked: boolean;
  createdAt: string;
};

type Payment = {
  id: string;
  amount: number;
  status: string;
  createdAt: string;
  booking: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    totalPrice: number;
    status: string;
    turf: { id: string; name: string; area: string };
    player: { id: string; name: string; email: string };
  };
};

type Stats = {
  totalUsers: number;
  totalTurfs: number;
  totalBookings: number;
  totalRevenue: number;
  paidPayments: number;
};

type MeResponse = {
  user?: User;
};

type StatsResponse = {
  success?: boolean;
  stats?: Stats;
};

type UsersResponse = {
  success?: boolean;
  users?: User[];
};

type PaymentsResponse = {
  success?: boolean;
  payments?: Payment[];
};

type GenericResponse = {
  success?: boolean;
  message?: string;
};

export default function AdminDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const init = async () => {
      try {
        const res = await fetch(`${API}/api/auth/me`, {
          credentials: "include",
          headers: authHeaders(),
        });
        if (res.status === 401 || !res.ok) {
          if (!cancelled) router.push("/login");
          return;
        }
        const data = (await res.json()) as MeResponse;
        const u = data.user;
        if (!u) {
          if (!cancelled) router.push("/login");
          return;
        }
        if (u.role !== "ADMIN") {
          if (!cancelled) {
            router.push(
              u.role === "OWNER" ? "/dashboard/owner" : "/dashboard/player"
            );
          }
          return;
        }
        if (!cancelled) setUser(u);
      } catch {
        if (!cancelled) router.push("/login");
        return;
      }

      await fetchData();
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [API, router]);

  const fetchData = async () => {
    try {
      const [sRes, uRes, pRes] = await Promise.all([
        fetch(`${API}/api/admin/stats`, { credentials: "include", headers: authHeaders() }),
        fetch(`${API}/api/admin/users`, { credentials: "include", headers: authHeaders() }),
        fetch(`${API}/api/payments/admin`, { credentials: "include", headers: authHeaders() }),
      ]);
      if (!sRes.ok) {
        setError("Failed to load stats");
        setLoading(false);
        return;
      }
      if (!uRes.ok) {
        setError("Failed to load users");
        setLoading(false);
        return;
      }
      if (!pRes.ok) {
        setError("Failed to load payments");
        setLoading(false);
        return;
      }
      const sData = (await sRes.json()) as StatsResponse;
      const uData = (await uRes.json()) as UsersResponse;
      const pData = (await pRes.json()) as PaymentsResponse;
      setStats(sData.stats ?? null);
      setUsers(uData.users ?? []);
      setPayments(pData.payments ?? []);
      setLoading(false);
    } catch {
      setError("Failed to load data");
      setLoading(false);
    }
  };

  const statusColor = (status: string) => {
    switch (status) {
      case "PAID":
      case "APPROVED":
      case "COMPLETED":
        return "bg-green-100 text-green-700";
      case "PENDING":
        return "bg-yellow-100 text-yellow-700";
      case "CANCELLED":
        return "bg-red-100 text-red-700";
      default:
        return "bg-zinc-100 text-zinc-600";
    }
  };

  const handleRoleChange = async (id: string, role: string) => {
    try {
      const res = await fetch(`${API}/api/admin/users/${id}/role`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as GenericResponse;
        setError(data.message || "Failed to update role");
        return;
      }
      setError("");
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role");
    }
  };

  const handleBlock = async (id: string, isBlocked: boolean) => {
    try {
      const res = await fetch(`${API}/api/admin/users/${id}/block`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ isBlocked }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as GenericResponse;
        setError(data.message || "Failed to update block status");
        return;
      }
      setError("");
      await fetchUsers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update block status");
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await fetch(`${API}/api/admin/users`, {
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) {
        setError("Failed to load users");
        return;
      }
      const data = (await res.json()) as UsersResponse;
      setUsers(data.users ?? []);
    } catch {
      setError("Failed to load users");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <p className="text-zinc-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">Admin Dashboard</h1>
            <p className="text-sm text-zinc-500">Manage users, turfs, and payments</p>
          </div>
          <Link
            href="/"
            className="flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-700"
          >
            Browse turfs
          </Link>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Total Users</p>
            <p className="text-2xl font-bold text-zinc-900">
              {stats?.totalUsers ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Total Turfs</p>
            <p className="text-2xl font-bold text-zinc-900">
              {stats?.totalTurfs ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Total Bookings</p>
            <p className="text-2xl font-bold text-zinc-900">
              {stats?.totalBookings ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Total Revenue</p>
            <p className="text-2xl font-bold text-zinc-900">
              BDT {stats?.totalRevenue ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Paid Payments</p>
            <p className="text-2xl font-bold text-zinc-900">
              {stats?.paidPayments ?? 0}
            </p>
          </div>
        </div>

        {/* Users section */}
        <div className="mb-10">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Users</h2>
          <div className="bg-white rounded-lg border border-zinc-200 shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Role
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Joined
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 text-sm text-zinc-600">
                        {u.name}
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600">
                        {u.email}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                        >
                          <option value="PLAYER">Player</option>
                          <option value="OWNER">Owner</option>
                          <option value="ADMIN">Admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${
                            u.isBlocked
                              ? "bg-red-100 text-red-700"
                              : "bg-green-100 text-green-700"
                          }`}
                        >
                          {u.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleBlock(u.id, !u.isBlocked)}
                          className={`px-3 py-1 rounded-md text-xs font-medium ${
                            u.isBlocked
                              ? "bg-green-600 text-white hover:bg-green-700"
                              : "bg-red-600 text-white hover:bg-red-700"
                          }`}
                        >
                          {u.isBlocked ? "Unblock" : "Block"}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Payments section */}
        <div>
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Payments</h2>
          <div className="bg-white rounded-lg border border-zinc-200 shadow-sm overflow-hidden">
            <table className="w-full">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50">
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Player
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Turf
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Booking Date / Time
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Amount
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Payment Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Booking Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-zinc-500">
                      No payments found.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id} className="hover:bg-zinc-50">
                      <td className="px-4 py-3 text-sm text-zinc-600">
                        {p.booking.player.name} ({p.booking.player.email})
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600">
                        {p.booking.turf.name} ({p.booking.turf.area})
                      </td>
                      <td className="px-4 py-3 text-sm text-zinc-600">
                        {p.booking.date} {p.booking.startTime} - {p.booking.endTime}
                      </td>
                      <td className="px-4 py-3 text-sm font-medium text-zinc-900">
                        BDT {p.amount}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor(p.status)}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor(p.booking.status)}`}
                        >
                          {p.booking.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

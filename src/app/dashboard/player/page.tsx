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
};

type Payment = {
  id: string;
  amount: number;
  status: string;
} | null;

type Booking = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  status: string;
  turf: { id: string; name: string; area: string; imageUrl: string };
  payment: Payment;
};

type MeResponse = {
  user?: User;
};

type BookingsResponse = {
  success?: boolean;
  bookings?: Booking[];
};

export default function PlayerDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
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
        if (u.role !== "PLAYER" && u.role !== "ADMIN") {
          if (!cancelled) {
            router.push(u.role === "OWNER" ? "/dashboard/owner" : "/dashboard/admin");
          }
          return;
        }
        if (!cancelled) setUser(u);
      } catch {
        if (!cancelled) router.push("/login");
        return;
      }

      try {
        const res = await fetch(`${API}/api/bookings/mine`, {
          credentials: "include",
          headers: authHeaders(),
        });
        if (!res.ok) {
          if (!cancelled) setError("Failed to load bookings");
          if (!cancelled) setLoading(false);
          return;
        }
        const data = (await res.json()) as BookingsResponse;
        if (!cancelled) {
          setBookings(data.bookings ?? []);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setError("Failed to load bookings");
        if (!cancelled) setLoading(false);
      }
    };
    init();
    return () => {
      cancelled = true;
    };
  }, [API, router]);

  const totalBookings = bookings.length;
  const paidBookings = bookings.filter(
    (b) => b.status === "PAID" || b.status === "APPROVED" || b.status === "COMPLETED"
  ).length;
  const pendingPayment = bookings.filter((b) => b.status === "PENDING").length;
  const totalSpent = bookings.reduce((acc, b) => {
    if (b.payment && b.payment.status === "PAID") {
      return acc + b.totalPrice;
    }
    return acc;
  }, 0);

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

  const handlePayNow = async (bookingId: string) => {
    try {
      const res = await fetch(`${API}/api/payments/checkout/${bookingId}`, {
        method: "POST",
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setError(data.message || "Payment failed");
        return;
      }
      const data = (await res.json()) as { url?: string };
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Payment failed");
    }
  };

  const handleCancel = async (bookingId: string) => {
    if (!window.confirm("Are you sure you want to cancel this booking?")) {
      return;
    }
    try {
      const res = await fetch(`${API}/api/bookings/${bookingId}/cancel`, {
        method: "PATCH",
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        setError(data.message || "Failed to cancel booking");
        return;
      }
      setError("");
      await fetchBookings();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to cancel booking");
    }
  };

  const fetchBookings = async () => {
    try {
      const res = await fetch(`${API}/api/bookings/mine`, {
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) {
        setError("Failed to load bookings");
        return;
      }
      const data = (await res.json()) as BookingsResponse;
      setBookings(data.bookings ?? []);
    } catch {
      setError("Failed to load bookings");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <p className="text-zinc-500">Loading...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
        <div className="max-w-md text-center">
          <p className="text-red-600">{error}</p>
          <Link
            href="/login"
            className="mt-4 inline-block text-blue-600 hover:text-blue-700 underline"
          >
            Go to login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">My Bookings</h1>
            <p className="text-sm text-zinc-500">View and manage your turf bookings</p>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Total Bookings</p>
            <p className="text-2xl font-bold text-zinc-900">{totalBookings}</p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Paid Bookings</p>
            <p className="text-2xl font-bold text-zinc-900">{paidBookings}</p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Pending Payment</p>
            <p className="text-2xl font-bold text-zinc-900">{pendingPayment}</p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Total Spent</p>
            <p className="text-2xl font-bold text-zinc-900">BDT {totalSpent}</p>
          </div>
        </div>

        {bookings.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-zinc-500">No bookings yet</p>
            <Link
              href="/"
              className="mt-4 inline-block text-blue-600 hover:text-blue-700 underline"
            >
              Browse turfs
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full bg-white rounded-lg border border-zinc-200 shadow-sm">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Turf
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Area
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Date / Time
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Total
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Payment
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {bookings.map((booking) => (
                  <tr key={booking.id} className="hover:bg-zinc-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={booking.turf.imageUrl}
                          alt={booking.turf.name}
                          className="w-12 h-12 rounded object-cover"
                        />
                        <div>
                          <p className="text-sm font-medium text-zinc-900">
                            {booking.turf.name}
                          </p>
                          <p className="text-xs text-zinc-500">{booking.turf.area}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-600">{booking.turf.area}</td>
                    <td className="px-4 py-3 text-sm text-zinc-600">
                      {booking.date} {booking.startTime} - {booking.endTime}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-zinc-900">
                      BDT {booking.totalPrice}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-medium ${statusColor(booking.status)}`}
                      >
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-zinc-600">
                      {booking.payment ? booking.payment.status : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        {booking.status === "PENDING" && (
                          <>
                            <button
                              onClick={() => handlePayNow(booking.id)}
                              className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs hover:bg-blue-700 disabled:opacity-50"
                            >
                              Pay Now
                            </button>
                            <button
                              onClick={() => handleCancel(booking.id)}
                              className="px-3 py-1.5 rounded-md bg-red-600 text-white text-xs hover:bg-red-700 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {booking.status === "PAID" && (
                          <button
                            onClick={() => handleCancel(booking.id)}
                            className="px-3 py-1.5 rounded-md bg-red-600 text-white text-xs hover:bg-red-700 disabled:opacity-50"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

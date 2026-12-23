"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { authHeaders } from "@/lib/auth";

type Owner = {
  id: string;
  name: string;
  email: string;
};

type Turf = {
  id: string;
  name: string;
  description: string;
  area: string;
  address: string;
  sport: string;
  pricePerHour: number;
  imageUrl: string;
  owner: Owner;
};

function TurfPageContent() {
  const params = useParams();
  const API = "";

  const [id, setId] = useState<string>("");
  const [turf, setTurf] = useState<Turf | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("18:00");
  const [endTime, setEndTime] = useState("20:00");
  const [validationError, setValidationError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState("");
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  const today = new Date().toISOString().split("T")[0];

  const timeOptions: string[] = [];
  for (let h = 6; h <= 23; h++) {
    timeOptions.push(String(h).padStart(2, "0") + ":00");
  }

  useEffect(() => {
    const rawId = params.id;
    const resolvedId = Array.isArray(rawId) ? rawId[0] : rawId;
    if (typeof resolvedId === "string" && resolvedId) {
      setId(resolvedId);
    }
  }, [params.id]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    const fetchTurf = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await fetch(`${API}/api/turfs/${id}`, {
          credentials: "include",
          headers: authHeaders(),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            message?: string;
          };
          throw new Error(data.message || "Failed to load turf");
        }
        const data = (await res.json()) as { turf?: Turf };
        if (!cancelled) {
          setTurf(data.turf ?? null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load turf");
          setTurf(null);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchTurf();
    return () => {
      cancelled = true;
    };
  }, [id, API]);

  const startHour = parseInt(startTime.split(":")[0], 10);
  const endHour = parseInt(endTime.split(":")[0], 10);
  const hours = endHour - startHour;
  const total = hours > 0 && turf ? turf.pricePerHour * hours : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");
    setBookingError("");
    setBookingSuccess(null);

    if (!date) {
      setValidationError("Please choose a date.");
      return;
    }
    if (endHour <= startHour) {
      setValidationError("End time must be after start time.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/bookings`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ turfId: id, date, startTime, endTime }),
      });
      if (res.status === 401) {
        setBookingError("Please log in to book");
        return;
      }
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setBookingError(data.message || "Failed to create booking");
        return;
      }
      const data = (await res.json()) as { booking?: { id: string } };
      setBookingError("");
      setBookingSuccess(data.booking?.id ?? null);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Failed to create booking");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayNow = async () => {
    if (!bookingSuccess) return;
    try {
      const res = await fetch(`${API}/api/payments/checkout/${bookingSuccess}`, {
        method: "POST",
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as {
          message?: string;
        };
        setBookingError(data.message || "Failed to start payment");
        return;
      }
      const data = (await res.json()) as { url?: string };
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Failed to start payment");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50">
        <p className="text-zinc-500">Loading turf...</p>
      </div>
    );
  }

  if (error || !turf) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-zinc-50 p-4">
        <div className="max-w-md text-center">
          <p className="text-red-600">{error || "Failed to load turf"}</p>
          <Link
            href="/"
            className="mt-4 inline-block text-blue-600 hover:text-blue-700 underline"
          >
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 font-sans">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Link
          href="/"
          className="text-sm text-blue-600 hover:text-blue-700 mb-4 inline-block"
        >
          ← Back to home
        </Link>

        <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-sm mb-8">
          <img
            src={turf.imageUrl}
            alt={turf.name}
            className="w-full h-48 object-cover"
          />
          <div className="p-6">
            <h1 className="text-2xl font-bold text-zinc-900 mb-2">{turf.name}</h1>
            <p className="text-sm text-zinc-500 mb-1">
              {turf.area} + {turf.address}
            </p>
            <p className="text-zinc-600 mb-4">{turf.description}</p>
            <p className="text-sm text-zinc-500 mb-1">{turf.sport}</p>
            <p className="text-lg font-semibold text-zinc-900 mb-1">
              BDT {turf.pricePerHour}/hour
            </p>
            <p className="text-sm text-zinc-500">by {turf.owner.name}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Book this turf</h2>

          {validationError && (
            <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-sm">
              {validationError}
            </div>
          )}
          {bookingError && (
            <div className="mb-4 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-sm">
              {bookingError}
            </div>
          )}

          <form
            id="booking-form"
            onSubmit={handleSubmit}
            className="grid grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <div className="flex flex-col gap-2 sm:col-span-2">
              <label className="text-sm font-medium text-zinc-700">Date</label>
              <input
                type="date"
                required
                min={today}
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setBookingError("");
                }}
                className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              />
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-zinc-700">Start time</label>
              <select
                value={startTime}
                onChange={(e) => {
                  setStartTime(e.target.value);
                  setBookingError("");
                }}
                className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              >
                {timeOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-medium text-zinc-700">End time</label>
              <select
                value={endTime}
                onChange={(e) => {
                  setEndTime(e.target.value);
                  setBookingError("");
                }}
                className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              >
                {timeOptions.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3 flex flex-col gap-2">
              {hours > 0 && (
                <p className="text-sm font-medium text-zinc-900">
                  Total: BDT {total} for {hours} hour(s)
                </p>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="mt-2 px-4 py-2 rounded-md bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700"
              >
                {submitting ? "Booking..." : "Book Now"}
              </button>
            </div>
          </form>

          {bookingSuccess && (
            <div className="mt-4 p-3 rounded bg-green-50 border border-green-200 text-green-800 text-sm">
              Booking created! Status: PENDING
            </div>
          )}
          {bookingSuccess && (
            <button
              onClick={handlePayNow}
              className="mt-2 px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
            >
              Pay Now
            </button>
          )}
          {bookingSuccess && (
            <Link
              href="/dashboard/player"
              className="mt-2 inline-block text-sm text-blue-600 hover:text-blue-700 underline"
            >
              Go to my bookings
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TurfPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <TurfPageContent />
    </Suspense>
  );
}

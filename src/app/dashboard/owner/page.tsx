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

type Turf = {
  id: string;
  name: string;
  description: string;
  area: string;
  address: string;
  sport: string;
  pricePerHour: number;
  imageUrl: string;
  isActive: boolean;
};

type Booking = {
  id: string;
  date: string;
  startTime: string;
  endTime: string;
  totalPrice: number;
  status: string;
  turf: { id: string; name: string; area: string };
  player: { id: string; name: string; email: string };
  payment: { id: string; amount: number; status: string } | null;
};

type MeResponse = {
  user?: User;
};

type TurfsResponse = {
  success?: boolean;
  turfs?: Turf[];
};

type BookingsResponse = {
  success?: boolean;
  bookings?: Booking[];
};

type GenericResponse = {
  success?: boolean;
  message?: string;
};

export default function OwnerDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<User | null>(null);
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Create/edit form state
  const [editMode, setEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formName, setFormName] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formArea, setFormArea] = useState("");
  const [formAddress, setFormAddress] = useState("");
  const [formSport, setFormSport] = useState("Football");
  const [formPrice, setFormPrice] = useState("");
  const [formImageUrl, setFormImageUrl] = useState("");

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
        if (u.role === "PLAYER") {
          if (!cancelled) router.push("/dashboard/player");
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
      const [tRes, bRes] = await Promise.all([
        fetch(`${API}/api/turfs/mine/list`, { credentials: "include", headers: authHeaders() }),
        fetch(`${API}/api/bookings/owner`, { credentials: "include", headers: authHeaders() }),
      ]);
      if (!tRes.ok) {
        setError("Failed to load turfs");
        setLoading(false);
        return;
      }
      if (!bRes.ok) {
        setError("Failed to load bookings");
        setLoading(false);
        return;
      }
      const tData = (await tRes.json()) as TurfsResponse;
      const bData = (await bRes.json()) as BookingsResponse;
      setTurfs(tData.turfs ?? []);
      setBookings(bData.bookings ?? []);
      setLoading(false);
    } catch {
      setError("Failed to load data");
      setLoading(false);
    }
  };

  const totalTurfs = turfs.length;
  const totalBookings = bookings.length;
  const revenue = bookings.reduce((acc, b) => {
    if (b.payment && b.payment.status === "PAID") {
      return acc + b.totalPrice;
    }
    return acc;
  }, 0);
  const pendingBookings = bookings.filter((b) => b.status === "PENDING").length;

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

  const resetForm = () => {
    setEditMode(false);
    setEditingId(null);
    setFormName("");
    setFormDescription("");
    setFormArea("");
    setFormAddress("");
    setFormSport("Football");
    setFormPrice("");
    setFormImageUrl("");
  };

  const handleEdit = (turf: Turf) => {
    setEditMode(true);
    setEditingId(turf.id);
    setFormName(turf.name);
    setFormDescription(turf.description);
    setFormArea(turf.area);
    setFormAddress(turf.address);
    setFormSport(turf.sport);
    setFormPrice(String(turf.pricePerHour));
    setFormImageUrl(turf.imageUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!formName || formName.trim().length < 3) {
      setError("Name must be at least 3 characters.");
      return;
    }
    if (!formDescription || formDescription.trim().length < 10) {
      setError("Description must be at least 10 characters.");
      return;
    }
    if (!formArea || formArea.trim().length < 2) {
      setError("Area must be at least 2 characters.");
      return;
    }
    if (!formAddress || formAddress.trim().length < 5) {
      setError("Address must be at least 5 characters.");
      return;
    }
    const price = parseFloat(formPrice);
    if (!price || price <= 0) {
      setError("Price per hour must be a positive number.");
      return;
    }
    if (!formImageUrl || !formImageUrl.startsWith("http")) {
      setError("Image URL must start with http.");
      return;
    }

    try {
      if (editMode && editingId) {
        const res = await fetch(`${API}/api/turfs/${editingId}`, {
          method: "PATCH",
          credentials: "include",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            name: formName,
            description: formDescription,
            area: formArea,
            address: formAddress,
            sport: formSport,
            pricePerHour: price,
            imageUrl: formImageUrl,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as GenericResponse;
          setError(data.message || "Failed to update turf");
          return;
        }
      } else {
        const res = await fetch(`${API}/api/turfs`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({
            name: formName,
            description: formDescription,
            area: formArea,
            address: formAddress,
            sport: formSport,
            pricePerHour: price,
            imageUrl: formImageUrl,
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as GenericResponse;
          setError(data.message || "Failed to create turf");
          return;
        }
      }
      resetForm();
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this turf?")) {
      return;
    }
    try {
      const res = await fetch(`${API}/api/turfs/${id}`, {
        method: "DELETE",
        credentials: "include",
        headers: authHeaders(),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as GenericResponse;
        setError(data.message || "Failed to delete turf");
        return;
      }
      setError("");
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete turf");
    }
  };

  const handleStatusChange = async (bookingId: string, status: string) => {
    try {
      const res = await fetch(`${API}/api/bookings/${bookingId}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as GenericResponse;
        setError(data.message || `Failed to ${status.toLowerCase()} booking`);
        return;
      }
      setError("");
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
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
            <h1 className="text-2xl font-bold text-zinc-900">Owner Dashboard</h1>
            <p className="text-sm text-zinc-500">Manage your turfs and bookings</p>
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
            <p className="text-xs text-zinc-500 uppercase font-medium">My Turfs</p>
            <p className="text-2xl font-bold text-zinc-900">{totalTurfs}</p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Total Bookings</p>
            <p className="text-2xl font-bold text-zinc-900">{totalBookings}</p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Revenue</p>
            <p className="text-2xl font-bold text-zinc-900">BDT {revenue}</p>
          </div>
          <div className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm">
            <p className="text-xs text-zinc-500 uppercase font-medium">Pending Bookings</p>
            <p className="text-2xl font-bold text-zinc-900">{pendingBookings}</p>
          </div>
        </div>

        {/* My Turfs */}
        <div className="mb-10">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">My Turfs</h2>

          <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm mb-6">
            <h3 className="text-base font-semibold text-zinc-900 mb-4">
              {editMode ? "Edit Turf" : "Add Turf"}
            </h3>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-sm font-medium text-zinc-700">Name</label>
                <input
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="Turf name"
                />
              </div>
              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-sm font-medium text-zinc-700">Description</label>
                <input
                  type="text"
                  value={formDescription}
                  onChange={(e) => setFormDescription(e.target.value)}
                  className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="Description"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-zinc-700">Area</label>
                <input
                  type="text"
                  value={formArea}
                  onChange={(e) => setFormArea(e.target.value)}
                  className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="Area"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-zinc-700">Address</label>
                <input
                  type="text"
                  value={formAddress}
                  onChange={(e) => setFormAddress(e.target.value)}
                  className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="Address"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-zinc-700">Sport</label>
                <input
                  type="text"
                  value={formSport}
                  onChange={(e) => setFormSport(e.target.value)}
                  className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="Football"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-zinc-700">Price per hour (BDT)</label>
                <input
                  type="number"
                  value={formPrice}
                  onChange={(e) => setFormPrice(e.target.value)}
                  className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="0"
                />
              </div>
              <div className="sm:col-span-2 flex flex-col gap-2">
                <label className="text-sm font-medium text-zinc-700">Image URL</label>
                <input
                  type="text"
                  value={formImageUrl}
                  onChange={(e) => setFormImageUrl(e.target.value)}
                  className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="https://example.com/image.jpg"
                />
              </div>
              <div className="sm:col-span-2 flex items-center gap-3">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700"
                >
                  {editMode ? "Update Turf" : "Create Turf"}
                </button>
                {editMode && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="px-4 py-2 rounded-md border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </form>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {turfs.length === 0 ? (
              <p className="text-center text-zinc-500 py-8">No turfs yet.</p>
            ) : (
              turfs.map((turf) => (
                <div
                  key={turf.id}
                  className="bg-white rounded-lg border border-zinc-200 p-4 shadow-sm"
                >
                  <img
                    src={turf.imageUrl}
                    alt={turf.name}
                    className="w-full h-32 object-cover rounded mb-3"
                  />
                  <h3 className="text-base font-semibold text-zinc-900 mb-1">
                    {turf.name}
                  </h3>
                  <p className="text-sm text-zinc-500 mb-1">{turf.area}</p>
                  <p className="text-sm font-medium text-zinc-900 mb-2">
                    BDT {turf.pricePerHour}/hour
                  </p>
                  <span
                    className={`inline-block px-2 py-0.5 rounded text-xs font-medium mb-2 ${
                      turf.isActive
                        ? "bg-green-100 text-green-700"
                        : "bg-zinc-100 text-zinc-600"
                    }`}
                  >
                    {turf.isActive ? "Active" : "Inactive"}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleEdit(turf)}
                      className="flex-1 px-3 py-1.5 rounded-md border border-zinc-300 bg-white text-sm text-zinc-700 hover:bg-zinc-50"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(turf.id)}
                      className="flex-1 px-3 py-1.5 rounded-md border border-zinc-300 bg-white text-sm text-red-600 hover:bg-red-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bookings Received */}
        <div className="mb-10">
          <h2 className="text-lg font-bold text-zinc-900 mb-4">Bookings Received</h2>

          <div className="bg-white rounded-lg border border-zinc-200 p-6 shadow-sm">
            {bookings.length === 0 ? (
              <p className="text-center text-zinc-500 py-8">No bookings yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-zinc-200">
                      <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                        Turf
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-zinc-500 uppercase">
                        Player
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
                        <td className="px-4 py-3 text-sm text-zinc-600">
                          {booking.turf.name}
                        </td>
                        <td className="px-4 py-3 text-sm text-zinc-600">
                          {booking.player.name} ({booking.player.email})
                        </td>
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
                            {booking.status === "PAID" && (
                              <button
                                onClick={() =>
                                  handleStatusChange(booking.id, "APPROVED")
                                }
                                className="px-3 py-1.5 rounded-md bg-blue-600 text-white text-xs hover:bg-blue-700"
                              >
                                Approve
                              </button>
                            )}
                            {booking.status === "APPROVED" && (
                              <button
                                onClick={() =>
                                  handleStatusChange(booking.id, "COMPLETED")
                                }
                                className="px-3 py-1.5 rounded-md bg-green-600 text-white text-xs hover:bg-green-700"
                              >
                                Complete
                              </button>
                            )}
                            {(booking.status === "PENDING" ||
                              booking.status === "PAID") && (
                              <button
                                onClick={() =>
                                  handleStatusChange(booking.id, "CANCELLED")
                                }
                                className="px-3 py-1.5 rounded-md bg-red-600 text-white text-xs hover:bg-red-700"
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
      </div>
    </div>
  );
}

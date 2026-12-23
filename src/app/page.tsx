"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { authHeaders } from "@/lib/auth";

type Turf = {
  id: string;
  name: string;
  area: string;
  pricePerHour: number;
  imageUrl: string;
  owner: { id: string; name: string };
};

type Sort = "newest" | "priceAsc" | "priceDesc";

export default function Home() {
  const API = "";

  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchAreas = async () => {
      try {
        const res = await fetch(`${API}/api/turfs/areas`, {
          credentials: "include",
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error("Failed to load areas");
        const data = await res.json();
        if (!cancelled) setAreas(data.areas ?? data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load areas");
      }
    };
    fetchAreas();
    return () => {
      cancelled = true;
    };
  }, [API]);

  useEffect(() => {
    let cancelled = false;
    const fetchTurfs = async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          search,
          area: selectedArea,
          sort,
          page: String(page),
          limit: "6",
        });
        const res = await fetch(`${API}/api/turfs?${params}`, {
          credentials: "include",
          headers: authHeaders(),
        });
        if (!res.ok) throw new Error("Failed to load turfs");
        const data = await res.json();
        if (!cancelled) {
          setTurfs(data.turfs ?? data);
          setTotalPages(data.pagination?.totalPages ?? 1);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load turfs");
          setTurfs([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchTurfs();
    return () => {
      cancelled = true;
    };
  }, [API, search, selectedArea, sort, page]);

  const resetPage = () => setPage(1);

  return (
    <div className="min-h-screen bg-zinc-50 font-sans">
      <header className="bg-white border-b border-zinc-200 py-6 px-4">
        <h1 className="text-2xl font-bold text-zinc-900">Book a Turf in Dhaka</h1>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {error && (
          <div className="mb-6 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-8">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-zinc-700">Search</label>
            <input
              className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
              placeholder="Search turfs..."
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-zinc-700">Area</label>
            <select
              className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              value={selectedArea}
              onChange={(e) => {
                setSelectedArea(e.target.value);
                resetPage();
              }}
            >
              <option value="">All Areas</option>
              {areas.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label className="text-sm font-medium text-zinc-700">Sort</label>
            <select
              className="bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value as Sort);
                resetPage();
              }}
            >
              <option value="newest">Newest</option>
              <option value="priceAsc">Price low to high</option>
              <option value="priceDesc">Price high to low</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="text-center text-zinc-500">Loading turfs...</p>
        ) : turfs.length === 0 ? (
          <p className="text-center text-zinc-500">No turfs found. Try another search.</p>
        ) : (
          <>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {turfs.map((turf) => (
                <li key={turf.id} className="bg-white rounded-lg border border-zinc-200 overflow-hidden shadow-sm">
                  <img
                    src={turf.imageUrl}
                    alt={turf.name}
                    className="w-full h-40 object-cover"
                  />
                  <div className="p-4">
                    <h3 className="font-semibold text-zinc-900">{turf.name}</h3>
                    <p className="text-sm text-zinc-500">{turf.area}</p>
                    <p className="text-sm font-medium text-zinc-900 mt-1">
                      BDT {turf.pricePerHour}/hour
                    </p>
                    <p className="text-xs text-zinc-600 mt-1">by {turf.owner.name}</p>
                    <Link
                      href={`/turfs/${turf.id}`}
                      className="mt-3 block text-center text-sm font-medium text-blue-600 hover:text-blue-700 underline"
                    >
                      View & Book
                    </Link>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-8 flex items-center justify-between gap-2">
              <button
                disabled={page === 1 || loading}
                onClick={() => setPage((p) => p - 1)}
                className="px-4 py-2 rounded-md border border-zinc-300 bg-white text-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-zinc-50"
              >
                Previous
              </button>
              <span className="text-sm text-zinc-600">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
                className="px-4 py-2 rounded-md border border-zinc-300 bg-white text-zinc-700 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-zinc-50"
              >
                Next
              </button>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

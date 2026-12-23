"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { clearToken, authHeaders } from "@/lib/auth";

const API = "";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
};

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    let cancelled = false;
    const fetchMe = async () => {
      try {
        const res = await fetch(`${API}/api/auth/me`, {
          credentials: "include",
          headers: authHeaders(),
        });
        if (res.status === 401 || !res.ok) {
          if (!cancelled) setUser(null);
          return;
        }
        const data = await res.json();
        if (!cancelled) setUser(data.user ?? null);
      } catch {
        if (!cancelled) setUser(null);
      }
    };
    fetchMe();
    return () => {
      cancelled = true;
    };
  }, [API, pathname]);

  const handleLogout = async () => {
    try {
      await fetch(`${API}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: authHeaders(),
      });
    } catch {
      // ignore logout errors; still clear local state
    }
    clearToken();
    setUser(null);
    router.push("/login");
  };

  const dashboardHref = (role: string) => {
    if (role === "ADMIN") return "/dashboard/admin";
    if (role === "OWNER") return "/dashboard/owner";
    return "/dashboard/player";
  };

  const roleLabel = (role: string) => {
    if (role === "ADMIN") return "Admin";
    if (role === "OWNER") return "Owner";
    return "Player";
  };

  return (
    <header className="bg-white border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-zinc-900">TurfBook</span>
          </Link>
          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden sm:flex items-center gap-2">
                  <span className="text-sm font-medium text-zinc-900">
                    {user.name}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${
                      user.role === "ADMIN"
                        ? "bg-red-100 text-red-700"
                        : user.role === "OWNER"
                        ? "bg-blue-100 text-blue-700"
                        : "bg-green-100 text-green-700"
                    }`}
                  >
                    {roleLabel(user.role)}
                  </span>
                </div>
                <Link
                  href={dashboardHref(user.role)}
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Dashboard
                </Link>
                <button
                  onClick={handleLogout}
                  className="text-sm font-medium text-red-600 hover:text-red-700 hover:underline"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link
                  href="/login"
                  className="text-sm font-medium text-zinc-600 hover:text-zinc-800 hover:underline"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="text-sm font-medium text-blue-600 hover:text-blue-700 hover:underline"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

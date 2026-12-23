"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  GoogleLogin,
  GoogleOAuthProvider,
  CredentialResponse,
} from "@react-oauth/google";
import { saveToken } from "@/lib/auth";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const API = "";

type Role = "ADMIN" | "OWNER" | "PLAYER";

type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
};

type RegisterResponse = {
  success?: boolean;
  message?: string;
  user?: User;
  data?: { user?: User };
  token?: string;
};

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("PLAYER");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [googleError, setGoogleError] = useState("");

  const redirectByRole = (role: Role) => {
    if (role === "ADMIN") {
      router.push("/dashboard/admin");
    } else if (role === "OWNER") {
      router.push("/dashboard/owner");
    } else {
      router.push("/dashboard/player");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!name || name.trim().length < 2) {
      setError("Name must be at least 2 characters.");
      return;
    }
    if (!email || !email.includes("@")) {
      setError("Please enter a valid email.");
      return;
    }
    if (!password || password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API}/api/auth/register`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, role }),
      });
      const data = (await res.json().catch(() => ({}))) as RegisterResponse;
      console.log("EMAIL LOGIN STATUS", res.status, data.message);
      if (!res.ok) {
        setError(data.message || "Registration failed");
        return;
      }
      if (data.token) {
        saveToken(data.token);
      }
      const user = data.data?.user ?? data.user;
      if (user?.role) {
        redirectByRole(user.role);
      } else {
        setError("Registration succeeded but no user returned");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: CredentialResponse) => {
    setGoogleError("");
    try {
      const res = await fetch(`${API}/api/auth/google`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential: credentialResponse.credential ?? "" }),
      });
      const data = (await res.json().catch(() => ({}))) as RegisterResponse;
      console.log("GOOGLE LOGIN STATUS", res.status, data.message);
      if (!res.ok) {
        setGoogleError(data.message || "Google login failed");
        return;
      }
      if (data.token) {
        saveToken(data.token);
      }
      const user = data.data?.user ?? data.user;
      if (user?.role) {
        redirectByRole(user.role);
      }
    } catch (err) {
      setGoogleError(err instanceof Error ? err.message : "Google login failed");
    }
  };

  const handleGoogleError = () => {
    setGoogleError("Google login failed");
  };

  return (
    <GoogleOAuthProvider clientId={CLIENT_ID}>
      <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
        <div className="w-full max-w-md px-6 py-12">
          <div className="bg-white rounded-lg border border-zinc-200 p-8 shadow-sm">
            <h1 className="text-2xl font-bold text-zinc-900 mb-6">Create account</h1>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="Full name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-700 mb-1">
                  Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as Role)}
                  className="w-full bg-white text-zinc-900 border border-zinc-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-600 focus:border-green-600"
                >
                  <option value="PLAYER">Player</option>
                  <option value="OWNER">Turf Owner</option>
                </select>
              </div>
              {error && (
                <div className="p-3 rounded bg-red-50 border border-red-200 text-red-800 text-sm">
                  {error}
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full px-4 py-2 rounded-md bg-blue-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-blue-700"
              >
                {submitting ? "Creating account..." : "Create account"}
              </button>
            </form>

            <div className="mt-6 relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-zinc-200"></span>
              </div>
              <div className="relative flex justify-center text-xs uppercase font-medium text-zinc-500">
                <span className="bg-white px-2">or</span>
              </div>
            </div>

            <div className="mt-4 w-full">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={handleGoogleError}
                type="standard"
                text="signup_with"
                containerProps={{ className: "w-full" }}
              />
            </div>

            {googleError && (
              <div className="mt-4 p-3 rounded bg-red-50 border border-red-200 text-red-800 text-sm">
                {googleError}
              </div>
            )}

            <p className="mt-6 text-center text-sm text-zinc-600">
              Already have an account?{" "}
              <Link href="/login" className="text-blue-600 hover:text-blue-700 underline">
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </GoogleOAuthProvider>
  );
}

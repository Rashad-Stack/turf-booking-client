"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authHeaders } from "@/lib/auth";

const API = "";

function SuccessPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const sid = searchParams.get("session_id");
    setSessionId(sid);
    if (!sid) return;

    const verify = async () => {
      setVerifying(true);
      setError("");
      try {
        const res = await fetch(`${API}/api/payments/verify`, {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ sessionId: sid }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as {
            message?: string;
          };
          setError(data.message || "Verification failed");
          return;
        }
        const data = (await res.json()) as { paymentStatus?: string };
        setPaymentStatus(data.paymentStatus ?? null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Verification failed");
      } finally {
        setVerifying(false);
      }
    };
    verify();
  }, [searchParams, API]);

  if (verifying) {
    return <p className="text-zinc-500">Verifying payment...</p>;
  }

  if (!sessionId) {
    return <p className="text-red-600">Missing payment session</p>;
  }

  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  if (paymentStatus === "paid") {
    return (
      <p className="text-green-700 font-medium">
        Payment successful! Your booking is confirmed.
      </p>
    );
  }

  return (
    <p className="text-red-600">
      Payment not completed yet. Status: {paymentStatus}
    </p>
  );
}

// The success page never trusts the redirect alone; the server verifies
// the session with Stripe directly before marking the payment as paid.
export default function PaymentSuccessPage() {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
      <div className="w-full max-w-md px-6">
        <div className="bg-white rounded-lg border border-zinc-200 p-8 shadow-sm text-center">
          <Suspense fallback={<p className="text-zinc-500">Loading...</p>}>
            <SuccessPageInner />
          </Suspense>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              href="/dashboard/player"
              className="text-sm text-blue-600 hover:text-blue-700 underline"
            >
              Go to my bookings
            </Link>
            <Link
              href="/"
              className="text-sm text-blue-600 hover:text-blue-700 underline"
            >
              Browse turfs
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";

export default function PaymentCancelPage() {
  return (
    <div className="min-h-screen bg-zinc-50 flex items-center justify-center">
      <div className="w-full max-w-md px-6">
        <div className="bg-white rounded-lg border border-zinc-200 p-8 shadow-sm text-center">
          <h1 className="text-xl font-bold text-zinc-900 mb-2">
            Payment cancelled
          </h1>
          <p className="text-zinc-600 mb-6">
            Your booking is still pending. You can pay anytime from your
            dashboard.
          </p>
          <div className="flex flex-col gap-3">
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

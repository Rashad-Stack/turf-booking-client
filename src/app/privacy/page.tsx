import Link from "next/link";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-zinc-50 font-sans">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Privacy Policy</h1>

        <p className="text-gray-700 leading-relaxed mb-4">
          TurfBook is a demo turf booking application built for a Programming
          Hero assessment. This privacy policy explains what data we collect,
          how it is used, and your rights.
        </p>

        <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-2">
          1. Data We Collect
        </h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          When you create an account or sign in, we collect your name, email
          address, and role (player, turf owner, or admin). If you sign in with
          Google, we receive your name and email address from Google only. We
          also store your bookings (turf, date, time, total price, status) and
          payment records linked to your account.
        </p>

        <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-2">
          2. How We Use Your Data
        </h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          Your data is used to authenticate your account, manage your turf
          bookings, and process payments. Payments are handled through Stripe in
          test mode only — no real money is collected.
        </p>

        <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-2">
          3. Cookies
        </h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          We use one httpOnly JWT cookie to maintain your login session. This
          cookie is not accessible to JavaScript and is sent only over secure
          requests to our API.
        </p>

        <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-2">
          4. Data Sharing
        </h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          We do not sell or share your personal data with third parties. Stripe
          processes test-mode payments on our behalf and receives only the
          payment details necessary to complete a transaction.
        </p>

        <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-2">
          5. Demo / Assessment Project
        </h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          TurfBook is a demonstration project built for a Programming Hero
          assessment. It is not a production service. All payments are processed
          in Stripe test mode and no real money is involved. Do not use real
          personal or payment information.
        </p>

        <h2 className="text-xl font-semibold text-gray-900 mt-8 mb-2">
          6. Contact
        </h2>
        <p className="text-gray-700 leading-relaxed mb-4">
          If you have questions about this privacy policy, contact us at{" "}
          <a href="mailto:rashadstack@gmail.com" className="text-blue-600 hover:text-blue-700 underline">
            rashadstack@gmail.com
          </a>
          .
        </p>

        <nav className="mt-10 pt-6 border-t border-zinc-200">
          <Link
            href="/"
            className="text-sm text-blue-600 hover:text-blue-700"
          >
            ← Back to home
          </Link>
        </nav>
      </div>
    </div>
  );
}

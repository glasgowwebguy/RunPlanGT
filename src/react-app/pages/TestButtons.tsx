import { useState } from "react";
import { Link } from "react-router";
import { createPendingTestCoaches } from "@/utils/createPendingTestCoaches";

export default function TestButtons() {
  const [creatingCoaches, setCreatingCoaches] = useState(false);
  const [coachesCreated, setCoachesCreated] = useState(false);

  const handleCreateTestCoaches = async () => {
    setCreatingCoaches(true);
    try {
      await createPendingTestCoaches();
      setCoachesCreated(true);
      alert(
        "✅ Successfully created 3 pending test coaches!\n\nNow click the 'Admin Login (Test)' button to approve them."
      );
    } catch (error: any) {
      alert(`❌ Error creating test coaches: ${error.message}`);
    } finally {
      setCreatingCoaches(false);
    }
  };

  return (
    <div className="min-h-screen gradient-bg">
      <header className="flex items-center justify-between p-6">
        <Link
          to="/"
          className="text-white hover:text-orange-300 transition-colors"
        >
          ← Back to Home
        </Link>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-white to-orange-300 bg-clip-text text-transparent">
            Test & Development Tools
          </h1>
          <p className="text-xl text-secondary mb-12">
            Tools for testing coach features and admin functions
          </p>
        </div>

        <div className="card-gradient rounded-2xl p-8 space-y-6">
          <div className="space-y-4">
            <h2 className="text-2xl font-semibold mb-6">Coach Testing</h2>

            <Link
              to="/coach/signup"
              className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 px-6 py-4 rounded-lg text-white font-semibold transition-all text-lg"
            >
              🎓 Become a Coach
            </Link>

            <Link
              to="/coach/login"
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 px-6 py-4 rounded-lg text-white font-semibold transition-all text-lg"
            >
              🎓 Coach Login (Test)
            </Link>

            <button
              onClick={handleCreateTestCoaches}
              disabled={creatingCoaches || coachesCreated}
              className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 px-6 py-4 rounded-lg text-white font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed text-lg"
            >
              {coachesCreated
                ? "✅ Test Coaches Created!"
                : creatingCoaches
                ? "Creating..."
                : "🎓 Create Test Coaches"}
            </button>
          </div>

          <div className="border-t border-secondary pt-6 mt-6">
            <h2 className="text-2xl font-semibold mb-6">Admin Testing</h2>

            <Link
              to="/admin/pending-coaches"
              className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 px-6 py-4 rounded-lg text-white font-semibold transition-all text-lg"
            >
              🛡️ Admin Login (Test)
            </Link>
          </div>

          <div className="mt-8 p-4 bg-blue-900/30 border border-blue-500/30 rounded-lg">
            <h3 className="text-lg font-semibold mb-2 text-blue-300">
              📝 Testing Instructions
            </h3>
            <ol className="text-sm text-secondary space-y-2 list-decimal list-inside">
              <li>
                Click "Create Test Coaches" to add 3 pending coaches to the
                system
              </li>
              <li>
                Use "Admin Login (Test)" to access the admin panel (password: the
                VITE_ADMIN_PASSWORD value in .env.local)
              </li>
              <li>Review and approve/reject pending coaches</li>
              <li>Use "Coach Login (Test)" to access the coach dashboard</li>
              <li>
                Test coach features like accepting reviews, managing profile,
                etc.
              </li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}

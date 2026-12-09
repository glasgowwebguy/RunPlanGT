import { useState } from "react";
import { collection, getDocs, deleteDoc } from "firebase/firestore";
import { db } from "@/firebase";
import { Link } from "react-router";
import { ArrowLeft, Trash2, Loader2 } from "lucide-react";

export default function CleanupPage() {
  const [isDeleting, setIsDeleting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [total, setTotal] = useState(0);
  const [complete, setComplete] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const addLog = (message: string) => {
    setLogs((prev) => [...prev, message]);
  };

  const deleteAllPlans = async () => {
    if (
      !confirm(
        "Are you sure you want to delete ALL community plans? This cannot be undone!"
      )
    ) {
      return;
    }

    setIsDeleting(true);
    setComplete(false);
    setLogs([]);
    setProgress(0);
    addLog("🗑️ Starting cleanup process...\n");

    try {
      const querySnapshot = await getDocs(collection(db, "runningPlans"));
      const totalDocs = querySnapshot.size;
      setTotal(totalDocs);

      addLog(`Found ${totalDocs} plans to delete\n`);

      let deleted = 0;
      for (const doc of querySnapshot.docs) {
        await deleteDoc(doc.ref);
        deleted++;
        setProgress(deleted);
        addLog(`✓ Deleted plan ${deleted}/${totalDocs}`);

        // Small delay to avoid overwhelming Firestore
        await new Promise((resolve) => setTimeout(resolve, 50));
      }

      addLog("\n✅ Cleanup complete!");
      addLog(`   Successfully deleted: ${deleted} plans`);
      addLog("\n🎉 Database is now empty and ready for fresh seeding!");
      setComplete(true);
    } catch (error: any) {
      addLog(`❌ Fatal error during cleanup: ${error.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="min-h-screen gradient-bg">
      <header className="flex items-center justify-between p-6">
        <Link
          to="/"
          className="flex items-center gap-2 text-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Home</span>
        </Link>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="card-gradient rounded-2xl p-8">
          <h1 className="text-4xl font-bold mb-4">Database Cleanup</h1>
          <p className="text-secondary mb-6">
            Delete all community plans from the database. Use this to clear out
            old incorrect data before running the seed script.
          </p>

          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-lg">
            <p className="text-red-400 text-sm">
              ⚠️ <strong>Warning:</strong> This will permanently delete ALL
              community plans. This action cannot be undone!
            </p>
          </div>

          {!complete && !isDeleting && (
            <button
              onClick={deleteAllPlans}
              className="w-full bg-red-600 hover:bg-red-700 py-4 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2"
            >
              <Trash2 className="w-5 h-5" />
              Delete All Plans
            </button>
          )}

          {isDeleting && (
            <div className="w-full bg-red-600 py-4 rounded-xl font-semibold text-white flex items-center justify-center gap-2 opacity-50">
              <Loader2 className="w-5 h-5 animate-spin" />
              Deleting... {progress}/{total}
            </div>
          )}

          {complete && (
            <Link
              to="/seed"
              className="block w-full text-center bg-green-600 hover:bg-green-700 py-4 rounded-xl font-semibold text-white transition-all"
            >
              Go to Seed Page
            </Link>
          )}

          {logs.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xl font-semibold mb-3">Progress Log:</h2>
              <div className="bg-black/30 rounded-lg p-4 max-h-96 overflow-y-auto font-mono text-sm">
                {logs.map((log, i) => (
                  <div key={i} className="text-green-400 mb-1">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

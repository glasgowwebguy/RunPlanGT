import { useState } from "react";
import { collection, addDoc } from "firebase/firestore";
import { db } from "@/firebase";
import { Link } from "react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createPendingTestCoaches } from "@/utils/createPendingTestCoaches";

// Import all the seed data
import {
  planNames,
  authorNames,
  descriptions,
  getRandomUploadDate,
  getVoteCounts,
  getDownloadCount,
  generateMockPlanData,
} from "@/utils/seedData";

export default function SeedPage() {
  const [isSeeding, setIsSeeding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [complete, setComplete] = useState(false);
  const [coachLogs, setCoachLogs] = useState<string[]>([]);
  const [coachesCreated, setCoachesCreated] = useState(false);

  const addLog = (message: string) => {
    setLogs((prev) => [...prev, message]);
  };

  const addCoachLog = (message: string) => {
    setCoachLogs((prev) => [...prev, message]);
  };

  const seedTestCoaches = async () => {
    setCoachLogs([]);
    addCoachLog("🎓 Creating 3 pending test coaches...");

    try {
      await createPendingTestCoaches();
      addCoachLog("✅ Successfully created 3 pending coaches!");
      addCoachLog("📍 Go to Admin Panel to approve them");
      setCoachesCreated(true);
    } catch (error: any) {
      addCoachLog(`❌ Error: ${error.message}`);
    }
  };

  const seedPlans = async () => {
    setIsSeeding(true);
    setComplete(false);
    setLogs([]);
    addLog("🌱 Starting to seed 6 premium Scottish race plans...\n");

    try {
      let successCount = 0;
      let errorCount = 0;

      // Upload date from a week ago
      const weekAgo = new Date(
        Date.now() - 7 * 24 * 60 * 60 * 1000
      ).toISOString();

      // Define all 6 Scottish plans with specific configurations
      const scottishPlans = [
        {
          name: "West Highland Way Race Prep",
          author: "Sarah MacLeod",
          experienceLevel: "Advanced",
          description:
            "Comprehensive 26-week ultra training plan for the iconic 95-mile West Highland Way Race. Progressive build focusing on technical terrain, elevation gain, and long-distance endurance.",
          thumbsUp: 150,
          thumbsDown: 3,
          weeks: 26,
          trainingDays: 5,
        },
        {
          name: "Devil o' the Highlands Race Training",
          author: "Duncan MacKenzie",
          experienceLevel: "Elite",
          description:
            "Intensive 26-week ultra marathon program for the challenging Devil o' the Highlands. Emphasizes steep climbs, technical descents, and back-to-back long training runs.",
          thumbsUp: 142,
          thumbsDown: 4,
          weeks: 26,
          trainingDays: 6,
        },
        {
          name: "The Highland Fling Ultra Training",
          author: "Fiona Reid",
          experienceLevel: "Advanced",
          description:
            "Complete 26-week training schedule for the Highland Fling 53-mile ultra. Balanced approach combining road running, trail work, and specific hill training for race day success.",
          thumbsUp: 138,
          thumbsDown: 5,
          weeks: 26,
          trainingDays: 5,
        },
        {
          name: "Edinburgh Marathon Spring Build",
          author: "James Robertson",
          experienceLevel: "Intermediate",
          description:
            "Focused 12-week marathon training plan perfect for the Edinburgh Marathon. Time-efficient schedule balancing speed work with endurance building for a strong finish.",
          thumbsUp: 95,
          thumbsDown: 7,
          weeks: 12,
          trainingDays: 4,
        },
        {
          name: "Glasgow Half Marathon Training",
          author: "Emma Fraser",
          experienceLevel: "Intermediate",
          description:
            "Compact 10-week half marathon program designed for the Great Scottish Run. Ideal for busy runners seeking quality over quantity with strategic workout placement.",
          thumbsUp: 88,
          thumbsDown: 6,
          weeks: 10,
          trainingDays: 4,
        },
        {
          name: "Loch Ness Marathon Preparation",
          author: "Hamish Grant",
          experienceLevel: "Intermediate",
          description:
            "Progressive 16-week marathon training for the scenic Loch Ness Marathon. Incorporates varied terrain training and strategic long runs along the loch-side course.",
          thumbsUp: 92,
          thumbsDown: 8,
          weeks: 16,
          trainingDays: 5,
        },
      ];

      addLog(`\n🏴 Creating 6 premium Scottish race training plans...\n`);

      for (const scotPlan of scottishPlans) {
        try {
          const planData = generateMockPlanData(scotPlan.experienceLevel);

          // Override weeks count to match specification
          planData.weeks = Array(scotPlan.weeks)
            .fill(null)
            .map((_, weekIdx) => {
              const weekStart = new Date(
                Date.now() + weekIdx * 7 * 24 * 60 * 60 * 1000
              );
              const dayNames = [
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
                "Sunday",
              ];
              const workoutTypes = [
                "EasyRun",
                "TempoRun",
                "LongRun",
                "Intervals",
              ];
              const selectedDays = [
                "Tuesday",
                "Thursday",
                "Saturday",
                "Sunday",
              ].slice(0, scotPlan.trainingDays);

              const days = dayNames.map((dayName, dayIdx) => {
                const dayDate = new Date(
                  weekStart.getTime() + dayIdx * 24 * 60 * 60 * 1000
                );
                const isTrainingDay = selectedDays.includes(dayName);

                return {
                  date: dayDate.toISOString().split("T")[0],
                  dayName,
                  workout: isTrainingDay
                    ? {
                        id: `${weekIdx + 1}-${dayIdx}`,
                        type:
                          dayName === "Sunday"
                            ? "LongRun"
                            : workoutTypes[Math.floor(Math.random() * 3)],
                        customName: null,
                        distance:
                          dayName === "Sunday"
                            ? 10 + weekIdx * 0.5
                            : 5 + Math.floor(Math.random() * 5),
                        heartRateZone: "Zone2",
                        description: "Training run",
                        isDoubleDay: false,
                        workout2: null,
                      }
                    : null,
                };
              });

              return {
                weekNumber: weekIdx + 1,
                phase: weekIdx < scotPlan.weeks * 0.7 ? "Build" : "Peak",
                startDate: days[0].date,
                endDate: days[6].date,
                totalMiles: days.reduce(
                  (sum, d) => sum + (d.workout?.distance || 0),
                  0
                ),
                days,
              };
            });

          planData.trainingDays = scotPlan.trainingDays;

          const totalRuns = Math.floor(
            scotPlan.weeks * scotPlan.trainingDays * 0.85
          );

          const plan = {
            planName: scotPlan.name,
            authorName: scotPlan.author,
            experienceLevel: scotPlan.experienceLevel,
            description: scotPlan.description,
            uploadDate: weekAgo,
            thumbsUp: scotPlan.thumbsUp,
            thumbsDown: scotPlan.thumbsDown,
            downloads: scotPlan.thumbsUp * 2,
            weeks: scotPlan.weeks,
            preview: {
              week1: "LongRun, TempoRun, HillRepeats, EasyRun",
              totalRuns,
            },
            planData,
            uploaderId: `scottish_race_${successCount}`,
          };

          await addDoc(collection(db, "runningPlans"), plan);
          successCount++;
          setProgress(successCount);
          addLog(
            `✓ ${successCount}/6: ${plan.planName} (${plan.weeks} weeks, ${plan.thumbsUp} 👍)`
          );

          // Small delay
          await new Promise((resolve) => setTimeout(resolve, 200));
        } catch (error: any) {
          errorCount++;
          addLog(`❌ Error adding ${scotPlan.name}: ${error.message}`);
        }
      }

      addLog("\n✅ Seeding complete!");
      addLog(`   Successfully added: ${successCount} Scottish race plans`);
      if (errorCount > 0) {
        addLog(`   Failed: ${errorCount} plans`);
      }
      addLog(
        `\n🏴 Total in database: ${successCount} premium Scottish training plans`
      );
      addLog("\n🎉 Go to Community page to see all plans!");
      setComplete(true);
    } catch (error: any) {
      addLog(`❌ Fatal error during seeding: ${error.message}`);
    } finally {
      setIsSeeding(false);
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

      <main className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        {/* Test Coaches Section */}
        <div className="card-gradient rounded-2xl p-8">
          <h1 className="text-4xl font-bold mb-4">🎓 Create Test Coaches</h1>
          <p className="text-secondary mb-6">
            Create 3 pending coach applications to test the admin approval flow.
          </p>

          <button
            onClick={seedTestCoaches}
            disabled={coachesCreated}
            className="w-full bg-purple-600 hover:bg-purple-700 py-4 rounded-xl font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {coachesCreated ? "✅ Coaches Created" : "Create Test Coaches"}
          </button>

          {coachLogs.length > 0 && (
            <div className="mt-6">
              <h2 className="text-xl font-semibold mb-3">Log:</h2>
              <div className="bg-black/30 rounded-lg p-4 font-mono text-sm">
                {coachLogs.map((log, i) => (
                  <div key={i} className="text-green-400 mb-1">
                    {log}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Community Plans Section */}
        <div className="card-gradient rounded-2xl p-8">
          <h1 className="text-4xl font-bold mb-4">Seed Community Plans</h1>
          <p className="text-secondary mb-6">
            Click the button below to populate your database with 99 sample
            running plans. This will give you a total of 100 plans (including
            the one you already uploaded).
          </p>

          <div className="mb-6 p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-lg">
            <p className="text-yellow-400 text-sm">
              ⚠️ <strong>Important:</strong> Only run this once! Running it
              multiple times will create duplicate plans.
            </p>
          </div>

          {!complete && (
            <button
              onClick={seedPlans}
              disabled={isSeeding}
              className="w-full accent hover:accent-hover py-4 rounded-xl font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isSeeding ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Seeding... {progress}/99
                </>
              ) : (
                "Start Seeding"
              )}
            </button>
          )}

          {complete && (
            <Link
              to="/community"
              className="block w-full text-center bg-green-600 hover:bg-green-700 py-4 rounded-xl font-semibold text-white transition-all"
            >
              View Community Plans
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

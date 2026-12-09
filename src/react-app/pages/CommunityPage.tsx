import { useState, useEffect } from "react";
import {
  Upload,
  ThumbsUp,
  ThumbsDown,
  Download,
  TrendingUp,
  Clock,
  ArrowLeft,
  X,
  Shield,
  Info,
  Users,
} from "lucide-react";
import { Link } from "react-router";
import {
  collection,
  addDoc,
  query,
  orderBy,
  limit,
  onSnapshot,
  updateDoc,
  doc,
  deleteDoc,
  getDocs,
  where,
  Timestamp,
} from "firebase/firestore";
import { signInAnonymously } from "firebase/auth";
import { db, auth } from "@/firebase";
import ThemeSelector from "@/react-app/components/ThemeSelector";

interface CommunityPlan {
  id: string;
  planName: string;
  authorName: string;
  experienceLevel: "Beginner" | "Intermediate" | "Advanced" | "Elite";
  description: string;
  uploadDate: string;
  thumbsUp: number;
  thumbsDown: number;
  downloads: number;
  weeks: number;
  preview: {
    week1: string;
    totalRuns: number;
  };
  planData: any;
  uploaderId: string;
}

type SortMode = "hot" | "recent" | "downloads";

export default function CommunityPage() {
  const [plans, setPlans] = useState<CommunityPlan[]>([]);
  const [sortMode, setSortMode] = useState<SortMode>("hot");
  const [loading, setLoading] = useState(true);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    planName: "",
    authorName: "",
    experienceLevel: "Intermediate" as CommunityPlan["experienceLevel"],
    description: "",
  });
  const [hasUploaded, setHasUploaded] = useState(false);
  const [votedPlans, setVotedPlans] = useState<{
    [key: string]: "up" | "down";
  }>({});
  const [userId, setUserId] = useState<string>("");
  const [showInfoBanner, setShowInfoBanner] = useState(true);

  // Initialize anonymous auth
  useEffect(() => {
    const initAuth = async () => {
      try {
        const result = await signInAnonymously(auth);
        setUserId(result.user.uid);

        // Check if user has uploaded before
        const uploadCheck = localStorage.getItem("runplan_has_uploaded");
        if (uploadCheck === "true") {
          setHasUploaded(true);
        }

        // Load voted plans from localStorage
        const savedVotes = localStorage.getItem("runplan_voted_plans");
        if (savedVotes) {
          setVotedPlans(JSON.parse(savedVotes));
        }
      } catch (error) {
        console.error("Auth error:", error);
      }
    };
    initAuth();
  }, []);

  // Fetch plans once on load (not real-time to avoid performance issues with many plans)
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const q = query(collection(db, "runningPlans"), limit(200));
        const snapshot = await getDocs(q);

        const plansData: CommunityPlan[] = [];
        snapshot.forEach((doc) => {
          plansData.push({ id: doc.id, ...doc.data() } as CommunityPlan);
        });

        setPlans(plansData);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching plans:", error);
        setLoading(false);
      }
    };

    fetchPlans();
  }, []);

  // Sort plans based on selected mode
  const sortedPlans = [...plans].sort((a, b) => {
    if (sortMode === "hot") {
      // Hot algorithm: score / age factor
      const getHotScore = (plan: CommunityPlan) => {
        const score = plan.thumbsUp - plan.thumbsDown;
        const ageInDays =
          (Date.now() - new Date(plan.uploadDate).getTime()) /
          (1000 * 60 * 60 * 24);
        const ageFactor = Math.pow(ageInDays + 2, 1.5);
        return score / ageFactor;
      };
      return getHotScore(b) - getHotScore(a);
    } else if (sortMode === "recent") {
      return (
        new Date(b.uploadDate).getTime() - new Date(a.uploadDate).getTime()
      );
    } else {
      // downloads
      return b.downloads - a.downloads;
    }
  });

  // Handle file selection
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === "application/json") {
      setUploadFile(file);
    } else {
      alert("Please select a valid JSON file");
    }
  };

  // Content validation - check for inappropriate language
  const containsInappropriateContent = (text: string): boolean => {
    const inappropriateWords = [
      "fuck",
      "fucked",
      "fucking",
      "fucker",
      "fck",
      "f*ck",
      "shit",
      "shite",
      "sh1t",
      "s*it",
      "ass",
      "arse",
      "asshole",
      "bitch",
      "b1tch",
      "biatch",
      "dick",
      "d1ck",
      "cock",
      "pussy",
      "puss",
      "cunt",
      "sex",
      "sexx",
      "porn",
      "porno",
      "p0rn",
      "xxx",
      "nude",
      "nudes",
      "naked",
      "viagra",
      "cialis",
      "penis",
      "pen1s",
      "vagina",
      "anal",
      "oral",
      "hentai",
      "sexy",
      "horny",
      "slut",
      "whore",
      "bastard",
      "damn",
      "damned",
      "hell",
      "piss",
      "wank",
    ];

    const lowerText = text.toLowerCase().replace(/[^a-z0-9\s]/gi, "");

    // Check for exact word matches and common leetspeak variations
    for (const word of inappropriateWords) {
      const regex = new RegExp(`\\b${word}\\b`, "i");
      if (regex.test(lowerText)) {
        return true;
      }
      // Also check without word boundaries for partial matches in compound words
      if (lowerText.includes(word)) {
        return true;
      }
    }

    return false;
  };

  // Validate plan structure
  const validatePlanStructure = (
    planData: any
  ): { valid: boolean; error?: string } => {
    // Check for required top-level fields
    if (!planData.weeks || !Array.isArray(planData.weeks)) {
      return { valid: false, error: "Plan must contain a 'weeks' array" };
    }

    if (planData.weeks.length === 0) {
      return { valid: false, error: "Plan must have at least one week" };
    }

    // Check each week has required structure
    for (let i = 0; i < planData.weeks.length; i++) {
      const week = planData.weeks[i];

      if (!week.days || !Array.isArray(week.days)) {
        return {
          valid: false,
          error: `Week ${i + 1} must contain a 'days' array`,
        };
      }

      if (week.days.length !== 7) {
        return {
          valid: false,
          error: `Week ${i + 1} must have exactly 7 days`,
        };
      }

      // Check each day has required fields
      for (const day of week.days) {
        if (!day.date || !day.dayName) {
          return {
            valid: false,
            error: `Invalid day structure in week ${i + 1}`,
          };
        }
      }
    }

    return { valid: true };
  };

  // Handle plan upload
  const handleUpload = async () => {
    if (!uploadFile || !userId) return;

    // Validate form
    if (
      !formData.planName.trim() ||
      !formData.authorName.trim() ||
      !formData.description.trim()
    ) {
      alert("Please fill in all fields");
      return;
    }

    if (formData.description.length > 200) {
      alert("Description must be 200 characters or less");
      return;
    }

    // Check for inappropriate content in text fields
    if (
      containsInappropriateContent(formData.planName) ||
      containsInappropriateContent(formData.authorName) ||
      containsInappropriateContent(formData.description)
    ) {
      alert(
        "⚠️ Your submission contains inappropriate language. Please remove any offensive content and try again."
      );
      return;
    }

    try {
      setLoading(true);

      // Read and parse the JSON file
      const fileContent = await uploadFile.text();
      let planData;

      try {
        planData = JSON.parse(fileContent);
      } catch (parseError) {
        alert(
          "❌ Invalid JSON file. Please ensure your plan was exported correctly from RunPlan."
        );
        setLoading(false);
        return;
      }

      // Validate plan structure
      const validation = validatePlanStructure(planData);
      if (!validation.valid) {
        alert(
          `❌ Invalid plan format: ${validation.error}\n\nPlease try recreating your plan in RunPlan and exporting it again.`
        );
        setLoading(false);
        return;
      }

      // Check if plan has been customized (not a fresh generated or template plan)
      // Count workouts with custom names or meaningful descriptions
      let customizedWorkouts = 0;
      let totalWorkouts = 0;

      planData.weeks.forEach((week: any) => {
        week.days.forEach((day: any) => {
          if (day.workout) {
            totalWorkouts++;
            // Check if workout has custom name
            if (
              day.workout.customName !== null &&
              day.workout.customName.trim() !== ""
            ) {
              customizedWorkouts++;
            }
            // OR check if has meaningful description (not generic or empty)
            else if (
              day.workout.description &&
              day.workout.description.trim() !== "" &&
              day.workout.description !== "Training run" &&
              day.workout.description !== "Long run at easy pace" &&
              day.workout.description.length > 20 // Require substantial description
            ) {
              customizedWorkouts++;
            }
          }
        });
      });

      // Require at least 10% of workouts to be customized
      const customizationRatio =
        totalWorkouts > 0 ? customizedWorkouts / totalWorkouts : 0;

      if (customizationRatio < 0.1) {
        alert(
          `⚠️ This appears to be an unmodified template or generated plan.\n\nYou must customize your plan before sharing:\n• Add custom workout names to at least 10% of workouts\n• OR add detailed descriptions (20+ characters) to workouts\n• Personalize the training to reflect your unique approach\n\nCurrently customized: ${customizedWorkouts} of ${totalWorkouts} workouts (${Math.round(
            customizationRatio * 100
          )}%)\n\nThis ensures the community gets valuable, unique training plans!`
        );
        setLoading(false);
        return;
      }

      // Check for duplicate plans by comparing plan structure
      const planFingerprint = JSON.stringify({
        weeks: planData.weeks.length,
        totalRuns: planData.weeks.reduce(
          (sum: number, week: any) =>
            sum + week.days.filter((d: any) => d.workout !== null).length,
          0
        ),
        // Create a simple hash of workout types
        workoutPattern: planData.weeks
          .slice(0, 3)
          .map((w: any) =>
            w.days.map((d: any) => d.workout?.type || "rest").join("")
          )
          .join("|"),
      });

      // Check existing plans for duplicates
      const isDuplicate = plans.some((existingPlan) => {
        const existingFingerprint = JSON.stringify({
          weeks: existingPlan.weeks,
          totalRuns: existingPlan.preview.totalRuns,
          workoutPattern: existingPlan.planData.weeks
            .slice(0, 3)
            .map((w: any) =>
              w.days.map((d: any) => d.workout?.type || "rest").join("")
            )
            .join("|"),
        });
        return planFingerprint === existingFingerprint;
      });

      if (isDuplicate) {
        alert(
          `⚠️ A very similar plan already exists in the community.\n\nPlease make your plan more unique by:\n• Adding custom workouts\n• Modifying distances or intensities\n• Personalizing the training approach\n\nThis helps keep the community diverse and valuable!`
        );
        setLoading(false);
        return;
      }

      // Extract preview data
      const totalRuns = planData.weeks.reduce((sum: number, week: any) => {
        return (
          sum + week.days.filter((day: any) => day.workout !== null).length
        );
      }, 0);

      const week1Workouts = planData.weeks[0]?.days
        .filter((day: any) => day.workout !== null)
        .map((day: any) => day.workout.type)
        .join(", ");

      // Create the document
      await addDoc(collection(db, "runningPlans"), {
        planName: formData.planName.trim(),
        authorName: formData.authorName.trim(),
        experienceLevel: formData.experienceLevel,
        description: formData.description.trim(),
        uploadDate: new Date().toISOString(),
        thumbsUp: 0,
        thumbsDown: 0,
        downloads: 0,
        weeks: planData.weeks.length,
        preview: {
          week1: week1Workouts || "Custom workouts",
          totalRuns,
        },
        planData,
        uploaderId: userId,
      });

      // Mark user as having uploaded
      setHasUploaded(true);
      localStorage.setItem("runplan_has_uploaded", "true");

      // Check if we need to clean up old plans
      await checkAndCleanupPlans();

      // Reset form and close modal
      setShowUploadModal(false);
      setUploadFile(null);
      setFormData({
        planName: "",
        authorName: "",
        experienceLevel: "Intermediate",
        description: "",
      });

      alert("Plan uploaded successfully! You can now vote on other plans.");
    } catch (error) {
      console.error("Upload error:", error);
      alert("Error uploading plan. Please ensure it's a valid JSON file.");
    } finally {
      setLoading(false);
    }
  };

  // Cleanup old plans when limit is reached
  const checkAndCleanupPlans = async () => {
    try {
      const q = query(collection(db, "runningPlans"));
      const snapshot = await getDocs(q);

      if (snapshot.size >= 200) {
        const allPlans: Array<CommunityPlan & { docRef: any }> = [];
        snapshot.forEach((doc) => {
          allPlans.push({
            id: doc.id,
            docRef: doc.ref,
            ...doc.data(),
          } as CommunityPlan & { docRef: any });
        });

        // Filter plans that can be deleted (not protected)
        const deletablePlans = allPlans.filter((plan) => {
          const ageInDays =
            (Date.now() - new Date(plan.uploadDate).getTime()) /
            (1000 * 60 * 60 * 24);
          return ageInDays >= 7 && plan.downloads < 100;
        });

        // Sort by score (lowest first) and delete excess
        deletablePlans.sort(
          (a, b) => a.thumbsUp - a.thumbsDown - (b.thumbsUp - b.thumbsDown)
        );

        const toDelete = deletablePlans.slice(0, snapshot.size - 199);

        for (const plan of toDelete) {
          await deleteDoc(plan.docRef);
        }
      }
    } catch (error) {
      console.error("Cleanup error:", error);
    }
  };

  // Handle voting
  const handleVote = async (planId: string, voteType: "up" | "down") => {
    if (!hasUploaded) {
      alert("Upload a plan first to unlock voting!");
      return;
    }

    if (votedPlans[planId]) {
      alert("You've already voted on this plan");
      return;
    }

    try {
      const planRef = doc(db, "runningPlans", planId);
      const plan = plans.find((p) => p.id === planId);
      if (!plan) return;

      await updateDoc(planRef, {
        [voteType === "up" ? "thumbsUp" : "thumbsDown"]:
          voteType === "up" ? plan.thumbsUp + 1 : plan.thumbsDown + 1,
      });

      // Save vote to localStorage
      const newVotes = { ...votedPlans, [planId]: voteType };
      setVotedPlans(newVotes);
      localStorage.setItem("runplan_voted_plans", JSON.stringify(newVotes));
    } catch (error) {
      console.error("Vote error:", error);
      alert("Error submitting vote");
    }
  };

  // Handle download
  const handleDownload = async (plan: CommunityPlan) => {
    try {
      // Increment download counter
      const planRef = doc(db, "runningPlans", plan.id);
      await updateDoc(planRef, {
        downloads: plan.downloads + 1,
      });

      // Ensure the plan data is properly formatted for import
      // The planData should already be in the correct format from upload or seed
      // But we'll ensure it has all necessary fields
      const downloadData = {
        ...plan.planData,
        // Ensure these top-level fields exist
        id: plan.planData.id || Date.now().toString(),
        name: plan.planData.name || plan.planName,
        createdAt: plan.planData.createdAt || new Date().toISOString(),
      };

      const dataStr = JSON.stringify(downloadData, null, 2);
      const blob = new Blob([dataStr], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${plan.planName.replace(/\s+/g, "-")}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
    }
  };

  // Get experience level badge color
  const getExperienceBadgeColor = (level: string) => {
    switch (level) {
      case "Beginner":
        return "bg-green-600";
      case "Intermediate":
        return "bg-blue-600";
      case "Advanced":
        return "bg-orange-600";
      case "Elite":
        return "bg-red-600";
      default:
        return "bg-gray-600";
    }
  };

  // Check if plan is protected
  const isProtected = (plan: CommunityPlan) => {
    const ageInDays =
      (Date.now() - new Date(plan.uploadDate).getTime()) /
      (1000 * 60 * 60 * 24);
    return ageInDays < 7 || plan.downloads >= 100;
  };

  // Get days since upload
  const getDaysSince = (uploadDate: string) => {
    const days = Math.floor(
      (Date.now() - new Date(uploadDate).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (days === 0) return "Today";
    if (days === 1) return "1 day ago";
    return `${days} days ago`;
  };

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="flex items-center justify-between p-6">
        <Link
          to="/"
          className="flex items-center gap-2 text-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Back to Home</span>
        </Link>
        <ThemeSelector />
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Title and Info */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-white to-orange-300 bg-clip-text text-transparent">
            Community Training Plans
          </h1>
          <p className="text-secondary text-lg mb-6">
            Share your training plans and discover what works for other runners
          </p>

          {/* Plan Count */}
          <div className="flex items-center justify-center gap-2 text-secondary mb-6">
            <Users className="w-5 h-5" />
            <span>{plans.length} / 200 community plans</span>
          </div>
        </div>

        {/* Info Banner */}
        {showInfoBanner && (
          <div className="card-gradient rounded-2xl p-6 mb-6 border-2 border-blue-500/30">
            <div className="flex items-start gap-4">
              <Info className="w-6 h-6 text-blue-400 flex-shrink-0 mt-1" />
              <div className="flex-1">
                <h3 className="text-lg font-semibold mb-2 text-blue-400">
                  How It Works
                </h3>
                <ul className="text-sm text-secondary space-y-1 list-disc list-inside">
                  <li>Upload your training plan to unlock voting privileges</li>
                  <li>
                    Vote on plans you like (thumbs up) or dislike (thumbs down)
                  </li>
                  <li>
                    Plans less than 7 days old are protected from deletion
                  </li>
                  <li>Plans with 100+ downloads are protected from deletion</li>
                  <li>
                    Maximum 200 plans - lowest scoring unprotected plans removed
                    first
                  </li>
                </ul>
              </div>
              <button
                onClick={() => setShowInfoBanner(false)}
                className="text-secondary hover:text-primary"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8">
          {/* Sort Buttons */}
          <div className="flex gap-2">
            <button
              onClick={() => setSortMode("hot")}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                sortMode === "hot"
                  ? "accent text-white"
                  : "card-gradient text-secondary hover:text-primary"
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              Hot
            </button>
            <button
              onClick={() => setSortMode("recent")}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                sortMode === "recent"
                  ? "accent text-white"
                  : "card-gradient text-secondary hover:text-primary"
              }`}
            >
              <Clock className="w-4 h-4" />
              Recent
            </button>
            <button
              onClick={() => setSortMode("downloads")}
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-all ${
                sortMode === "downloads"
                  ? "accent text-white"
                  : "card-gradient text-secondary hover:text-primary"
              }`}
            >
              <Download className="w-4 h-4" />
              Most Downloaded
            </button>
          </div>

          <div className="flex gap-2">
            {/* Refresh Button */}
            <button
              onClick={() => window.location.reload()}
              className="flex items-center gap-2 card-gradient hover:bg-white/10 px-6 py-3 rounded-xl font-semibold text-white transition-all"
              title="Refresh plans"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                />
              </svg>
              Refresh
            </button>

            {/* Upload Button */}
            <button
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 px-6 py-3 rounded-xl font-semibold text-white transition-all glow"
            >
              <Upload className="w-5 h-5" />
              Upload Plan
            </button>
          </div>
        </div>

        {/* Contributor Status */}
        {!hasUploaded && (
          <div className="card-gradient rounded-2xl p-4 mb-6 border-2 border-yellow-500/30">
            <p className="text-center text-yellow-400">
              ⚠️ Upload a plan to unlock voting privileges
            </p>
          </div>
        )}

        {/* Plans Grid */}
        {loading ? (
          <div className="text-center text-secondary py-20">
            <p className="text-xl">Loading plans...</p>
          </div>
        ) : sortedPlans.length === 0 ? (
          <div className="text-center text-secondary py-20">
            <p className="text-xl">No plans yet. Be the first to share!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sortedPlans.map((plan, index) => {
              const netScore = plan.thumbsUp - plan.thumbsDown;
              const hasVoted = !!votedPlans[plan.id];
              const isTop3 = sortMode === "hot" && index < 3;

              return (
                <div
                  key={plan.id}
                  className={`card-gradient rounded-2xl p-6 relative transition-all ${
                    isTop3 ? "ring-2 ring-yellow-500 glow" : ""
                  }`}
                >
                  {/* Top 3 Badge */}
                  {isTop3 && (
                    <div className="absolute -top-3 -left-3 bg-yellow-500 text-black font-bold w-10 h-10 rounded-full flex items-center justify-center text-lg">
                      {index + 1}
                    </div>
                  )}

                  {/* Protected Badge */}
                  {isProtected(plan) && (
                    <div className="absolute top-2 right-2 flex items-center gap-1 bg-blue-600 text-white text-xs px-2 py-1 rounded-full">
                      <Shield className="w-3 h-3" />
                      Protected
                    </div>
                  )}

                  {/* Plan Name */}
                  <h3 className="font-bold text-xl mb-2 mt-2">
                    {plan.planName}
                  </h3>

                  {/* Author */}
                  <p className="text-secondary text-sm mb-3">
                    by {plan.authorName}
                  </p>

                  {/* Experience Level Badge */}
                  <div className="mb-4">
                    <span
                      className={`${getExperienceBadgeColor(
                        plan.experienceLevel
                      )} text-white text-xs px-3 py-1 rounded-full`}
                    >
                      {plan.experienceLevel}
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-secondary text-sm mb-4 line-clamp-3">
                    {plan.description}
                  </p>

                  {/* Training Details */}
                  <div className="text-sm text-secondary mb-4 space-y-1 bg-black/20 rounded-lg p-3">
                    <div>📅 {plan.weeks} weeks</div>
                    <div>🏃 {plan.preview.totalRuns} total runs</div>
                    <div className="truncate">
                      📝 Week 1: {plan.preview.week1}
                    </div>
                  </div>

                  {/* Stats Row */}
                  <div className="flex items-center justify-between text-sm text-secondary mb-4 pb-4 border-b border-custom">
                    <div className="flex items-center gap-4">
                      <span
                        className={
                          netScore > 0
                            ? "text-green-500"
                            : netScore < 0
                            ? "text-red-500"
                            : ""
                        }
                      >
                        Score: {netScore > 0 ? "+" : ""}
                        {netScore}
                      </span>
                      <span>👍 {plan.thumbsUp}</span>
                      <span>👎 {plan.thumbsDown}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Download className="w-4 h-4" />
                      {plan.downloads}
                    </div>
                  </div>

                  {/* Upload Time */}
                  <p className="text-xs text-secondary mb-4">
                    {getDaysSince(plan.uploadDate)}
                  </p>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleVote(plan.id, "up")}
                      disabled={!hasUploaded || hasVoted}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-semibold transition-all ${
                        hasVoted && votedPlans[plan.id] === "up"
                          ? "bg-green-600 text-white"
                          : !hasUploaded || hasVoted
                          ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                          : "bg-green-600/20 text-green-400 hover:bg-green-600 hover:text-white"
                      }`}
                    >
                      <ThumbsUp className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleVote(plan.id, "down")}
                      disabled={!hasUploaded || hasVoted}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg font-semibold transition-all ${
                        hasVoted && votedPlans[plan.id] === "down"
                          ? "bg-red-600 text-white"
                          : !hasUploaded || hasVoted
                          ? "bg-gray-600 text-gray-400 cursor-not-allowed"
                          : "bg-red-600/20 text-red-400 hover:bg-red-600 hover:text-white"
                      }`}
                    >
                      <ThumbsDown className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDownload(plan)}
                      className="flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 py-2 rounded-lg font-semibold text-white transition-all"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="card-gradient rounded-2xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-3xl font-bold">Upload Training Plan</h2>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadFile(null);
                }}
                className="text-secondary hover:text-primary"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            {/* File Input */}
            <div className="mb-6">
              <label className="block text-sm font-semibold mb-2">
                Select JSON File *
              </label>
              <input
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                className="w-full p-3 rounded-lg bg-black/30 border border-custom text-primary file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-accent file:text-white hover:file:bg-accent-hover"
              />
              {uploadFile && (
                <p className="text-sm text-green-400 mt-2">
                  ✓ {uploadFile.name} selected
                </p>
              )}
            </div>

            {uploadFile && (
              <>
                {/* Plan Name */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold mb-2">
                    Plan Name *
                  </label>
                  <input
                    type="text"
                    value={formData.planName}
                    onChange={(e) =>
                      setFormData({ ...formData, planName: e.target.value })
                    }
                    placeholder="e.g., Highland Fling Ultra"
                    className="w-full p-3 rounded-lg bg-black/30 border border-custom text-primary placeholder:text-secondary"
                    maxLength={100}
                  />
                </div>

                {/* Author Name */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold mb-2">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    value={formData.authorName}
                    onChange={(e) =>
                      setFormData({ ...formData, authorName: e.target.value })
                    }
                    placeholder="e.g., Joe Bloggs"
                    className="w-full p-3 rounded-lg bg-black/30 border border-custom text-primary placeholder:text-secondary"
                    maxLength={50}
                  />
                </div>

                {/* Experience Level */}
                <div className="mb-4">
                  <label className="block text-sm font-semibold mb-2">
                    Experience Level *
                  </label>
                  <select
                    value={formData.experienceLevel}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        experienceLevel: e.target
                          .value as CommunityPlan["experienceLevel"],
                      })
                    }
                    className="w-full p-3 rounded-lg bg-black/30 border border-custom text-primary"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                    <option value="Elite">Elite</option>
                  </select>
                </div>

                {/* Description */}
                <div className="mb-6">
                  <label className="block text-sm font-semibold mb-2">
                    Short Description * (200 char max)
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    placeholder="Brief overview of your training plan..."
                    className="w-full p-3 rounded-lg bg-black/30 border border-custom text-primary placeholder:text-secondary resize-none"
                    rows={4}
                    maxLength={200}
                  />
                  <p className="text-xs text-secondary mt-1">
                    {formData.description.length} / 200 characters
                  </p>
                </div>

                {/* Submit Button */}
                <button
                  onClick={handleUpload}
                  disabled={loading}
                  className="w-full accent hover:accent-hover py-3 rounded-xl font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? "Uploading..." : "Upload Plan"}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

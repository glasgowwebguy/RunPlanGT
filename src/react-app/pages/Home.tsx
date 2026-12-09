import {
  Calendar,
  Target,
  Download,
  Plus,
  BookOpen,
  Trash2,
  ExternalLink,
  Coffee,
  Upload,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { format, parseISO } from "date-fns";
import ThemeSelector from "@/react-app/components/ThemeSelector";
import FeatureCard from "@/react-app/components/FeatureCard";
import { useTrainingPlan } from "@/react-app/hooks/useTrainingPlan";
import { importAllPlans } from "@/react-app/utils/planBackupUtils";

export default function Home() {
  const {
    trainingPlan,
    trainingPlans,
    setCurrentPlan,
    deletePlan,
    canCreateNewPlan,
    importPlans,
    regenerateFiveKPlans,
  } = useTrainingPlan();

  const handleDeletePlan = (
    planId: string,
    planName: string,
    event: React.MouseEvent
  ) => {
    event.preventDefault();
    event.stopPropagation();

    if (
      window.confirm(
        `Are you sure you want to delete "${planName}"? This action cannot be undone.`
      )
    ) {
      deletePlan(planId);
    }
  };

  const handleImportPlans = async () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const plans = await importAllPlans(file);
        if (plans) {
          importPlans(plans);
          alert(`Successfully imported ${plans.length} plan(s)!`);
        }
      } catch (error: any) {
        alert(`Error importing plan(s): ${error.message}`);
      }
    };
    input.click();
  };

  // One-time regeneration for existing 5K plans to apply latest template logic
  // Uses localStorage flag to avoid repeating
  useEffect(() => {
    const ran = localStorage.getItem("ultraflow-regen-5k-v1");
    if (!ran) {
      regenerateFiveKPlans();
      localStorage.setItem("ultraflow-regen-5k-v1", "true");
    }
  }, [regenerateFiveKPlans]);

  return (
    <div className="min-h-screen gradient-bg">
      {/* Header */}
      <header className="flex items-center justify-end p-6">
        <ThemeSelector />
      </header>

      {/* Hero Section */}
      <main className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-20">
          <div className="flex justify-center mb-6">
            <img
              src="/img/RunPlan.png"
              alt="RunPlan Logo"
              className="w-24 h-24 rounded-2xl"
            />
          </div>
          <h1 className="text-6xl font-bold mb-8 bg-gradient-to-r from-white to-orange-300 bg-clip-text text-transparent">
            RunPlan
          </h1>
          <p className="text-xl text-secondary max-w-3xl mx-auto mb-12 leading-relaxed">
            Create personalized running plans for 5K to 100 miles or build your
            own from scratch. Fully customizable schedules you can save to
            calendar, export as PDF/CSV, or save as a file and share with
            coaches or running friends.
          </p>
          {/* Current Plan or Create New Plan */}
          <div className="flex flex-col items-center gap-4 mb-6">
            {trainingPlan ? (
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/plan"
                  className="inline-flex items-center gap-3 bg-green-600 hover:bg-green-700 px-8 py-4 rounded-2xl text-lg font-semibold text-white transition-all duration-300 glow"
                >
                  <BookOpen className="w-6 h-6" />
                  View Current Plan
                </Link>
                {canCreateNewPlan() ? (
                  <>
                    <Link
                      to="/create"
                      className="inline-flex items-center gap-3 accent px-8 py-4 rounded-2xl text-lg font-semibold text-white hover:accent-hover transition-all duration-300"
                    >
                      <Plus className="w-6 h-6" />
                      Create New Plan
                    </Link>
                    <button
                      onClick={handleImportPlans}
                      className="inline-flex items-center gap-3 bg-blue-600 hover:bg-blue-700 px-8 py-4 rounded-2xl text-lg font-semibold text-white transition-all duration-300"
                    >
                      <Upload className="w-6 h-6" />
                      Import Plan
                    </button>
                    <Link
                      to="/community"
                      className="inline-flex items-center gap-3 bg-purple-600 hover:bg-purple-700 px-8 py-4 rounded-2xl text-lg font-semibold text-white transition-all duration-300 glow"
                    >
                      <Users className="w-6 h-6" />
                      Community Plans
                    </Link>
                  </>
                ) : (
                  <button
                    disabled
                    className="inline-flex items-center gap-3 bg-gray-500 px-8 py-4 rounded-2xl text-lg font-semibold text-white cursor-not-allowed opacity-50"
                    title="Maximum of 4 plans reached. Delete a plan to create a new one."
                  >
                    <Plus className="w-6 h-6" />
                    Create New Plan
                  </button>
                )}
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-4">
                <Link
                  to="/create"
                  className="inline-flex items-center gap-3 accent px-8 py-4 rounded-2xl text-lg font-semibold text-white hover:accent-hover transition-all duration-300 glow"
                >
                  <Plus className="w-6 h-6" />
                  Create Training Plan
                </Link>
                <button
                  onClick={handleImportPlans}
                  className="inline-flex items-center gap-3 bg-blue-600 hover:bg-blue-700 px-8 py-4 rounded-2xl text-lg font-semibold text-white transition-all duration-300"
                >
                  <Upload className="w-6 h-6" />
                  Import Plan
                </button>
                <Link
                  to="/community"
                  className="inline-flex items-center gap-3 bg-purple-600 hover:bg-purple-700 px-8 py-4 rounded-2xl text-lg font-semibold text-white transition-all duration-300 glow"
                >
                  <Users className="w-6 h-6" />
                  Community Plans
                </Link>
              </div>
            )}
          </div>

          {/* Multiple Plans Display */}
          {trainingPlans.length > 0 && (
            <div className="mb-12">
              <h3 className="text-2xl font-bold mb-6">Your Training Plans</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
                {trainingPlans.map((plan) => {
                  const isCurrentPlan = trainingPlan?.id === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`card-gradient rounded-2xl p-6 cursor-pointer hover:glow transition-all duration-300 relative ${
                        isCurrentPlan ? "ring-2 ring-green-500" : ""
                      }`}
                      onClick={() => setCurrentPlan(plan.id)}
                    >
                      {/* Delete Button */}
                      <button
                        onClick={(e) => handleDeletePlan(plan.id, plan.name, e)}
                        className="absolute top-2 right-2 p-2 hover:bg-red-500 hover:text-white rounded-lg transition-colors"
                        title="Delete Plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>

                      {/* Current Plan Badge */}
                      {isCurrentPlan && (
                        <div className="absolute top-2 left-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full">
                          Current
                        </div>
                      )}

                      <div className="mt-2">
                        <h4 className="font-semibold text-lg mb-2 truncate">
                          {plan.name}
                        </h4>
                        <div className="text-sm text-secondary space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3 h-3" />
                            {format(parseISO(plan.raceDate), "MMM d, yyyy")}
                          </div>
                          <div>{plan.raceDistance}</div>
                          <div>Max HR: {plan.maxHeartRate} bpm</div>
                          <div>{plan.experienceLevel}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Add New Plan Card (if less than 4 plans) */}
                {trainingPlans.length < 4 && (
                  <Link
                    to="/create"
                    className="card-gradient rounded-2xl p-6 flex flex-col items-center justify-center hover:glow transition-all duration-300 border-2 border-dashed border-secondary"
                  >
                    <Plus className="w-12 h-12 text-secondary mb-3" />
                    <span className="text-secondary font-medium">
                      Create New Plan
                    </span>
                  </Link>
                )}
              </div>

              {trainingPlans.length >= 4 && (
                <p className="text-sm text-secondary mt-4">
                  You have reached the maximum of 4 plans. Please delete an
                  existing plan to create a new one.
                </p>
              )}
            </div>
          )}

          <p className="text-sm text-secondary">
            Plans are generated instantly and can be downloaded as PDF, CSV or
            shareable file
          </p>
        </div>

        {/* Features */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <FeatureCard
            icon={Target}
            title="Personalized Plans"
            description="Tailored 26-week training schedules based on your current fitness level and race goals."
          />
          <FeatureCard
            icon={Calendar}
            title="Race Week Preparation"
            description="Taper with rest days to ensure you're fully recovered for race day."
          />

          <FeatureCard
            icon={Download}
            title="Export Options"
            description="Download your training plan as a detailed PDF or CSV file for easy tracking and sharing."
          />
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-custom bg-secondary/30 py-12">
        <div className="max-w-4xl mx-auto px-6 text-center space-y-6">
          <div className="card-gradient rounded-2xl p-8">
            <h3 className="text-xl font-semibold mb-4">About RunPlan</h3>
            <p className="text-secondary mb-6 leading-relaxed">
              RunPlan is a flexible running planner built by a runner, for
              runners. Generate personalized training plans for any race
              distance, customize workouts, add cross-training, and export to
              calendar, PDF, or CSV.
              <br />
              <br />
              <strong>RunPlan is completely free to use.</strong> Optionally,
              you can submit your plan for review by a professional running
              coach who can provide expert feedback and personalized
              modifications.
              <br />
              <br />
              Connect your Strava account for automatic activity tracking and
              adaptive training recommendations based on your actual
              performance.
              <br />
              <br />
              Donations are welcome to support ongoing development and keep
              RunPlan free for the running community. ☕
            </p>
            <br />
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a
                href="https://www.paypal.com/donate/?hosted_button_id=JJQ3HSZGHS42J"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-yellow-600 hover:bg-yellow-700 px-6 py-3 rounded-xl text-white font-medium transition-colors"
              >
                <Coffee className="w-4 h-4" />
                Buy Me a Coffee
              </a>

              <a
                href="https://github.com/glasgowwebguy/RunPlanGT"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 bg-gray-700 hover:bg-gray-800 px-6 py-3 rounded-xl text-white font-medium transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
                GitHub
              </a>
            </div>
          </div>

          <div className="card-gradient rounded-2xl p-6 border-2 border-yellow-500/30">
            <h4 className="text-lg font-semibold mb-3 text-yellow-400">
              ⚠️ Disclaimer
            </h4>
            <p className="text-sm text-secondary leading-relaxed">
              This training plan is for guidance only and does not account for
              individual health, fitness, or environmental factors. Running
              carries inherent risks, and you assume full responsibility for
              your safety and training decisions. Consult a medical or fitness
              professional if you have any concerns before starting.
            </p>
          </div>

          <div className="flex items-center justify-center gap-6 text-sm">
            <Link
              to="/privacy"
              className="text-secondary hover:text-primary transition-colors underline"
            >
              Privacy Policy
            </Link>
            <span className="text-secondary/50">•</span>
            <Link
              to="/terms"
              className="text-secondary hover:text-primary transition-colors underline"
            >
              Terms of Use
            </Link>
          </div>

          <p className="text-xs text-secondary/70">
            © {new Date().getFullYear()} RunPlan. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

import { useState } from "react";
import { X } from "lucide-react";
import { Elements } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";
import CoachSelectionStep from "./CoachSelectionStep";
import ReviewDetailsStep from "./ReviewDetailsStep";
import ConfirmationStep from "./ConfirmationStep";

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY);

export default function CoachReviewModal({ trainingPlan, onClose }) {
  const [step, setStep] = useState(1);
  const [selectedCoach, setSelectedCoach] = useState(null);

  const handleCoachSelect = (coach) => {
    setSelectedCoach(coach);
    setStep(2);
  };

  const handlePaymentSuccess = () => {
    setStep(3);
  };

  const handleBack = () => {
    if (step === 2) {
      setStep(1);
      setSelectedCoach(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-xl border border-slate-700 max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-slate-800 border-b border-slate-700 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-white">Get Coach Review</h2>
            <p className="text-slate-400 text-sm">
              {step === 1 && "Select an expert coach"}
              {step === 2 && `Reviewing with ${selectedCoach?.name}`}
              {step === 3 && "Review request submitted"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Progress Indicator */}
        <div className="px-6 py-4 bg-slate-900">
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-2 flex-1 rounded-full transition-all ${
                  s <= step
                    ? "bg-gradient-to-r from-purple-600 to-pink-600"
                    : "bg-slate-700"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {step === 1 && (
            <CoachSelectionStep onSelectCoach={handleCoachSelect} />
          )}

          {step === 2 && selectedCoach && (
            <Elements stripe={stripePromise}>
              <ReviewDetailsStep
                coach={selectedCoach}
                trainingPlan={trainingPlan}
                onBack={handleBack}
                onSuccess={handlePaymentSuccess}
              />
            </Elements>
          )}

          {step === 3 && (
            <ConfirmationStep coach={selectedCoach} onClose={onClose} />
          )}
        </div>
      </div>
    </div>
  );
}

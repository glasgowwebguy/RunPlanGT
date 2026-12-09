import { useState } from "react";
import { MessageSquare } from "lucide-react";
import CoachReviewModal from "./CoachReviewModal";

export default function CoachReviewButton({ trainingPlan }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!trainingPlan) return null;

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white rounded-lg font-semibold shadow-lg transition-all"
        title="Get your training plan reviewed by an expert coach"
      >
        <MessageSquare className="w-5 h-5" />
        Get Coach Review
      </button>

      {isModalOpen && (
        <CoachReviewModal
          trainingPlan={trainingPlan}
          onClose={() => setIsModalOpen(false)}
        />
      )}
    </>
  );
}

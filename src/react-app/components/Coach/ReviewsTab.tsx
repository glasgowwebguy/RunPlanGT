import { useState, useEffect } from "react";
import {
  Clock,
  CheckCircle,
  Download,
  FileText,
  AlertCircle,
  Loader2,
} from "lucide-react";
import ReviewDetailModal from "./ReviewDetailModal";
import { getApiUrl } from "../../utils/apiConfig";

interface ReviewsTabProps {
  coachData: any;
  onRefresh: () => void;
}

export default function ReviewsTab({ coachData, onRefresh }: ReviewsTabProps) {
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReview, setSelectedReview] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    loadReviews();
  }, [coachData]);

  const loadReviews = async () => {
    try {
      console.log("🔍 Loading reviews for coach:", coachData.id);

      const response = await fetch(
        getApiUrl(`/api/coach/reviews?coachId=${coachData.id}`)
      );

      if (!response.ok) {
        console.error(
          "❌ API Response not OK:",
          response.status,
          response.statusText
        );
        throw new Error("Failed to load reviews");
      }

      const data = await response.json();
      console.log("✅ Reviews fetched from API:", data);
      console.log("📈 Total reviews:", data.length);

      if (data.length > 0) {
        console.log("📝 First review:", data[0]);
        console.log("🔑 First review coachId:", data[0].coachId);
        console.log("🎯 Status:", data[0].status);
      }

      setReviews(data);
      setLoading(false);
    } catch (error) {
      console.error("Error loading reviews:", error);
      setLoading(false);
    }
  };

  const handleSubmitReview = (review: any) => {
    setSelectedReview(review);
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
    setSelectedReview(null);
    loadReviews();
    onRefresh();
  };

  const downloadPlanJSON = (review: any) => {
    const planData = JSON.parse(review.planData);
    const blob = new Blob([JSON.stringify(planData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${review.runnerName.replace(/\s+/g, "-")}-training-plan.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const pendingReviews = reviews.filter(
    (r) =>
      r.status === "pending_review" ||
      r.status === "pending_payment" ||
      r.status === "pending"
  );
  const completedReviews = reviews.filter((r) => r.status === "completed");

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
      </div>
    );
  }

  return (
    <div>
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <Clock className="w-5 h-5 text-yellow-400" />
            <h3 className="text-slate-400 text-sm font-medium">Pending</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            {pendingReviews.length}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <CheckCircle className="w-5 h-5 text-green-400" />
            <h3 className="text-slate-400 text-sm font-medium">Completed</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            {completedReviews.length}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-5 h-5 text-purple-400" />
            <h3 className="text-slate-400 text-sm font-medium">
              Average Rating
            </h3>
          </div>
          <p className="text-3xl font-bold text-white">
            {coachData.rating ? coachData.rating.toFixed(1) : "N/A"}
          </p>
        </div>
      </div>

      {/* Pending Reviews */}
      {pendingReviews.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-bold text-white mb-4">Pending Reviews</h2>
          <div className="space-y-4">
            {pendingReviews.map((review) => {
              const planSummary = review.planSummary || {};
              return (
                <div
                  key={review.id}
                  className="bg-slate-900 border border-slate-700 rounded-lg p-6 hover:border-slate-600 transition-colors"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">
                        {planSummary.name || "Training Plan Review"}
                      </h3>
                      <p className="text-slate-400 text-sm">
                        Runner: {review.runnerName} ({review.runnerEmail})
                      </p>
                    </div>
                    <span className="bg-yellow-900 text-yellow-300 px-3 py-1 rounded-full text-sm font-medium">
                      Pending
                    </span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                    <div>
                      <p className="text-slate-500 text-sm">Distance</p>
                      <p className="text-white font-medium">
                        {planSummary.distance || "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-sm">Race Date</p>
                      <p className="text-white font-medium">
                        {planSummary.raceDate
                          ? new Date(planSummary.raceDate).toLocaleDateString(
                              "en-GB"
                            )
                          : "N/A"}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-sm">Duration</p>
                      <p className="text-white font-medium">
                        {planSummary.duration || 0} weeks
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-sm">Experience</p>
                      <p className="text-white font-medium">
                        {planSummary.experienceLevel || "N/A"}
                      </p>
                    </div>
                  </div>

                  {review.questions && (
                    <div className="mb-4">
                      <p className="text-slate-500 text-sm mb-1">
                        Runner's Questions:
                      </p>
                      <p className="text-slate-300 text-sm bg-slate-800 rounded p-3">
                        {review.questions}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-3 pt-4 border-t border-slate-700">
                    <button
                      onClick={() => downloadPlanJSON(review)}
                      className="flex items-center gap-2 bg-slate-700 hover:bg-slate-600 text-white px-4 py-2 rounded-lg font-medium transition-all"
                    >
                      <Download className="w-4 h-4" />
                      Download Plan
                    </button>
                    <button
                      onClick={() => handleSubmitReview(review)}
                      className="flex items-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white px-4 py-2 rounded-lg font-medium transition-all"
                    >
                      <FileText className="w-4 h-4" />
                      Submit Review
                    </button>
                    <div className="ml-auto text-right">
                      <p className="text-slate-500 text-sm">Your Earnings</p>
                      <p className="text-white font-bold">
                        £{(review.price * 0.9).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* No Pending Reviews */}
      {pendingReviews.length === 0 && (
        <div className="bg-slate-900 border border-slate-700 rounded-lg p-12 text-center mb-8">
          <AlertCircle className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-white mb-2">
            No Pending Reviews
          </h3>
          <p className="text-slate-400">
            You're all caught up! New review requests will appear here.
          </p>
        </div>
      )}

      {/* Completed Reviews */}
      {completedReviews.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-white mb-4">
            Recent Completed Reviews
          </h2>
          <div className="space-y-4">
            {completedReviews.slice(0, 5).map((review) => {
              const planSummary = review.planSummary || {};
              return (
                <div
                  key={review.id}
                  className="bg-slate-900 border border-slate-700 rounded-lg p-6"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-1">
                        {planSummary.name || "Training Plan Review"}
                      </h3>
                      <p className="text-slate-400 text-sm mb-2">
                        Runner: {review.runnerName}
                      </p>
                      <p className="text-slate-500 text-sm">
                        Completed:{" "}
                        {new Date(review.submittedAt).toLocaleDateString(
                          "en-GB"
                        )}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="bg-green-900 text-green-300 px-3 py-1 rounded-full text-sm font-medium block mb-2">
                        Completed
                      </span>
                      <p className="text-white font-bold">
                        £{(review.price * 0.9).toFixed(2)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Review Detail Modal */}
      {showModal && selectedReview && (
        <ReviewDetailModal review={selectedReview} onClose={handleModalClose} />
      )}
    </div>
  );
}

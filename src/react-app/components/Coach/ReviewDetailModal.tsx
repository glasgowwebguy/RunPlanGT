import { useState } from "react";
import { X, Send, Upload, Loader2, AlertCircle } from "lucide-react";
import { getApiUrl } from "../../utils/apiConfig";

interface ReviewDetailModalProps {
  review: any;
  onClose: () => void;
}

export default function ReviewDetailModal({
  review,
  onClose,
}: ReviewDetailModalProps) {
  const [feedback, setFeedback] = useState("");
  const [updatedPlanFile, setUpdatedPlanFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type === "application/json") {
        setUpdatedPlanFile(file);
        setError("");
      } else {
        setError("Please upload a JSON file");
      }
    }
  };

  const handleSubmit = async () => {
    if (!feedback.trim()) {
      setError("Please provide feedback before submitting");
      return;
    }

    setLoading(true);
    setError("");

    try {
      let updatedPlanData = "";

      // Read uploaded JSON file if provided
      if (updatedPlanFile) {
        const fileContent = await updatedPlanFile.text();
        updatedPlanData = fileContent;
      }

      const response = await fetch(getApiUrl("/api/coach/submit-review"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          requestId: review.id,
          feedback,
          updatedPlanData,
        }),
      });

      if (!response.ok) throw new Error("Failed to submit review");

      // Close modal on success
      onClose();
    } catch (err: any) {
      setError(err.message || "Failed to submit review");
      setLoading(false);
    }
  };

  const planSummary = review.planSummary || {};

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 rounded-xl border border-slate-700 max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-slate-800 border-b border-slate-700 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-white">Submit Review</h2>
            <p className="text-slate-400 text-sm">
              {planSummary.name || "Training Plan Review"}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Plan Summary */}
          <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 mb-6">
            <h3 className="text-white font-semibold mb-3">Plan Details</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-slate-500">Runner:</span>{" "}
                <span className="text-white">{review.runnerName}</span>
              </div>
              <div>
                <span className="text-slate-500">Distance:</span>{" "}
                <span className="text-white">
                  {planSummary.distance || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Duration:</span>{" "}
                <span className="text-white">
                  {planSummary.duration || 0} weeks
                </span>
              </div>
              <div>
                <span className="text-slate-500">Experience:</span>{" "}
                <span className="text-white">
                  {planSummary.experienceLevel || "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Runner's Questions */}
          {review.questions && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Runner's Questions
              </label>
              <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 text-slate-300 text-sm">
                {review.questions}
              </div>
            </div>
          )}

          {/* Feedback Textarea */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Your Feedback *
            </label>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="w-full bg-slate-700 text-white rounded-lg p-4 border border-slate-600 focus:border-purple-500 focus:outline-none min-h-[300px]"
              placeholder="Provide detailed feedback on the runner's training plan...

Example:
I've reviewed your marathon training plan and here are my thoughts:

Strengths:
- Good progressive build-up in weekly mileage
- Well-placed rest weeks for recovery
- Appropriate long run progression

Areas for Improvement:
- Consider adding one more speed work session per week
- Your tempo runs could be slightly longer
- Add more easy miles during base building phase

Overall, this is a solid foundation. With the adjustments mentioned, you should be well-prepared for your race goal."
              required
            />
          </div>

          {/* Upload Modified Plan */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Upload Modified Plan (Optional)
            </label>
            <div className="flex items-center gap-3">
              <label className="flex-1 cursor-pointer">
                <div className="bg-slate-700 border-2 border-dashed border-slate-600 hover:border-slate-500 rounded-lg p-6 text-center transition-colors">
                  <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                  <p className="text-slate-300 text-sm mb-1">
                    {updatedPlanFile
                      ? updatedPlanFile.name
                      : "Click to upload modified plan JSON"}
                  </p>
                  <p className="text-slate-500 text-xs">
                    Upload a modified version of the training plan if you've
                    made changes
                  </p>
                </div>
                <input
                  type="file"
                  accept=".json"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {updatedPlanFile && (
                <button
                  onClick={() => setUpdatedPlanFile(null)}
                  className="text-red-400 hover:text-red-300"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-900 border border-red-700 rounded-lg p-4 mb-6 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-red-200 text-sm">{error}</p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading || !feedback.trim()}
              className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  Submit Review
                </>
              )}
            </button>
          </div>

          {/* Info Note */}
          <p className="text-slate-500 text-xs text-center mt-4">
            The runner will receive your feedback via email. If you've uploaded
            a modified plan, it will be attached.
          </p>
        </div>
      </div>
    </div>
  );
}

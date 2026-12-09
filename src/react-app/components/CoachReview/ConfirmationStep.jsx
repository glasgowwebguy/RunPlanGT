import { CheckCircle, Mail, Clock } from "lucide-react";

export default function ConfirmationStep({ coach, onClose }) {
  return (
    <div className="text-center py-8">
      {/* Success Icon */}
      <div className="flex justify-center mb-6">
        <div className="w-20 h-20 rounded-full bg-green-900 border-4 border-green-700 flex items-center justify-center">
          <CheckCircle className="w-12 h-12 text-green-400" />
        </div>
      </div>

      {/* Success Message */}
      <h3 className="text-2xl font-bold text-white mb-2">
        Review Request Submitted!
      </h3>
      <p className="text-slate-300 mb-8">
        Your training plan has been sent to {coach.name} for expert review.
      </p>

      {/* What Happens Next */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 mb-8 text-left">
        <h4 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-purple-500" />
          What Happens Next
        </h4>
        <ol className="space-y-3 text-slate-300">
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-900 border border-purple-700 text-purple-200 flex items-center justify-center text-sm font-semibold">
              1
            </span>
            <span>{coach.name} will review your complete training plan</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-900 border border-purple-700 text-purple-200 flex items-center justify-center text-sm font-semibold">
              2
            </span>
            <span>They'll provide detailed feedback and recommendations</span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-900 border border-purple-700 text-purple-200 flex items-center justify-center text-sm font-semibold">
              3
            </span>
            <span>
              You'll receive their expert review via email within{" "}
              {coach.responseTime}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="flex-shrink-0 w-6 h-6 rounded-full bg-purple-900 border border-purple-700 text-purple-200 flex items-center justify-center text-sm font-semibold">
              4
            </span>
            <span>
              They may include a modified version of your plan if adjustments
              are recommended
            </span>
          </li>
        </ol>
      </div>

      {/* Email Notification */}
      <div className="bg-blue-900 border border-blue-700 rounded-lg p-4 mb-8">
        <div className="flex items-center gap-3 text-blue-200">
          <Mail className="w-5 h-5" />
          <p className="text-sm">
            We've sent a confirmation email. Check your inbox for updates!
          </p>
        </div>
      </div>

      {/* Close Button */}
      <button
        onClick={onClose}
        className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 rounded-lg font-semibold transition-all"
      >
        Done
      </button>
    </div>
  );
}

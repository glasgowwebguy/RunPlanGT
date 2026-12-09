import { useState, useEffect } from "react";
import { DollarSign, TrendingUp, Calendar, Loader2 } from "lucide-react";
import { getApiUrl } from "../../utils/apiConfig";

interface EarningsTabProps {
  coachData: any;
}

export default function EarningsTab({ coachData }: EarningsTabProps) {
  const [stats, setStats] = useState({
    thisMonth: 0,
    lastMonth: 0,
    total: 0,
    reviewCount: 0,
  });
  const [recentEarnings, setRecentEarnings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadEarnings();
  }, [coachData]);

  const loadEarnings = async () => {
    try {
      const response = await fetch(
        getApiUrl(`/api/coach/reviews?coachId=${coachData.id}`)
      );

      if (!response.ok) {
        setLoading(false);
        return;
      }

      const reviews = await response.json();

      // Filter completed reviews only
      const completedReviews = reviews.filter(
        (r: any) => r.status === "completed" && r.submittedAt
      );

      // Calculate earnings
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const firstDayOfLastMonth = new Date(
        now.getFullYear(),
        now.getMonth() - 1,
        1
      );

      const thisMonthEarnings = completedReviews
        .filter((r: any) => {
          const submittedDate = new Date(r.submittedAt);
          return submittedDate >= firstDayOfMonth;
        })
        .reduce((sum: number, r: any) => sum + r.price * 0.9, 0);

      const lastMonthEarnings = completedReviews
        .filter((r: any) => {
          const submittedDate = new Date(r.submittedAt);
          return (
            submittedDate >= firstDayOfLastMonth &&
            submittedDate < firstDayOfMonth
          );
        })
        .reduce((sum: number, r: any) => sum + r.price * 0.9, 0);

      const totalEarnings = completedReviews.reduce(
        (sum: number, r: any) => sum + r.price * 0.9,
        0
      );

      setStats({
        thisMonth: thisMonthEarnings,
        lastMonth: lastMonthEarnings,
        total: totalEarnings,
        reviewCount: completedReviews.length,
      });

      // Set recent earnings (last 10)
      setRecentEarnings(completedReviews.slice(0, 10));
      setLoading(false);
    } catch (error) {
      console.error("Error loading earnings:", error);
      setLoading(false);
    }
  };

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
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="w-5 h-5 text-green-400 text-lg font-bold">£</span>
            <h3 className="text-slate-400 text-sm font-medium">This Month</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            £{stats.thisMonth.toFixed(2)}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <Calendar className="w-5 h-5 text-blue-400" />
            <h3 className="text-slate-400 text-sm font-medium">Last Month</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            £{stats.lastMonth.toFixed(2)}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-purple-400" />
            <h3 className="text-slate-400 text-sm font-medium">Total Earned</h3>
          </div>
          <p className="text-3xl font-bold text-white">
            £{stats.total.toFixed(2)}
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="w-5 h-5 text-yellow-400 text-lg font-bold">#</span>
            <h3 className="text-slate-400 text-sm font-medium">
              Total Reviews
            </h3>
          </div>
          <p className="text-3xl font-bold text-white">{stats.reviewCount}</p>
        </div>
      </div>

      {/* Recent Earnings */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-6">
        <h2 className="text-xl font-bold text-white mb-4">Recent Earnings</h2>
        {recentEarnings.length === 0 ? (
          <div className="text-center py-12">
            <DollarSign className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No earnings yet</p>
            <p className="text-slate-500 text-sm mt-2">
              Complete your first review to start earning
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentEarnings.map((review) => {
              const planSummary = review.planSummary || {};
              const earnings = review.price * 0.9;
              return (
                <div
                  key={review.id}
                  className="flex items-center justify-between p-4 bg-slate-800 rounded-lg hover:bg-slate-750 transition-colors"
                >
                  <div>
                    <p className="text-white font-medium">
                      {planSummary.name || "Training Plan Review"}
                    </p>
                    <p className="text-slate-400 text-sm">
                      {review.runnerName} •{" "}
                      {new Date(review.submittedAt).toLocaleDateString("en-GB")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-green-400 font-bold">
                      +£{earnings.toFixed(2)}
                    </p>
                    <p className="text-slate-500 text-xs">Completed</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Payment Info */}
      <div className="mt-6 bg-blue-900 border border-blue-700 rounded-lg p-4">
        <h3 className="text-blue-200 font-semibold mb-2">
          💰 Payment Information
        </h3>
        <p className="text-blue-300 text-sm">
          You keep 90% of every review fee. Payments are automatically
          transferred to your Stripe Connect account within 2-3 business days of
          completing a review.
        </p>
      </div>
    </div>
  );
}

import { useState } from "react";
import { useStripe, useElements, CardElement } from "@stripe/react-stripe-js";
import { ArrowLeft, Loader2 } from "lucide-react";
import { getApiUrl } from "@/react-app/utils/apiConfig";

const CARD_ELEMENT_OPTIONS = {
  hidePostalCode: true,
  style: {
    base: {
      color: "#fff",
      fontFamily: "Arial, sans-serif",
      fontSize: "16px",
      "::placeholder": {
        color: "#94a3b8",
      },
    },
    invalid: {
      color: "#f87171",
    },
  },
};

export default function ReviewDetailsStep({
  coach,
  trainingPlan,
  onBack,
  onSuccess,
}) {
  const stripe = useStripe();
  const elements = useElements();

  const [runnerName, setRunnerName] = useState("");
  const [runnerEmail, setRunnerEmail] = useState("");
  const [questions, setQuestions] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);

  const coachEarnings = coach.price * 0.9;
  const platformFee = coach.price * 0.1;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    if (!runnerName || !runnerEmail) {
      setError("Please fill in all required fields");
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      // Create payment intent
      const response = await fetch(getApiUrl("/api/create-payment-intent"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coachId: coach.id,
          coachStripeAccountId: coach.stripeAccountId,
          price: coach.price,
          runnerEmail,
          runnerName,
          questions,
          planData: {
            ...trainingPlan,
            coachName: coach.name,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create payment intent");
      }

      const { clientSecret } = await response.json();

      // Confirm payment with card element
      const cardElement = elements.getElement(CardElement);
      const { error: stripeError, paymentIntent } =
        await stripe.confirmCardPayment(clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: runnerName,
              email: runnerEmail,
            },
          },
        });

      if (stripeError) {
        throw new Error(stripeError.message);
      }

      if (paymentIntent.status === "succeeded") {
        onSuccess();
      } else {
        throw new Error("Payment was not successful");
      }
    } catch (err) {
      setError(err.message);
      setProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Coach Summary */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white font-bold">
            {coach.avatar ||
              coach.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
          </div>
          <div className="flex-1">
            <h3 className="font-bold text-white">{coach.name}</h3>
            <p className="text-sm text-slate-400">
              {coach.responseTime} response time
            </p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-white">£{coach.price}</div>
          </div>
        </div>
      </div>

      {/* Runner Details */}
      <div className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Your Name *
          </label>
          <input
            type="text"
            value={runnerName}
            onChange={(e) => setRunnerName(e.target.value)}
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
            placeholder="John Smith"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Your Email *
          </label>
          <input
            type="email"
            value={runnerEmail}
            onChange={(e) => setRunnerEmail(e.target.value)}
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
            placeholder="john@example.com"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Questions for Coach (Optional)
          </label>
          <textarea
            value={questions}
            onChange={(e) => setQuestions(e.target.value)}
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
            rows={4}
            placeholder="Any specific concerns or questions about your training plan?"
          />
        </div>
      </div>

      {/* Payment Details */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-slate-300 mb-2">
          Card Details *
        </label>
        <div className="bg-slate-700 rounded-lg p-3 border border-slate-600">
          <CardElement options={CARD_ELEMENT_OPTIONS} />
        </div>
        <p className="text-xs text-slate-400 mt-2">
          Test card: 4242 4242 4242 4242 • Expiry: 12/34 • CVC: 123
        </p>
      </div>

      {/* Payment Breakdown */}
      <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 mb-6">
        <h4 className="font-semibold text-white mb-3">Payment Breakdown</h4>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between text-slate-300">
            <span>Review Price</span>
            <span>£{coach.price.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-400 text-xs">
            <span>Coach receives (90%)</span>
            <span>£{coachEarnings.toFixed(2)}</span>
          </div>
          <div className="flex justify-between text-slate-400 text-xs">
            <span>Platform fee (10%)</span>
            <span>£{platformFee.toFixed(2)}</span>
          </div>
          <div className="border-t border-slate-700 pt-2 mt-2 flex justify-between font-bold text-white">
            <span>Total</span>
            <span>£{coach.price.toFixed(2)}</span>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-900 border border-red-700 rounded-lg p-4 mb-6 text-red-200">
          {error}
        </div>
      )}

      {/* Buttons */}
      <div className="flex gap-4">
        <button
          type="button"
          onClick={onBack}
          disabled={processing}
          className="flex-1 flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
        <button
          type="submit"
          disabled={!stripe || processing}
          className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
        >
          {processing ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Processing...
            </>
          ) : (
            `Pay £${coach.price} & Submit`
          )}
        </button>
      </div>
    </form>
  );
}

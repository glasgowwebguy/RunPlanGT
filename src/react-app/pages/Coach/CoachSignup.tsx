import { useState } from "react";
import { useNavigate } from "react-router";
import {
  UserPlus,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  FileText,
  Award,
  Clock,
  DollarSign,
  CreditCard,
  CheckCircle,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { doc, setDoc } from "firebase/firestore";
// @ts-ignore
import { coachAuth, coachDb } from "../../config/firebase-coach";
// @ts-ignore
import {
  isTrialMode,
  getSubscriptionPrice,
} from "../../config/subscriptionConfig";
import { getApiUrl } from "../../utils/apiConfig";

interface SignupData {
  // Step 1: Account
  email: string;
  password: string;
  confirmPassword: string;

  // Step 2: Personal Info
  name: string;
  phone: string;
  location: string;
  avatar: string;

  // Step 3: Coach Details
  bio: string;
  experience: string;
  credentials: string[];
  specialties: string[];

  // Step 4: Pricing & Response
  price: number;
  responseTime: string;
}

export default function CoachSignup() {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState<SignupData>({
    email: "",
    password: "",
    confirmPassword: "",
    name: "",
    phone: "",
    location: "",
    avatar: "",
    bio: "",
    experience: "",
    credentials: [],
    specialties: [],
    price: 20,
    responseTime: "Within 48 hours",
  });

  const [credentialInput, setCredentialInput] = useState("");
  const [specialtyInput, setSpecialtyInput] = useState("");

  const totalSteps = 5; // Remove payment step from signup

  const updateField = (field: keyof SignupData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const addCredential = () => {
    if (credentialInput.trim()) {
      updateField("credentials", [
        ...formData.credentials,
        credentialInput.trim(),
      ]);
      setCredentialInput("");
    }
  };

  const removeCredential = (index: number) => {
    updateField(
      "credentials",
      formData.credentials.filter((_, i) => i !== index)
    );
  };

  const addSpecialty = () => {
    if (specialtyInput.trim()) {
      updateField("specialties", [
        ...formData.specialties,
        specialtyInput.trim(),
      ]);
      setSpecialtyInput("");
    }
  };

  const removeSpecialty = (index: number) => {
    updateField(
      "specialties",
      formData.specialties.filter((_, i) => i !== index)
    );
  };

  const validateStep = (step: number): boolean => {
    setError("");

    switch (step) {
      case 1: // Account
        if (
          !formData.email ||
          !formData.password ||
          !formData.confirmPassword
        ) {
          setError("All fields are required");
          return false;
        }
        if (!formData.email.includes("@")) {
          setError("Invalid email address");
          return false;
        }
        if (formData.password.length < 6) {
          setError("Password must be at least 6 characters");
          return false;
        }
        if (formData.password !== formData.confirmPassword) {
          setError("Passwords do not match");
          return false;
        }
        return true;

      case 2: // Personal Info
        if (!formData.name || !formData.phone || !formData.location) {
          setError("All fields are required");
          return false;
        }
        return true;

      case 3: // Coach Details
        if (!formData.bio || !formData.experience) {
          setError("Bio and experience are required");
          return false;
        }
        if (formData.bio.length < 50) {
          setError("Bio must be at least 50 characters");
          return false;
        }
        if (formData.credentials.length === 0) {
          setError("Add at least one credential");
          return false;
        }
        if (formData.specialties.length === 0) {
          setError("Add at least one specialty");
          return false;
        }
        return true;

      case 4: // Pricing
        if (formData.price < 15 || formData.price > 35) {
          setError("Price must be between £15 and £35");
          return false;
        }
        return true;

      default:
        return true;
    }
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(prev + 1, totalSteps));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
    setError("");
  };

  const handleSubmit = async () => {
    if (!validateStep(currentStep)) return;

    setLoading(true);
    setError("");

    try {
      // Step 1: Create Firebase Auth account
      const userCredential = await createUserWithEmailAndPassword(
        coachAuth,
        formData.email,
        formData.password
      );

      const uid = userCredential.user.uid;

      // Step 2: Create Firestore document
      await setDoc(doc(coachDb, "coaches", uid), {
        email: formData.email,
        name: formData.name,
        phone: formData.phone,
        location: formData.location,
        avatar: formData.avatar || "SM",
        bio: formData.bio,
        experience: formData.experience,
        credentials: formData.credentials,
        specialties: formData.specialties,
        price: formData.price,
        responseTime: formData.responseTime,
        status: "pending",
        subscriptionStatus: null,
        stripeAccountId: "",
        stripeAccountComplete: false,
        reviewCount: 0,
        rating: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // Step 3: Create Stripe Connect account and get onboarding link
      const response = await fetch(
        getApiUrl("/api/coach/create-stripe-account"),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            coachId: uid,
            email: formData.email,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to create Stripe account");
      }

      const { accountLink } = await response.json();

      // Step 4: Redirect to Stripe Connect onboarding
      window.location.href = accountLink;
    } catch (error: any) {
      console.error("Signup error:", error);
      if (error.code === "auth/email-already-in-use") {
        setError("Email is already registered");
      } else {
        setError(error.message || "Failed to create account");
      }
    } finally {
      setLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {Array.from({ length: totalSteps }).map((_, index) => (
        <div key={index} className="flex items-center">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
              index + 1 < currentStep
                ? "bg-green-600 text-white"
                : index + 1 === currentStep
                ? "bg-purple-600 text-white"
                : "bg-slate-700 text-slate-400"
            }`}
          >
            {index + 1 < currentStep ? (
              <CheckCircle className="w-5 h-5" />
            ) : (
              index + 1
            )}
          </div>
          {index < totalSteps - 1 && (
            <div
              className={`w-16 h-1 mx-2 ${
                index + 1 < currentStep ? "bg-green-600" : "bg-slate-700"
              }`}
            />
          )}
        </div>
      ))}
    </div>
  );

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white mb-6">
              Create Your Account
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <Mail className="w-4 h-4 inline-block mr-2" />
                Email
              </label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => updateField("email", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="coach@example.com"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <Lock className="w-4 h-4 inline-block mr-2" />
                Password
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => updateField("password", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="At least 6 characters"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <Lock className="w-4 h-4 inline-block mr-2" />
                Confirm Password
              </label>
              <input
                type="password"
                value={formData.confirmPassword}
                onChange={(e) => updateField("confirmPassword", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="Re-enter password"
              />
            </div>
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white mb-6">
              Personal Information
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <User className="w-4 h-4 inline-block mr-2" />
                Full Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="John Smith"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <Phone className="w-4 h-4 inline-block mr-2" />
                Phone Number
              </label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => updateField("phone", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="+44 7700 900123"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <MapPin className="w-4 h-4 inline-block mr-2" />
                Location
              </label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => updateField("location", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="London, UK"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Avatar Initials (optional)
              </label>
              <input
                type="text"
                value={formData.avatar}
                onChange={(e) =>
                  updateField(
                    "avatar",
                    e.target.value.toUpperCase().slice(0, 2)
                  )
                }
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="JS"
                maxLength={2}
              />
              <p className="text-xs text-slate-400 mt-1">
                2 letters for your profile avatar
              </p>
            </div>
          </div>
        );

      case 3:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white mb-6">
              Coach Details
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <FileText className="w-4 h-4 inline-block mr-2" />
                Bio
              </label>
              <textarea
                value={formData.bio}
                onChange={(e) => updateField("bio", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                rows={4}
                placeholder="Tell runners about yourself, your coaching philosophy, and experience..."
              />
              <p className="text-xs text-slate-400 mt-1">
                {formData.bio.length} / 50 characters minimum
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Experience
              </label>
              <input
                type="text"
                value={formData.experience}
                onChange={(e) => updateField("experience", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                placeholder="e.g., 10+ years coaching"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <Award className="w-4 h-4 inline-block mr-2" />
                Credentials
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={credentialInput}
                  onChange={(e) => setCredentialInput(e.target.value)}
                  onKeyPress={(e) =>
                    e.key === "Enter" && (e.preventDefault(), addCredential())
                  }
                  className="flex-1 bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                  placeholder="e.g., UKA Level 3"
                />
                <button
                  onClick={addCredential}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 rounded-lg"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.credentials.map((cred, index) => (
                  <span
                    key={index}
                    className="bg-slate-700 text-white px-3 py-1 rounded-full text-sm flex items-center gap-2"
                  >
                    {cred}
                    <button
                      onClick={() => removeCredential(index)}
                      className="text-red-400 hover:text-red-300"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Specialties
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={specialtyInput}
                  onChange={(e) => setSpecialtyInput(e.target.value)}
                  onKeyPress={(e) =>
                    e.key === "Enter" && (e.preventDefault(), addSpecialty())
                  }
                  className="flex-1 bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
                  placeholder="e.g., Marathon, Ultra, Trail"
                />
                <button
                  onClick={addSpecialty}
                  className="bg-purple-600 hover:bg-purple-700 text-white px-4 rounded-lg"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {formData.specialties.map((specialty, index) => (
                  <span
                    key={index}
                    className="bg-purple-900 text-purple-200 px-3 py-1 rounded-full text-sm flex items-center gap-2"
                  >
                    {specialty}
                    <button
                      onClick={() => removeSpecialty(index)}
                      className="text-red-400 hover:text-red-300"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white mb-6">
              Pricing & Response Time
            </h2>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <DollarSign className="w-4 h-4 inline-block mr-2" />
                Review Price (£15-£35)
              </label>
              <input
                type="number"
                min="15"
                max="35"
                value={formData.price}
                onChange={(e) =>
                  updateField("price", parseFloat(e.target.value))
                }
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
              />
              <p className="text-xs text-slate-400 mt-1">
                You'll earn £{(formData.price * 0.9).toFixed(2)} per review
                (90%)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                <Clock className="w-4 h-4 inline-block mr-2" />
                Response Time
              </label>
              <select
                value={formData.responseTime}
                onChange={(e) => updateField("responseTime", e.target.value)}
                className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
              >
                <option value="Within 24 hours">Within 24 hours</option>
                <option value="Within 48 hours">Within 48 hours</option>
                <option value="Within 72 hours">Within 72 hours</option>
                <option value="Within 1 week">Within 1 week</option>
              </select>
            </div>

            {/* Onboarding Information Notice */}
            <div className="mt-6 bg-gradient-to-r from-blue-900/50 to-purple-900/50 border-2 border-blue-600 rounded-xl p-5">
              <div className="flex items-start gap-3">
                <div className="flex-shrink-0">
                  <CheckCircle className="w-6 h-6 text-green-400" />
                </div>
                <div className="flex-1">
                  <p className="text-green-300 font-medium text-base leading-relaxed">
                    No payment will be deducted during onboarding. This process
                    is to set up your account so you can safely receive payments
                    from runners.
                  </p>
                </div>
              </div>
            </div>
          </div>
        );

      case 5:
        return (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-white mb-6">
              Payment Setup (No Charge)
            </h2>

            <div className="bg-blue-900 border border-blue-700 rounded-lg p-6">
              <div className="flex items-start gap-4 mb-4">
                <div className="w-12 h-12 bg-blue-700 rounded-full flex items-center justify-center flex-shrink-0">
                  <CreditCard className="w-6 h-6 text-blue-200" />
                </div>
                <div>
                  <h3 className="text-xl font-semibold text-blue-200 mb-2">
                    Set Up Payment Account
                  </h3>
                  <p className="text-blue-300 text-sm leading-relaxed">
                    In the next step, you'll complete a secure onboarding
                    process with Stripe to set up your payment account.
                  </p>
                </div>
              </div>

              <div className="bg-blue-800 border border-blue-600 rounded-lg p-4 mb-4">
                <h4 className="text-blue-200 font-semibold mb-2 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5" />
                  Important: This is NOT a payment
                </h4>
                <ul className="space-y-2 text-blue-300 text-sm">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-400" />
                    <span>No money will be deducted from your account</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-400" />
                    <span>
                      This sets up how you'll receive payments from runners
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-400" />
                    <span>
                      Payments will be deposited directly to your bank account
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0 text-green-400" />
                    <span>
                      Admin approval required before any payments can be made
                    </span>
                  </li>
                </ul>
              </div>

              <div className="bg-slate-700 rounded-lg p-4">
                <h4 className="text-white font-semibold mb-2">
                  What happens next?
                </h4>
                <ol className="space-y-2 text-slate-300 text-sm">
                  <li className="flex gap-2">
                    <span className="font-bold text-purple-400">1.</span>
                    <span>
                      Complete Stripe Connect onboarding (2-3 minutes)
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold text-purple-400">2.</span>
                    <span>
                      Admin reviews your application (within 48 hours)
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold text-purple-400">3.</span>
                    <span>
                      Once approved, pay £{getSubscriptionPrice()} annual fee
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-bold text-purple-400">4.</span>
                    <span>
                      Start receiving review requests and earning money!
                    </span>
                  </li>
                </ol>
              </div>
            </div>
          </div>
        );

      case 6:
        return renderConfirmation();

      default:
        return null;
    }
  };

  const renderConfirmation = () => (
    <div className="text-center py-8">
      <div className="w-20 h-20 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-6">
        <CheckCircle className="w-12 h-12 text-white" />
      </div>
      <h2 className="text-3xl font-bold text-white mb-4">
        Application Submitted!
      </h2>
      <p className="text-slate-300 mb-6 max-w-md mx-auto">
        Your coach application has been submitted successfully. Our admin team
        will review your profile and get back to you within 48 hours.
      </p>
      {isTrialMode() && (
        <div className="bg-green-900 border border-green-700 rounded-lg p-4 mb-6">
          <p className="text-green-200 font-semibold">
            🎁 8-Month Free Trial Available!
          </p>
          <p className="text-green-300 text-sm mt-1">
            Once approved, you'll get 8 months free to build your coaching
            practice
          </p>
        </div>
      )}
      <div className="space-y-3">
        <button
          onClick={() => navigate("/coach/login")}
          className="bg-purple-600 hover:bg-purple-700 text-white px-8 py-3 rounded-lg font-semibold"
        >
          Go to Login
        </button>
        <button
          onClick={() => navigate("/")}
          className="block w-full text-slate-400 hover:text-white"
        >
          Back to Home
        </button>
      </div>
    </div>
  );

  if (currentStep === totalSteps) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl">
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-8">
            {renderConfirmation()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-6">
      <div className="max-w-2xl mx-auto py-12">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-purple-600 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <UserPlus className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            Join RunPlan Coach Network
          </h1>
          <p className="text-slate-400">
            Step {currentStep} of {totalSteps}
          </p>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Form Card */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-8">
          {renderStep()}

          {/* Error Message */}
          {error && (
            <div className="mt-4 p-3 bg-red-900 border border-red-700 rounded-lg flex items-center gap-2 text-red-200">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex gap-3 mt-6">
            {currentStep > 1 && (
              <button
                onClick={handleBack}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 bg-slate-700 hover:bg-slate-600 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
              >
                <ArrowLeft className="w-5 h-5" />
                Back
              </button>
            )}

            {currentStep < totalSteps - 1 ? (
              <button
                onClick={handleNext}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
              >
                Next
                <ArrowRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="flex-1 flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Submit Application
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Help Text */}
        <p className="text-center text-slate-400 text-sm mt-6">
          Already have an account?{" "}
          <button
            onClick={() => navigate("/coach/login")}
            className="text-purple-400 hover:text-purple-300"
          >
            Login here
          </button>
        </p>
      </div>
    </div>
  );
}

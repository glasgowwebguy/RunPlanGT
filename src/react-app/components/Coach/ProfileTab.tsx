import { useState } from "react";
import { Save, Loader2 } from "lucide-react";
import { getApiUrl } from "../../utils/apiConfig";

interface ProfileTabProps {
  coachData: any;
  onUpdate: () => void;
}

export default function ProfileTab({ coachData, onUpdate }: ProfileTabProps) {
  const [formData, setFormData] = useState({
    name: coachData.name || "",
    phone: coachData.phone || "",
    location: coachData.location || "",
    bio: coachData.bio || "",
    experience: coachData.experience || "",
    responseTime: coachData.responseTime || "",
    price: coachData.price || 20,
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const response = await fetch(getApiUrl("/api/coach/update-profile"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: coachData.id,
          updates: formData,
        }),
      });

      if (!response.ok) throw new Error("Failed to update profile");

      setSuccess(true);
      onUpdate();
      setTimeout(() => setSuccess(false), 3000);
    } catch (error) {
      console.error("Update error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl">
      {success && (
        <div className="bg-green-900 border border-green-700 rounded-lg p-4 mb-6">
          <p className="text-green-200">✓ Profile updated successfully</p>
        </div>
      )}

      <div className="space-y-6">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Full Name
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
            required
          />
        </div>

        {/* Phone */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Phone Number
          </label>
          <input
            type="tel"
            value={formData.phone}
            onChange={(e) =>
              setFormData({ ...formData, phone: e.target.value })
            }
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
          />
        </div>

        {/* Location */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Location
          </label>
          <input
            type="text"
            value={formData.location}
            onChange={(e) =>
              setFormData({ ...formData, location: e.target.value })
            }
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
            placeholder="Edinburgh, Scotland"
          />
        </div>

        {/* Bio */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Bio
          </label>
          <textarea
            value={formData.bio}
            onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
            rows={4}
            placeholder="Tell runners about your coaching experience..."
          />
        </div>

        {/* Experience */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Experience
          </label>
          <input
            type="text"
            value={formData.experience}
            onChange={(e) =>
              setFormData({ ...formData, experience: e.target.value })
            }
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
            placeholder="15+ years coaching runners of all levels"
          />
        </div>

        {/* Response Time */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Response Time
          </label>
          <select
            value={formData.responseTime}
            onChange={(e) =>
              setFormData({ ...formData, responseTime: e.target.value })
            }
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
          >
            <option value="Within 24 hours">Within 24 hours</option>
            <option value="Within 48 hours">Within 48 hours</option>
            <option value="Within 3-5 days">Within 3-5 days</option>
          </select>
        </div>

        {/* Price */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-2">
            Review Price (£15-35)
          </label>
          <input
            type="number"
            min="15"
            max="35"
            value={formData.price}
            onChange={(e) =>
              setFormData({ ...formData, price: parseInt(e.target.value) })
            }
            className="w-full bg-slate-700 text-white rounded-lg p-3 border border-slate-600 focus:border-purple-500 focus:outline-none"
          />
          <p className="text-slate-500 text-sm mt-1">
            You'll earn £{(formData.price * 0.9).toFixed(2)} per review (90%)
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-3 rounded-lg font-semibold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-5 h-5" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}

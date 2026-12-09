import { MapPin, Star, Clock, Award } from "lucide-react";

export default function CoachCard({ coach, onSelect }) {
  return (
    <div className="bg-slate-900 border border-slate-700 rounded-lg p-6 hover:border-purple-500 transition-all">
      <div className="flex gap-6">
        {/* Avatar */}
        <div className="flex-shrink-0">
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center text-white text-2xl font-bold">
            {coach.avatar ||
              coach.name
                .split(" ")
                .map((n) => n[0])
                .join("")}
          </div>
        </div>

        {/* Details */}
        <div className="flex-1">
          <div className="flex items-start justify-between mb-2">
            <div>
              <h3 className="text-xl font-bold text-white">{coach.name}</h3>
              <div className="flex items-center gap-2 text-slate-400 text-sm">
                <MapPin className="w-4 h-4" />
                {coach.location}
              </div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-white">
                £{coach.price}
              </div>
              <div className="text-xs text-slate-400">per review</div>
            </div>
          </div>

          <p className="text-slate-300 text-sm mb-4 line-clamp-2">
            {coach.bio}
          </p>

          {/* Stats */}
          <div className="flex items-center gap-4 mb-4 text-sm">
            {coach.rating > 0 && (
              <div className="flex items-center gap-1 text-yellow-400">
                <Star className="w-4 h-4 fill-current" />
                <span>{coach.rating.toFixed(1)}</span>
                <span className="text-slate-500">({coach.reviewCount})</span>
              </div>
            )}
            <div className="flex items-center gap-1 text-slate-400">
              <Clock className="w-4 h-4" />
              {coach.responseTime}
            </div>
          </div>

          {/* Specialties */}
          {coach.specialties && coach.specialties.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {coach.specialties.map((specialty) => (
                <span
                  key={specialty}
                  className="px-3 py-1 bg-purple-900 border border-purple-700 text-purple-200 rounded-full text-xs"
                >
                  {specialty}
                </span>
              ))}
            </div>
          )}

          {/* Credentials */}
          {coach.credentials && coach.credentials.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-slate-400 mb-4">
              <Award className="w-4 h-4" />
              <span>{coach.credentials.join(" • ")}</span>
            </div>
          )}

          {/* Select Button */}
          <button
            onClick={onSelect}
            className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white py-2 rounded-lg font-semibold transition-all"
          >
            Select Coach
          </button>
        </div>
      </div>
    </div>
  );
}

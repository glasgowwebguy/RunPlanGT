import React from 'react';

interface LoadMetricCardProps {
  title: string;
  value: number;
  subtitle: string;
  color: 'blue' | 'green' | 'yellow' | 'red' | 'orange' | 'purple';
  icon: React.ReactNode;
}

export function LoadMetricCard({
  title,
  value,
  subtitle,
  color,
  icon
}: LoadMetricCardProps) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200 text-blue-700',
    green: 'bg-green-50 border-green-200 text-green-700',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-700',
    red: 'bg-red-50 border-red-200 text-red-700',
    orange: 'bg-orange-50 border-orange-200 text-orange-700',
    purple: 'bg-purple-50 border-purple-200 text-purple-700',
  };

  const iconColorClasses = {
    blue: 'text-blue-500',
    green: 'text-green-500',
    yellow: 'text-yellow-500',
    red: 'text-red-500',
    orange: 'text-orange-500',
    purple: 'text-purple-500',
  };

  return (
    <div className={`rounded-lg border p-4 ${colorClasses[color]}`}>
      <div className="flex items-start justify-between mb-2">
        <div className={iconColorClasses[color]}>
          {icon}
        </div>
      </div>

      <h3 className="text-sm font-medium text-gray-600 mb-1">{title}</h3>

      <div className="flex items-baseline gap-1">
        <span className="text-2xl font-bold text-gray-900">
          {typeof value === 'number' ? value.toFixed(1) : value}
        </span>
      </div>

      <p className="text-xs text-gray-500 mt-1">{subtitle}</p>
    </div>
  );
}

// Helper function to get load ratio color
export function getLoadRatioColor(ratio?: number): 'blue' | 'green' | 'yellow' | 'red' | 'orange' | 'purple' {
  if (!ratio) return 'blue';
  if (ratio < 0.8) return 'blue';
  if (ratio <= 1.3) return 'green';
  if (ratio <= 1.5) return 'yellow';
  return 'red';
}

// Helper function to get TSB color
export function getTSBColor(tsb?: number): 'blue' | 'green' | 'yellow' | 'red' | 'orange' | 'purple' {
  if (!tsb) return 'blue';
  if (tsb > 5) return 'green';
  if (tsb > 0) return 'blue';
  if (tsb > -10) return 'yellow';
  if (tsb > -20) return 'orange';
  return 'red';
}

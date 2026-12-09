import React from 'react';
import { AlertTriangle, TrendingUp, TrendingDown, Activity, Zap } from 'lucide-react';
import type { LoadMetrics } from '@/react-app/utils/trainingLoadAnalysis';

interface TrainingLoadIndicatorProps {
  loadMetrics: LoadMetrics;
  className?: string;
}

export default function TrainingLoadIndicator({
  loadMetrics,
  className = ''
}: TrainingLoadIndicatorProps) {

  const getRiskColor = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low': return 'bg-green-50 border-green-200 text-green-700 dark:bg-green-900/20 dark:border-green-700 dark:text-green-300';
      case 'moderate': return 'bg-yellow-50 border-yellow-200 text-yellow-700 dark:bg-yellow-900/20 dark:border-yellow-700 dark:text-yellow-300';
      case 'high': return 'bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-900/20 dark:border-orange-700 dark:text-orange-300';
      case 'very-high': return 'bg-red-50 border-red-200 text-red-700 dark:bg-red-900/20 dark:border-red-700 dark:text-red-300';
      default: return 'bg-gray-50 border-gray-200 text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300';
    }
  };

  const getRiskIcon = (riskLevel: string) => {
    switch (riskLevel) {
      case 'low': return <Activity className="w-5 h-5" />;
      case 'moderate': return <TrendingUp className="w-5 h-5" />;
      case 'high':
      case 'very-high':
        return <AlertTriangle className="w-5 h-5" />;
      default: return <Activity className="w-5 h-5" />;
    }
  };

  const getACWRStatus = (ratio: number) => {
    if (ratio < 0.8) return { text: 'Undertraining', color: 'text-blue-600 dark:text-blue-400' };
    if (ratio <= 1.3) return { text: 'Optimal', color: 'text-green-600 dark:text-green-400' };
    if (ratio <= 1.5) return { text: 'Caution', color: 'text-yellow-600 dark:text-yellow-400' };
    return { text: 'High Risk', color: 'text-red-600 dark:text-red-400' };
  };

  const getTSBStatus = (tsb: number) => {
    if (tsb > 5) return { text: 'Fresh', color: 'text-green-600 dark:text-green-400', icon: TrendingUp };
    if (tsb > 0) return { text: 'Balanced', color: 'text-blue-600 dark:text-blue-400', icon: Activity };
    if (tsb > -10) return { text: 'Fatigued', color: 'text-yellow-600 dark:text-yellow-400', icon: TrendingDown };
    return { text: 'Overreached', color: 'text-red-600 dark:text-red-400', icon: AlertTriangle };
  };

  const getTrendIcon = (trend: string) => {
    if (trend === 'increasing') return <TrendingUp className="w-4 h-4 text-orange-500" />;
    if (trend === 'decreasing') return <TrendingDown className="w-4 h-4 text-green-500" />;
    return <Activity className="w-4 h-4 text-blue-500" />;
  };

  const acwrStatus = getACWRStatus(loadMetrics.acwr);
  const tsbStatus = getTSBStatus(loadMetrics.tsb);
  const TsbIcon = tsbStatus.icon;

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-lg p-6 shadow-md border border-gray-200 dark:border-gray-700 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Zap className="w-5 h-5 text-purple-500" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Training Load Analysis
          </h3>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium border ${getRiskColor(loadMetrics.injuryRisk)}`}>
          {getRiskIcon(loadMetrics.injuryRisk)}
          <span className="capitalize">{loadMetrics.injuryRisk.replace('-', ' ')}</span>
        </div>
      </div>

      {/* Main Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* ATL (Acute Training Load) */}
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-blue-700 dark:text-blue-300">ATL</span>
            <span className="text-xs text-blue-600 dark:text-blue-400">7-day</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-blue-900 dark:text-blue-100">
              {loadMetrics.acute.toFixed(1)}
            </span>
          </div>
          <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">Acute Training Load</p>
        </div>

        {/* CTL (Chronic Training Load) */}
        <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 border border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-green-700 dark:text-green-300">CTL</span>
            <span className="text-xs text-green-600 dark:text-green-400">42-day</span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-3xl font-bold text-green-900 dark:text-green-100">
              {loadMetrics.chronic.toFixed(1)}
            </span>
          </div>
          <p className="text-xs text-green-600 dark:text-green-400 mt-1">Chronic Training Load</p>
        </div>

        {/* TSB (Training Stress Balance) */}
        <div className={`rounded-lg p-4 border ${
          loadMetrics.tsb > 5 ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800' :
          loadMetrics.tsb > 0 ? 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800' :
          loadMetrics.tsb > -10 ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800' :
          'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
        }`}>
          <div className="flex items-center justify-between mb-2">
            <span className={`text-sm font-medium ${tsbStatus.color}`}>TSB</span>
            <TsbIcon className="w-4 h-4" />
          </div>
          <div className="flex items-baseline gap-1">
            <span className={`text-3xl font-bold ${tsbStatus.color}`}>
              {loadMetrics.tsb > 0 ? '+' : ''}{loadMetrics.tsb.toFixed(1)}
            </span>
          </div>
          <p className={`text-xs mt-1 ${tsbStatus.color}`}>{tsbStatus.text}</p>
        </div>
      </div>

      {/* ACWR Ratio */}
      <div className="mb-6">
        <div className="flex justify-between items-center mb-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">ACWR</span>
            <span className={`text-xs px-2 py-0.5 rounded-full ${
              loadMetrics.acwr < 0.8 ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300' :
              loadMetrics.acwr <= 1.3 ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300' :
              loadMetrics.acwr <= 1.5 ? 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300' :
              'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300'
            }`}>
              {acwrStatus.text}
            </span>
          </div>
          <span className={`text-2xl font-bold ${acwrStatus.color}`}>
            {loadMetrics.acwr.toFixed(2)}
          </span>
        </div>

        {/* ACWR Visual Bar */}
        <div className="relative w-full h-3 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
          {/* Safe zone (0.8-1.3) */}
          <div
            className="absolute h-full bg-green-200 dark:bg-green-800/50"
            style={{ left: '40%', width: '26%' }}
          ></div>

          {/* Current position */}
          <div
            className={`absolute h-full w-2 transition-all ${
              loadMetrics.injuryRisk === 'low' ? 'bg-green-600' :
              loadMetrics.injuryRisk === 'moderate' ? 'bg-yellow-600' :
              loadMetrics.injuryRisk === 'high' ? 'bg-orange-600' : 'bg-red-600'
            }`}
            style={{
              left: `${Math.min(Math.max(loadMetrics.acwr * 50, 0), 100)}%`,
              transform: 'translateX(-50%)'
            }}
          ></div>
        </div>

        <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400 mt-1">
          <span>0.0</span>
          <span className="text-green-600 dark:text-green-400">0.8</span>
          <span className="text-green-600 dark:text-green-400">1.3</span>
          <span>2.0</span>
        </div>
      </div>

      {/* Trend Indicator */}
      <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg mb-4">
        <span className="text-sm text-gray-600 dark:text-gray-400">Load Trend</span>
        <div className="flex items-center gap-2">
          {getTrendIcon(loadMetrics.trend)}
          <span className="text-sm font-medium text-gray-900 dark:text-white capitalize">
            {loadMetrics.trend}
          </span>
        </div>
      </div>

      {/* Recommendations */}
      {loadMetrics.recommendations.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
            Recommendations
          </h4>
          {loadMetrics.recommendations.slice(0, 2).map((rec, index) => (
            <div
              key={index}
              className={`p-3 rounded-lg text-sm border ${
                /^(High training load|Very high training load|Fatigued)/.test(rec)
                  ? 'bg-orange-50 border-orange-200 text-orange-700 dark:bg-orange-900/20 dark:border-orange-700 dark:text-orange-300'
                  : rec.includes('high-intensity') || rec.includes('fresh')
                  ? 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-300'
                  : 'bg-gray-50 border-gray-200 text-gray-700 dark:bg-gray-800 dark:border-gray-700 dark:text-gray-300'
              }`}
            >
              {rec}
            </div>
          ))}
        </div>
      )}

      {/* Info Footer */}
      <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          <strong>ATL:</strong> Recent training stress (7-day average) •
          <strong> CTL:</strong> Long-term fitness (42-day average) •
          <strong> TSB:</strong> Freshness (CTL - ATL) •
          <strong> ACWR:</strong> Injury risk (ATL/CTL, ideal: 0.8-1.3)
        </p>
      </div>
    </div>
  );
}

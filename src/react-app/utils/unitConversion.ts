import { DistanceUnitType } from '@/shared/types';

export function convertDistance(distance: number, fromUnit: DistanceUnitType, toUnit: DistanceUnitType): number {
  if (fromUnit === toUnit) return distance;
  
  if (fromUnit === 'miles' && toUnit === 'kilometers') {
    return distance * 1.60934;
  } else if (fromUnit === 'kilometers' && toUnit === 'miles') {
    return distance / 1.60934;
  }
  
  return distance;
}

export function formatDistance(distance: number | null, unit: DistanceUnitType): string {
  if (distance === null) return '';
  if (distance === 0) return '0';

  // Convert from miles (stored format) to display unit
  // Use 2 decimal places for better precision (especially for actual Strava data)
  const converted = unit === 'kilometers' ?
    Math.round(distance * 1.60934 * 100) / 100 :
    Math.round(distance * 100) / 100;
  const unitLabel = unit === 'kilometers' ? 'km' : 'mi';

  return `${converted}${unitLabel}`;
}

export function formatDistanceShort(distance: number | null, unit: DistanceUnitType): string {
  if (distance === null) return '';
  if (distance === 0) return '0';

  // Convert from miles (stored format) to display unit
  // Use 2 decimal places for better precision (especially for actual Strava data)
  const converted = unit === 'kilometers' ?
    Math.round(distance * 1.60934 * 100) / 100 :
    Math.round(distance * 100) / 100;

  return converted.toString();
}

export function getRaceDistanceInUnit(raceDistance: string, unit: DistanceUnitType): number {
  const milesMap: Record<string, number> = {
    '50K': 31,
    '50Mile': 50,
    '100K': 62,
    '100Mile': 100,
  };
  
  const miles = milesMap[raceDistance] || 31;
  return unit === 'kilometers' ? Math.round(miles * 1.60934) : miles;
}

export function getUnitLabel(unit: DistanceUnitType): string {
  return unit === 'kilometers' ? 'km' : 'miles';
}

export function getUnitShort(unit: DistanceUnitType): string {
  return unit === 'kilometers' ? 'km' : 'mi';
}

import { useUnits } from '@/react-app/hooks/useUnits';
import { DistanceUnitType } from '@/shared/types';

export default function UnitsToggle() {
  const { unit, setUnit } = useUnits();

  const handleToggle = () => {
    setUnit(unit === 'miles' ? 'kilometers' : 'miles');
  };

  return (
    <button
      onClick={handleToggle}
      className="flex items-center gap-2 px-3 py-2 bg-secondary border border-custom rounded-xl hover:bg-card transition-colors"
    >
      <span className="text-sm font-medium">
        {unit === 'miles' ? 'Miles' : 'Kilometers'}
      </span>
      <div className="w-10 h-5 bg-accent rounded-full relative">
        <div 
          className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform ${
            unit === 'kilometers' ? 'translate-x-5' : 'translate-x-0.5'
          }`}
        />
      </div>
    </button>
  );
}

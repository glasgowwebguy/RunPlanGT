import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { DistanceUnitType } from "@/shared/types";

interface UnitsContextType {
  unit: DistanceUnitType;
  setUnit: (unit: DistanceUnitType) => void;
}

const UnitsContext = createContext<UnitsContextType | undefined>(undefined);

export function UnitsProvider({ children }: { children: ReactNode }) {
  const [unit, setUnit] = useState<DistanceUnitType>(() => {
    // Load from localStorage on init, default to 'miles'
    return (localStorage.getItem("unit") as DistanceUnitType) || "miles";
  });

  useEffect(() => {
    // Persist to localStorage whenever unit changes
    localStorage.setItem("unit", unit);
  }, [unit]);

  return (
    <UnitsContext.Provider value={{ unit, setUnit }}>
      {children}
    </UnitsContext.Provider>
  );
}

export function useUnits() {
  const context = useContext(UnitsContext);
  if (context === undefined) {
    throw new Error("useUnits must be used within a UnitsProvider");
  }
  return context;
}

/*
import { useState, useEffect } from "react";
import { DistanceUnitType } from "@/shared/types";

export function useUnits() {
  const [unit, setUnit] = useState<DistanceUnitType>(() => {
    const saved = localStorage.getItem("ultraflow-distance-unit");
    return (saved as DistanceUnitType) || "miles";
  });

  useEffect(() => {
    localStorage.setItem("ultraflow-distance-unit", unit);
  }, [unit]);

  return { unit, setUnit };
}
  */

export { useUnits } from "../contexts/UnitsContext";

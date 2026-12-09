import { useState, useEffect } from 'react';
import { ThemeType } from '@/shared/types';

export function useTheme() {
  const [theme, setTheme] = useState<ThemeType>(() => {
    const saved = localStorage.getItem('ultraflow-theme');
    return (saved as ThemeType) || 'default';
  });

  useEffect(() => {
    localStorage.setItem('ultraflow-theme', theme);
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return { theme, setTheme };
}

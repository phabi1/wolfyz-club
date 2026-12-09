/** Icon (Material Icons) and French label of a WMO weather code (Open-Meteo) */
export function weatherCode(code: number): { icon: string; label: string } {
  if (code === 0) return { icon: 'wb_sunny', label: 'Ensoleillé' };
  if (code === 1) return { icon: 'wb_sunny', label: 'Peu nuageux' };
  if (code === 2) return { icon: 'filter_drama', label: 'Partiellement nuageux' };
  if (code === 3) return { icon: 'cloud', label: 'Couvert' };
  if (code === 45 || code === 48) return { icon: 'dehaze', label: 'Brouillard' };
  if (code >= 51 && code <= 57) return { icon: 'grain', label: 'Bruine' };
  if (code >= 61 && code <= 67) return { icon: 'water_drop', label: 'Pluie' };
  if (code >= 71 && code <= 77) return { icon: 'ac_unit', label: 'Neige' };
  if (code >= 80 && code <= 82) return { icon: 'umbrella', label: 'Averses' };
  if (code === 85 || code === 86) return { icon: 'ac_unit', label: 'Averses de neige' };
  if (code >= 95) return { icon: 'thunderstorm', label: 'Orage' };
  return { icon: 'cloud', label: 'Nuageux' };
}

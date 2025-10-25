// Riot API Region Mappings
export const REGION_MAPPINGS: Record<string, { platform: string; region: string }> = {
  'NA': { platform: 'na1', region: 'americas' },
  'EUW': { platform: 'euw1', region: 'europe' },
  'EUNE': { platform: 'eun1', region: 'europe' },
  'KR': { platform: 'kr', region: 'asia' },
  'BR': { platform: 'br1', region: 'americas' },
  'LAN': { platform: 'la1', region: 'americas' },
  'LAS': { platform: 'la2', region: 'americas' },
  'OCE': { platform: 'oc1', region: 'sea' },
  'TR': { platform: 'tr1', region: 'europe' },
  'RU': { platform: 'ru', region: 'europe' },
  'JP': { platform: 'jp1', region: 'asia' },
  'PH': { platform: 'ph2', region: 'sea' },
  'SG': { platform: 'sg2', region: 'sea' },
  'TH': { platform: 'th2', region: 'sea' },
  'TW': { platform: 'tw2', region: 'sea' },
  'VN': { platform: 'vn2', region: 'sea' },
};

export const VALID_REGIONS = Object.keys(REGION_MAPPINGS);

export function getRegionInfo(region: string): { platform: string; region: string } | null {
  const normalized = region.toUpperCase();
  return REGION_MAPPINGS[normalized] || null;
}

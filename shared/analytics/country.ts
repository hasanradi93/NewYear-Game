/**
 * An estimate of the country, read from the device's time zone.
 * No location permission, no IP lookup and no other company is involved.
 */
export async function estimateCountry(zone = Intl.DateTimeFormat().resolvedOptions().timeZone): Promise<string> {
  if (!zone) return 'ZZ';
  const { default: countries } = await import('./zones.json');
  for (const [country, zones] of Object.entries(countries as Record<string, string>)) {
    if (zones.split('|').includes(zone)) return country;
  }
  return 'ZZ';
}

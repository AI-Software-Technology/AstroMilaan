/**
 * ASTRO MILAAN — Canonical Major Indian Cities Dataset for Today Panchang
 *
 * Includes all 24 major Indian cities required for one-click Panchang lookup,
 * with exact geographic coordinates and IANA timezone identifiers.
 */

export interface PanchangCity {
  slug: string;
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
}

export const DEFAULT_PANCHANG_CITY: PanchangCity = {
  slug: 'delhi',
  name: 'Delhi',
  state: 'Delhi',
  country: 'India',
  lat: 28.6139,
  lng: 77.209,
  timezoneId: 'Asia/Kolkata',
};

export const MAJOR_PANCHANG_CITIES: PanchangCity[] = [
  DEFAULT_PANCHANG_CITY,
  { slug: 'mumbai', name: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.076, lng: 72.8777, timezoneId: 'Asia/Kolkata' },
  { slug: 'kolkata', name: 'Kolkata', state: 'West Bengal', country: 'India', lat: 22.5726, lng: 88.3639, timezoneId: 'Asia/Kolkata' },
  { slug: 'pune', name: 'Pune', state: 'Maharashtra', country: 'India', lat: 18.5204, lng: 73.8567, timezoneId: 'Asia/Kolkata' },
  { slug: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', country: 'India', lat: 23.0225, lng: 72.5714, timezoneId: 'Asia/Kolkata' },
  { slug: 'jaipur', name: 'Jaipur', state: 'Rajasthan', country: 'India', lat: 26.9124, lng: 75.7873, timezoneId: 'Asia/Kolkata' },
  { slug: 'surat', name: 'Surat', state: 'Gujarat', country: 'India', lat: 21.1702, lng: 72.8311, timezoneId: 'Asia/Kolkata' },
  { slug: 'patna', name: 'Patna', state: 'Bihar', country: 'India', lat: 25.5941, lng: 85.1376, timezoneId: 'Asia/Kolkata' },
  { slug: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', country: 'India', lat: 25.3176, lng: 82.9739, timezoneId: 'Asia/Kolkata' },
  { slug: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', country: 'India', lat: 26.8467, lng: 80.9462, timezoneId: 'Asia/Kolkata' },
  { slug: 'hyderabad', name: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.385, lng: 78.4867, timezoneId: 'Asia/Kolkata' },
  { slug: 'ujjain', name: 'Ujjain', state: 'Madhya Pradesh', country: 'India', lat: 23.1765, lng: 75.7885, timezoneId: 'Asia/Kolkata' },
  { slug: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', country: 'India', lat: 20.2961, lng: 85.8245, timezoneId: 'Asia/Kolkata' },
  { slug: 'guwahati', name: 'Guwahati', state: 'Assam', country: 'India', lat: 26.1445, lng: 91.7362, timezoneId: 'Asia/Kolkata' },
  { slug: 'jammu', name: 'Jammu', state: 'Jammu and Kashmir', country: 'India', lat: 32.7266, lng: 74.857, timezoneId: 'Asia/Kolkata' },
  { slug: 'vadodara', name: 'Vadodara', state: 'Gujarat', country: 'India', lat: 22.3072, lng: 73.1812, timezoneId: 'Asia/Kolkata' },
  { slug: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', country: 'India', lat: 30.7333, lng: 76.7794, timezoneId: 'Asia/Kolkata' },
  { slug: 'indore', name: 'Indore', state: 'Madhya Pradesh', country: 'India', lat: 22.7196, lng: 75.8577, timezoneId: 'Asia/Kolkata' },
  { slug: 'ranchi', name: 'Ranchi', state: 'Jharkhand', country: 'India', lat: 23.3441, lng: 85.3096, timezoneId: 'Asia/Kolkata' },
  { slug: 'rajkot', name: 'Rajkot', state: 'Gujarat', country: 'India', lat: 22.3039, lng: 70.8022, timezoneId: 'Asia/Kolkata' },
  { slug: 'nagpur', name: 'Nagpur', state: 'Maharashtra', country: 'India', lat: 21.1458, lng: 79.0882, timezoneId: 'Asia/Kolkata' },
  { slug: 'bhopal', name: 'Bhopal', state: 'Madhya Pradesh', country: 'India', lat: 23.2599, lng: 77.4126, timezoneId: 'Asia/Kolkata' },
  { slug: 'ludhiana', name: 'Ludhiana', state: 'Punjab', country: 'India', lat: 30.901, lng: 75.8573, timezoneId: 'Asia/Kolkata' },
  { slug: 'kanpur', name: 'Kanpur', state: 'Uttar Pradesh', country: 'India', lat: 26.4499, lng: 80.3319, timezoneId: 'Asia/Kolkata' },
];

export function findMajorPanchangCity(query: string): PanchangCity | undefined {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return undefined;
  return MAJOR_PANCHANG_CITIES.find(
    (c) => c.slug === cleaned || c.name.toLowerCase() === cleaned || (cleaned === 'new delhi' && c.slug === 'delhi')
  );
}

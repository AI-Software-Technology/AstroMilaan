import tzlookup from 'tz-lookup';

export interface CityResult {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
  source: 'curated' | 'nominatim';
}

export const CURATED_CITIES: CityResult[] = [
  // Major Indian Cities
  { name: 'New Delhi', state: 'Delhi', country: 'India', lat: 28.6139, lng: 77.2090, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Mumbai', state: 'Maharashtra', country: 'India', lat: 19.0760, lng: 72.8777, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Kolkata', state: 'West Bengal', country: 'India', lat: 22.5726, lng: 88.3639, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.0827, lng: 80.2707, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.3850, lng: 78.4867, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Ahmedabad', state: 'Gujarat', country: 'India', lat: 23.0225, lng: 72.5714, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Pune', state: 'Maharashtra', country: 'India', lat: 18.5204, lng: 73.8567, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Jaipur', state: 'Rajasthan', country: 'India', lat: 26.9124, lng: 75.7873, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Lucknow', state: 'Uttar Pradesh', country: 'India', lat: 26.8467, lng: 80.9462, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Varanasi', state: 'Uttar Pradesh', country: 'India', lat: 25.3176, lng: 82.9739, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Ujjain', state: 'Madhya Pradesh', country: 'India', lat: 23.1765, lng: 75.7885, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Indore', state: 'Madhya Pradesh', country: 'India', lat: 22.7196, lng: 75.8577, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Bhopal', state: 'Madhya Pradesh', country: 'India', lat: 23.2599, lng: 77.4126, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Patna', state: 'Bihar', country: 'India', lat: 25.5941, lng: 85.1376, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Chandigarh', state: 'Chandigarh', country: 'India', lat: 30.7333, lng: 76.7794, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Amritsar', state: 'Punjab', country: 'India', lat: 31.6340, lng: 74.8723, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Surat', state: 'Gujarat', country: 'India', lat: 21.1702, lng: 72.8311, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Nagpur', state: 'Maharashtra', country: 'India', lat: 21.1458, lng: 79.0882, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Kanpur', state: 'Uttar Pradesh', country: 'India', lat: 26.4499, lng: 80.3319, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Agra', state: 'Uttar Pradesh', country: 'India', lat: 27.1767, lng: 78.0081, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Prayagraj', state: 'Uttar Pradesh', country: 'India', lat: 25.4358, lng: 81.8463, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Noida', state: 'Uttar Pradesh', country: 'India', lat: 28.5355, lng: 77.3910, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Gurugram', state: 'Haryana', country: 'India', lat: 28.4595, lng: 77.0266, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Dehradun', state: 'Uttarakhand', country: 'India', lat: 30.3165, lng: 78.0322, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Haridwar', state: 'Uttarakhand', country: 'India', lat: 29.9457, lng: 78.1642, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Kochi', state: 'Kerala', country: 'India', lat: 9.9312, lng: 76.2673, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Thiruvananthapuram', state: 'Kerala', country: 'India', lat: 8.5241, lng: 76.9366, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Coimbatore', state: 'Tamil Nadu', country: 'India', lat: 11.0168, lng: 76.9558, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Madurai', state: 'Tamil Nadu', country: 'India', lat: 9.9252, lng: 78.1198, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', country: 'India', lat: 17.6868, lng: 83.2185, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Bhubaneswar', state: 'Odisha', country: 'India', lat: 20.2961, lng: 85.8245, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Guwahati', state: 'Assam', country: 'India', lat: 26.1445, lng: 91.7362, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Ranchi', state: 'Jharkhand', country: 'India', lat: 23.3441, lng: 85.3096, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Raipur', state: 'Chhattisgarh', country: 'India', lat: 21.2514, lng: 81.6296, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Shimla', state: 'Himachal Pradesh', country: 'India', lat: 31.1048, lng: 77.1734, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Srinagar', state: 'Jammu and Kashmir', country: 'India', lat: 34.0837, lng: 74.7973, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Jammu', state: 'Jammu and Kashmir', country: 'India', lat: 32.7266, lng: 74.8570, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Ludhiana', state: 'Punjab', country: 'India', lat: 30.9010, lng: 75.8573, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Udaipur', state: 'Rajasthan', country: 'India', lat: 24.5854, lng: 73.7125, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Jodhpur', state: 'Rajasthan', country: 'India', lat: 26.2389, lng: 73.0243, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Vadodara', state: 'Gujarat', country: 'India', lat: 22.3072, lng: 73.1812, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Rajkot', state: 'Gujarat', country: 'India', lat: 22.3039, lng: 70.8022, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Nashik', state: 'Maharashtra', country: 'India', lat: 19.9975, lng: 73.7898, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Mysuru', state: 'Karnataka', country: 'India', lat: 12.2958, lng: 76.6394, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Mangaluru', state: 'Karnataka', country: 'India', lat: 12.9141, lng: 74.8560, timezoneId: 'Asia/Kolkata', source: 'curated' },
  { name: 'Panaji', state: 'Goa', country: 'India', lat: 15.4909, lng: 73.8278, timezoneId: 'Asia/Kolkata', source: 'curated' },

  // Major Global Cities (with exact IANA Timezones for Historical DST)
  { name: 'London', state: 'England', country: 'United Kingdom', lat: 51.5074, lng: -0.1278, timezoneId: 'Europe/London', source: 'curated' },
  { name: 'New York', state: 'New York', country: 'United States', lat: 40.7128, lng: -74.0060, timezoneId: 'America/New_York', source: 'curated' },
  { name: 'Los Angeles', state: 'California', country: 'United States', lat: 34.0522, lng: -118.2437, timezoneId: 'America/Los_Angeles', source: 'curated' },
  { name: 'Chicago', state: 'Illinois', country: 'United States', lat: 41.8781, lng: -87.6298, timezoneId: 'America/Chicago', source: 'curated' },
  { name: 'San Francisco', state: 'California', country: 'United States', lat: 37.7749, lng: -122.4194, timezoneId: 'America/Los_Angeles', source: 'curated' },
  { name: 'Houston', state: 'Texas', country: 'United States', lat: 29.7604, lng: -95.3698, timezoneId: 'America/Chicago', source: 'curated' },
  { name: 'Toronto', state: 'Ontario', country: 'Canada', lat: 43.6532, lng: -79.3832, timezoneId: 'America/Toronto', source: 'curated' },
  { name: 'Vancouver', state: 'British Columbia', country: 'Canada', lat: 49.2827, lng: -123.1207, timezoneId: 'America/Vancouver', source: 'curated' },
  { name: 'Dubai', state: 'Dubai', country: 'United Arab Emirates', lat: 25.2048, lng: 55.2708, timezoneId: 'Asia/Dubai', source: 'curated' },
  { name: 'Abu Dhabi', state: 'Abu Dhabi', country: 'United Arab Emirates', lat: 24.4539, lng: 54.3773, timezoneId: 'Asia/Dubai', source: 'curated' },
  { name: 'Singapore', state: 'Central', country: 'Singapore', lat: 1.3521, lng: 103.8198, timezoneId: 'Asia/Singapore', source: 'curated' },
  { name: 'Sydney', state: 'New South Wales', country: 'Australia', lat: -33.8688, lng: 151.2093, timezoneId: 'Australia/Sydney', source: 'curated' },
  { name: 'Melbourne', state: 'Victoria', country: 'Australia', lat: -37.8136, lng: 144.9631, timezoneId: 'Australia/Melbourne', source: 'curated' },
  { name: 'Auckland', state: 'Auckland', country: 'New Zealand', lat: -36.8485, lng: 174.7633, timezoneId: 'Pacific/Auckland', source: 'curated' },
  { name: 'Tokyo', state: 'Tokyo', country: 'Japan', lat: 35.6762, lng: 139.6503, timezoneId: 'Asia/Tokyo', source: 'curated' },
  { name: 'Paris', state: 'Île-de-France', country: 'France', lat: 48.8566, lng: 2.3522, timezoneId: 'Europe/Paris', source: 'curated' },
  { name: 'Berlin', state: 'Berlin', country: 'Germany', lat: 52.5200, lng: 13.4050, timezoneId: 'Europe/Berlin', source: 'curated' },
  { name: 'Amsterdam', state: 'North Holland', country: 'Netherlands', lat: 52.3676, lng: 4.9041, timezoneId: 'Europe/Amsterdam', source: 'curated' },
  { name: 'Zurich', state: 'Zurich', country: 'Switzerland', lat: 47.3769, lng: 8.5417, timezoneId: 'Europe/Zurich', source: 'curated' },
  { name: 'Kathmandu', state: 'Bagmati', country: 'Nepal', lat: 27.7172, lng: 85.3240, timezoneId: 'Asia/Kathmandu', source: 'curated' },
  { name: 'Colombo', state: 'Western', country: 'Sri Lanka', lat: 6.9271, lng: 79.8612, timezoneId: 'Asia/Colombo', source: 'curated' },
  { name: 'Dhaka', state: 'Dhaka', country: 'Bangladesh', lat: 23.8103, lng: 90.4125, timezoneId: 'Asia/Dhaka', source: 'curated' },
  { name: 'Karachi', state: 'Sindh', country: 'Pakistan', lat: 24.8607, lng: 67.0011, timezoneId: 'Asia/Karachi', source: 'curated' },
  { name: 'Kuala Lumpur', state: 'Kuala Lumpur', country: 'Malaysia', lat: 3.1390, lng: 101.6869, timezoneId: 'Asia/Kuala_Lumpur', source: 'curated' },
  { name: 'Bangkok', state: 'Bangkok', country: 'Thailand', lat: 13.7563, lng: 100.5018, timezoneId: 'Asia/Bangkok', source: 'curated' },
  { name: 'Hong Kong', state: 'Hong Kong', country: 'China', lat: 22.3193, lng: 114.1694, timezoneId: 'Asia/Hong_Kong', source: 'curated' },
  { name: 'Nairobi', state: 'Nairobi', country: 'Kenya', lat: -1.2921, lng: 36.8219, timezoneId: 'Africa/Nairobi', source: 'curated' },
  { name: 'Johannesburg', state: 'Gauteng', country: 'South Africa', lat: -26.2041, lng: 28.0473, timezoneId: 'Africa/Johannesburg', source: 'curated' },
  { name: 'Sao Paulo', state: 'São Paulo', country: 'Brazil', lat: -23.5505, lng: -46.6333, timezoneId: 'America/Sao_Paulo', source: 'curated' },
];

interface CacheEntry {
  results: CityResult[];
  expiresAt: number;
}

const geocodeCache = new Map<string, CacheEntry>();
const GEOCODE_CACHE_TTL_MS = 1000 * 60 * 60 * 6; // 6 hours

export async function searchCities(query: string): Promise<CityResult[]> {
  const cleaned = query.trim();
  if (!cleaned) {
    return CURATED_CITIES.slice(0, 12);
  }

  const lower = cleaned.toLowerCase();
  const localMatches = CURATED_CITIES.filter(
    c =>
      c.name.toLowerCase().includes(lower) ||
      c.state.toLowerCase().includes(lower) ||
      c.country.toLowerCase().includes(lower)
  ).slice(0, 10);

  // If we already have strong local matches or query is very short, return immediately
  if (localMatches.length >= 5 || cleaned.length < 3) {
    return localMatches;
  }

  // Check in-memory cache for Nominatim results
  const cached = geocodeCache.get(lower);
  if (cached && cached.expiresAt > Date.now()) {
    return mergeUniqueCities(localMatches, cached.results).slice(0, 10);
  }

  // Safe outbound Nominatim OpenStreetMap geocoding (strict fixed origin, timeout, no user URL)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);
    const params = new URLSearchParams({
      q: cleaned,
      format: 'json',
      addressdetails: '1',
      limit: '6',
    });
    const url = `https://nominatim.openstreetmap.org/search?${params.toString()}`;
    const resp = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'AstroMilaan-KundliEngine/4.0 (educational-astrology-app)',
        Accept: 'application/json',
      },
    });
    clearTimeout(timer);

    if (!resp.ok) {
      return localMatches;
    }

    const data = (await resp.json()) as Array<{
      lat: string;
      lon: string;
      name?: string;
      display_name?: string;
      address?: {
        city?: string;
        town?: string;
        village?: string;
        municipality?: string;
        state?: string;
        country?: string;
      };
    }>;

    const remoteCities: CityResult[] = [];
    for (const item of data) {
      const lat = parseFloat(item.lat);
      const lng = parseFloat(item.lon);
      if (Number.isNaN(lat) || Number.isNaN(lng)) continue;
      let timezoneId = 'UTC';
      try {
        timezoneId = tzlookup(lat, lng) || 'UTC';
      } catch {
        timezoneId = 'UTC';
      }
      const addr = item.address || {};
      const cityName =
        addr.city ||
        addr.town ||
        addr.village ||
        addr.municipality ||
        item.name ||
        (item.display_name ? item.display_name.split(',')[0].trim() : cleaned);

      remoteCities.push({
        name: cityName,
        state: addr.state || '',
        country: addr.country || '',
        lat: Number(lat.toFixed(4)),
        lng: Number(lng.toFixed(4)),
        timezoneId,
        source: 'nominatim',
      });
    }

    if (geocodeCache.size > 300) {
      const firstKey = geocodeCache.keys().next().value;
      if (firstKey) geocodeCache.delete(firstKey);
    }
    geocodeCache.set(lower, {
      results: remoteCities,
      expiresAt: Date.now() + GEOCODE_CACHE_TTL_MS,
    });

    return mergeUniqueCities(localMatches, remoteCities).slice(0, 10);
  } catch {
    return localMatches;
  }
}

function mergeUniqueCities(primary: CityResult[], secondary: CityResult[]): CityResult[] {
  const seen = new Set<string>();
  const out: CityResult[] = [];
  for (const item of [...primary, ...secondary]) {
    const key = `${item.name.toLowerCase()}|${item.country.toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

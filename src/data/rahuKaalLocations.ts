/**
 * ASTRO MILAAN — State-Aware & Disambiguated Location Reference for Rahu Kaal
 *
 * Supplements existing `MAJOR_PANCHANG_CITIES` and `CURATED_CITIES` so:
 *  - Cities sharing the same name in different states/countries are accurately distinguished.
 *  - All 28 Indian States + 8 Union Territories have an explicit representative city for
 *    clearly disclosed state-level estimates when a user filters by state before picking a city.
 *  - Every entry carries verified geographic coordinates and an exact IANA timezone.
 */

export interface RahuKaalLocationEntry {
  name: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
}

export interface IndianStateRepresentative {
  state: string;
  representativeCity: string;
  country: string;
  lat: number;
  lng: number;
  timezoneId: string;
}

/**
 * Additional disambiguated cities (same name in different states/countries) and key Indian cities
 * so city+state lookups never collide or silently retain the wrong state's coordinates.
 */
export const DISAMBIGUATED_RAHU_KAAL_CITIES: readonly RahuKaalLocationEntry[] = [
  // Same-name Indian cities across different states
  { name: 'Aurangabad', state: 'Maharashtra', country: 'India', lat: 19.8762, lng: 75.3433, timezoneId: 'Asia/Kolkata' },
  { name: 'Aurangabad', state: 'Bihar', country: 'India', lat: 24.7520, lng: 84.3742, timezoneId: 'Asia/Kolkata' },
  { name: 'Bilaspur', state: 'Chhattisgarh', country: 'India', lat: 22.0797, lng: 82.1409, timezoneId: 'Asia/Kolkata' },
  { name: 'Bilaspur', state: 'Himachal Pradesh', country: 'India', lat: 31.3350, lng: 76.7623, timezoneId: 'Asia/Kolkata' },
  { name: 'Hamirpur', state: 'Uttar Pradesh', country: 'India', lat: 25.9564, lng: 80.1502, timezoneId: 'Asia/Kolkata' },
  { name: 'Hamirpur', state: 'Himachal Pradesh', country: 'India', lat: 31.6862, lng: 76.5213, timezoneId: 'Asia/Kolkata' },
  { name: 'Pratapgarh', state: 'Uttar Pradesh', country: 'India', lat: 25.8971, lng: 81.9453, timezoneId: 'Asia/Kolkata' },
  { name: 'Pratapgarh', state: 'Rajasthan', country: 'India', lat: 24.0322, lng: 74.7810, timezoneId: 'Asia/Kolkata' },
  { name: 'Bijapur', state: 'Karnataka', country: 'India', lat: 16.8302, lng: 75.7100, timezoneId: 'Asia/Kolkata' },
  { name: 'Bijapur', state: 'Chhattisgarh', country: 'India', lat: 18.8442, lng: 80.8180, timezoneId: 'Asia/Kolkata' },
  { name: 'Salem', state: 'Tamil Nadu', country: 'India', lat: 11.6643, lng: 78.1460, timezoneId: 'Asia/Kolkata' },
  { name: 'Salem', state: 'Oregon', country: 'United States', lat: 44.9429, lng: -123.0351, timezoneId: 'America/Los_Angeles' },
  { name: 'Hyderabad', state: 'Telangana', country: 'India', lat: 17.3850, lng: 78.4867, timezoneId: 'Asia/Kolkata' },
  { name: 'Hyderabad', state: 'Sindh', country: 'Pakistan', lat: 25.3960, lng: 68.3578, timezoneId: 'Asia/Karachi' },

  // Major Indian state/UT capitals & regional centers (ensuring every state has local cities)
  { name: 'Chennai', state: 'Tamil Nadu', country: 'India', lat: 13.0827, lng: 80.2707, timezoneId: 'Asia/Kolkata' },
  { name: 'Bengaluru', state: 'Karnataka', country: 'India', lat: 12.9716, lng: 77.5946, timezoneId: 'Asia/Kolkata' },
  { name: 'Coimbatore', state: 'Tamil Nadu', country: 'India', lat: 11.0168, lng: 76.9558, timezoneId: 'Asia/Kolkata' },
  { name: 'Madurai', state: 'Tamil Nadu', country: 'India', lat: 9.9252, lng: 78.1198, timezoneId: 'Asia/Kolkata' },
  { name: 'Mysuru', state: 'Karnataka', country: 'India', lat: 12.2958, lng: 76.6394, timezoneId: 'Asia/Kolkata' },
  { name: 'Mangaluru', state: 'Karnataka', country: 'India', lat: 12.9141, lng: 74.8560, timezoneId: 'Asia/Kolkata' },
  { name: 'Kochi', state: 'Kerala', country: 'India', lat: 9.9312, lng: 76.2673, timezoneId: 'Asia/Kolkata' },
  { name: 'Thiruvananthapuram', state: 'Kerala', country: 'India', lat: 8.5241, lng: 76.9366, timezoneId: 'Asia/Kolkata' },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', country: 'India', lat: 17.6868, lng: 83.2185, timezoneId: 'Asia/Kolkata' },
  { name: 'Vijayawada', state: 'Andhra Pradesh', country: 'India', lat: 16.5062, lng: 80.6480, timezoneId: 'Asia/Kolkata' },
  { name: 'Amaravati', state: 'Andhra Pradesh', country: 'India', lat: 16.5131, lng: 80.5165, timezoneId: 'Asia/Kolkata' },
  { name: 'Raipur', state: 'Chhattisgarh', country: 'India', lat: 21.2514, lng: 81.6296, timezoneId: 'Asia/Kolkata' },
  { name: 'Panaji', state: 'Goa', country: 'India', lat: 15.4909, lng: 73.8278, timezoneId: 'Asia/Kolkata' },
  { name: 'Gurugram', state: 'Haryana', country: 'India', lat: 28.4595, lng: 77.0266, timezoneId: 'Asia/Kolkata' },
  { name: 'Faridabad', state: 'Haryana', country: 'India', lat: 28.4089, lng: 77.3178, timezoneId: 'Asia/Kolkata' },
  { name: 'Shimla', state: 'Himachal Pradesh', country: 'India', lat: 31.1048, lng: 77.1734, timezoneId: 'Asia/Kolkata' },
  { name: 'Srinagar', state: 'Jammu and Kashmir', country: 'India', lat: 34.0837, lng: 74.7973, timezoneId: 'Asia/Kolkata' },
  { name: 'Dehradun', state: 'Uttarakhand', country: 'India', lat: 30.3165, lng: 78.0322, timezoneId: 'Asia/Kolkata' },
  { name: 'Haridwar', state: 'Uttarakhand', country: 'India', lat: 29.9457, lng: 78.1642, timezoneId: 'Asia/Kolkata' },
  { name: 'Amritsar', state: 'Punjab', country: 'India', lat: 31.6340, lng: 74.8723, timezoneId: 'Asia/Kolkata' },
  { name: 'Jalandhar', state: 'Punjab', country: 'India', lat: 31.3260, lng: 75.5762, timezoneId: 'Asia/Kolkata' },
  { name: 'Patiala', state: 'Punjab', country: 'India', lat: 30.3398, lng: 76.3869, timezoneId: 'Asia/Kolkata' },
  { name: 'Udaipur', state: 'Rajasthan', country: 'India', lat: 24.5854, lng: 73.7125, timezoneId: 'Asia/Kolkata' },
  { name: 'Jodhpur', state: 'Rajasthan', country: 'India', lat: 26.2389, lng: 73.0243, timezoneId: 'Asia/Kolkata' },
  { name: 'Kota', state: 'Rajasthan', country: 'India', lat: 25.2138, lng: 75.8648, timezoneId: 'Asia/Kolkata' },
  { name: 'Agra', state: 'Uttar Pradesh', country: 'India', lat: 27.1767, lng: 78.0081, timezoneId: 'Asia/Kolkata' },
  { name: 'Prayagraj', state: 'Uttar Pradesh', country: 'India', lat: 25.4358, lng: 81.8463, timezoneId: 'Asia/Kolkata' },
  { name: 'Noida', state: 'Uttar Pradesh', country: 'India', lat: 28.5355, lng: 77.3910, timezoneId: 'Asia/Kolkata' },
  { name: 'Nashik', state: 'Maharashtra', country: 'India', lat: 19.9975, lng: 73.7898, timezoneId: 'Asia/Kolkata' },
  { name: 'Gwalior', state: 'Madhya Pradesh', country: 'India', lat: 26.2183, lng: 78.1828, timezoneId: 'Asia/Kolkata' },
  { name: 'Jabalpur', state: 'Madhya Pradesh', country: 'India', lat: 23.1815, lng: 79.9864, timezoneId: 'Asia/Kolkata' },
  { name: 'Siliguri', state: 'West Bengal', country: 'India', lat: 26.7271, lng: 88.3953, timezoneId: 'Asia/Kolkata' },
  { name: 'Cuttack', state: 'Odisha', country: 'India', lat: 20.4625, lng: 85.8830, timezoneId: 'Asia/Kolkata' },
  { name: 'Itanagar', state: 'Arunachal Pradesh', country: 'India', lat: 27.0844, lng: 93.6053, timezoneId: 'Asia/Kolkata' },
  { name: 'Imphal', state: 'Manipur', country: 'India', lat: 24.8170, lng: 93.9368, timezoneId: 'Asia/Kolkata' },
  { name: 'Shillong', state: 'Meghalaya', country: 'India', lat: 25.5788, lng: 91.8933, timezoneId: 'Asia/Kolkata' },
  { name: 'Aizawl', state: 'Mizoram', country: 'India', lat: 23.7271, lng: 92.7176, timezoneId: 'Asia/Kolkata' },
  { name: 'Kohima', state: 'Nagaland', country: 'India', lat: 25.6751, lng: 94.1086, timezoneId: 'Asia/Kolkata' },
  { name: 'Gangtok', state: 'Sikkim', country: 'India', lat: 27.3389, lng: 88.6065, timezoneId: 'Asia/Kolkata' },
  { name: 'Agartala', state: 'Tripura', country: 'India', lat: 23.8315, lng: 91.2868, timezoneId: 'Asia/Kolkata' },
  { name: 'Port Blair', state: 'Andaman and Nicobar Islands', country: 'India', lat: 11.6234, lng: 92.7265, timezoneId: 'Asia/Kolkata' },
  { name: 'Daman', state: 'Dadra and Nagar Haveli and Daman and Diu', country: 'India', lat: 20.3974, lng: 72.8328, timezoneId: 'Asia/Kolkata' },
  { name: 'Leh', state: 'Ladakh', country: 'India', lat: 34.1526, lng: 77.5771, timezoneId: 'Asia/Kolkata' },
  { name: 'Kavaratti', state: 'Lakshadweep', country: 'India', lat: 10.5667, lng: 72.6417, timezoneId: 'Asia/Kolkata' },
  { name: 'Puducherry', state: 'Puducherry', country: 'India', lat: 11.9416, lng: 79.8083, timezoneId: 'Asia/Kolkata' },
];

/**
 * Representative capital/primary city for each Indian State & Union Territory.
 * Used ONLY when a user explicitly chooses a state without selecting a specific city,
 * and always accompanied by a clear state-level estimate disclosure.
 */
export const INDIAN_STATE_REPRESENTATIVES: readonly IndianStateRepresentative[] = [
  { state: 'Andhra Pradesh', representativeCity: 'Visakhapatnam', country: 'India', lat: 17.6868, lng: 83.2185, timezoneId: 'Asia/Kolkata' },
  { state: 'Arunachal Pradesh', representativeCity: 'Itanagar', country: 'India', lat: 27.0844, lng: 93.6053, timezoneId: 'Asia/Kolkata' },
  { state: 'Assam', representativeCity: 'Guwahati', country: 'India', lat: 26.1445, lng: 91.7362, timezoneId: 'Asia/Kolkata' },
  { state: 'Bihar', representativeCity: 'Patna', country: 'India', lat: 25.5941, lng: 85.1376, timezoneId: 'Asia/Kolkata' },
  { state: 'Chandigarh', representativeCity: 'Chandigarh', country: 'India', lat: 30.7333, lng: 76.7794, timezoneId: 'Asia/Kolkata' },
  { state: 'Chhattisgarh', representativeCity: 'Raipur', country: 'India', lat: 21.2514, lng: 81.6296, timezoneId: 'Asia/Kolkata' },
  { state: 'Delhi', representativeCity: 'Delhi', country: 'India', lat: 28.6139, lng: 77.2090, timezoneId: 'Asia/Kolkata' },
  { state: 'Goa', representativeCity: 'Panaji', country: 'India', lat: 15.4909, lng: 73.8278, timezoneId: 'Asia/Kolkata' },
  { state: 'Gujarat', representativeCity: 'Ahmedabad', country: 'India', lat: 23.0225, lng: 72.5714, timezoneId: 'Asia/Kolkata' },
  { state: 'Haryana', representativeCity: 'Gurugram', country: 'India', lat: 28.4595, lng: 77.0266, timezoneId: 'Asia/Kolkata' },
  { state: 'Himachal Pradesh', representativeCity: 'Shimla', country: 'India', lat: 31.1048, lng: 77.1734, timezoneId: 'Asia/Kolkata' },
  { state: 'Jammu and Kashmir', representativeCity: 'Jammu', country: 'India', lat: 32.7266, lng: 74.8570, timezoneId: 'Asia/Kolkata' },
  { state: 'Jharkhand', representativeCity: 'Ranchi', country: 'India', lat: 23.3441, lng: 85.3096, timezoneId: 'Asia/Kolkata' },
  { state: 'Karnataka', representativeCity: 'Bengaluru', country: 'India', lat: 12.9716, lng: 77.5946, timezoneId: 'Asia/Kolkata' },
  { state: 'Kerala', representativeCity: 'Thiruvananthapuram', country: 'India', lat: 8.5241, lng: 76.9366, timezoneId: 'Asia/Kolkata' },
  { state: 'Ladakh', representativeCity: 'Leh', country: 'India', lat: 34.1526, lng: 77.5771, timezoneId: 'Asia/Kolkata' },
  { state: 'Lakshadweep', representativeCity: 'Kavaratti', country: 'India', lat: 10.5667, lng: 72.6417, timezoneId: 'Asia/Kolkata' },
  { state: 'Madhya Pradesh', representativeCity: 'Bhopal', country: 'India', lat: 23.2599, lng: 77.4126, timezoneId: 'Asia/Kolkata' },
  { state: 'Maharashtra', representativeCity: 'Mumbai', country: 'India', lat: 19.0760, lng: 72.8777, timezoneId: 'Asia/Kolkata' },
  { state: 'Manipur', representativeCity: 'Imphal', country: 'India', lat: 24.8170, lng: 93.9368, timezoneId: 'Asia/Kolkata' },
  { state: 'Meghalaya', representativeCity: 'Shillong', country: 'India', lat: 25.5788, lng: 91.8933, timezoneId: 'Asia/Kolkata' },
  { state: 'Mizoram', representativeCity: 'Aizawl', country: 'India', lat: 23.7271, lng: 92.7176, timezoneId: 'Asia/Kolkata' },
  { state: 'Nagaland', representativeCity: 'Kohima', country: 'India', lat: 25.6751, lng: 94.1086, timezoneId: 'Asia/Kolkata' },
  { state: 'Odisha', representativeCity: 'Bhubaneswar', country: 'India', lat: 20.2961, lng: 85.8245, timezoneId: 'Asia/Kolkata' },
  { state: 'Puducherry', representativeCity: 'Puducherry', country: 'India', lat: 11.9416, lng: 79.8083, timezoneId: 'Asia/Kolkata' },
  { state: 'Punjab', representativeCity: 'Ludhiana', country: 'India', lat: 30.9010, lng: 75.8573, timezoneId: 'Asia/Kolkata' },
  { state: 'Rajasthan', representativeCity: 'Jaipur', country: 'India', lat: 26.9124, lng: 75.7873, timezoneId: 'Asia/Kolkata' },
  { state: 'Sikkim', representativeCity: 'Gangtok', country: 'India', lat: 27.3389, lng: 88.6065, timezoneId: 'Asia/Kolkata' },
  { state: 'Tamil Nadu', representativeCity: 'Chennai', country: 'India', lat: 13.0827, lng: 80.2707, timezoneId: 'Asia/Kolkata' },
  { state: 'Telangana', representativeCity: 'Hyderabad', country: 'India', lat: 17.3850, lng: 78.4867, timezoneId: 'Asia/Kolkata' },
  { state: 'Tripura', representativeCity: 'Agartala', country: 'India', lat: 23.8315, lng: 91.2868, timezoneId: 'Asia/Kolkata' },
  { state: 'Uttar Pradesh', representativeCity: 'Lucknow', country: 'India', lat: 26.8467, lng: 80.9462, timezoneId: 'Asia/Kolkata' },
  { state: 'Uttarakhand', representativeCity: 'Dehradun', country: 'India', lat: 30.3165, lng: 78.0322, timezoneId: 'Asia/Kolkata' },
  { state: 'West Bengal', representativeCity: 'Kolkata', country: 'India', lat: 22.5726, lng: 88.3639, timezoneId: 'Asia/Kolkata' },
  { state: 'Andaman and Nicobar Islands', representativeCity: 'Port Blair', country: 'India', lat: 11.6234, lng: 92.7265, timezoneId: 'Asia/Kolkata' },
  { state: 'Dadra and Nagar Haveli and Daman and Diu', representativeCity: 'Daman', country: 'India', lat: 20.3974, lng: 72.8328, timezoneId: 'Asia/Kolkata' },
];

export function normalizeLocationToken(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

const STATE_ALIASES: Record<string, string> = {
  up: 'uttar pradesh',
  mp: 'madhya pradesh',
  hp: 'himachal pradesh',
  jk: 'jammu and kashmir',
  'j k': 'jammu and kashmir',
  wb: 'west bengal',
  tn: 'tamil nadu',
  ap: 'andhra pradesh',
  mh: 'maharashtra',
  rj: 'rajasthan',
  gj: 'gujarat',
  ka: 'karnataka',
  kl: 'kerala',
  dl: 'delhi',
  nct: 'delhi',
  'new delhi': 'delhi',
  orissa: 'odisha',
  uttaranchal: 'uttarakhand',
  pondicherry: 'puducherry',
};

export function normalizeStateName(value: string): string {
  const token = normalizeLocationToken(value);
  return STATE_ALIASES[token] ?? token;
}

export function findIndianStateRepresentative(query: string): IndianStateRepresentative | undefined {
  const target = normalizeStateName(query);
  if (!target) return undefined;
  return INDIAN_STATE_REPRESENTATIVES.find((s) => normalizeLocationToken(s.state) === target);
}

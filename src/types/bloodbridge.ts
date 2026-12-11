export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'O+' | 'O-' | 'AB+' | 'AB-';

export const BLOOD_GROUPS: BloodGroup[] = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'];

export type AvailabilityStatus = 'Available' | 'Recently Donated' | 'Unavailable';

export const AVAILABILITY_STATUSES: AvailabilityStatus[] = [
  'Available',
  'Recently Donated',
  'Unavailable',
];

export type PageRoute =
  | 'home'
  | 'find-donors'
  | 'register-donor'
  | 'emergency'
  | 'camps'
  | 'predictor'
  | 'dashboard'
  | 'admin'
  | 'about'
  | 'contact'
  | 'faq'
  | 'privacy';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DonorPublic {
  id: string;
  ownerUid: string;
  displayName: string;
  bloodGroup: BloodGroup;
  state: string;
  city: string;
  areaLabel: string;
  availabilityStatus: AvailabilityStatus;
  lastDonationDate: string;
  verified: boolean;
  isSample: boolean;
  consentToContact: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DonorContactPreference = 'whatsapp_and_call' | 'whatsapp_only' | 'call_only';

export interface DonorPrivate {
  id: string;
  ownerUid: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  donationContactNumber?: string;
  contactPreference?: DonorContactPreference;
  age: number;
  pincode: string;
  consentToContact: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DonorRegistrationInput {
  fullName: string;
  email: string;
  mobileNumber: string;
  donationContactNumber: string;
  contactPreference: DonorContactPreference;
  age: number;
  bloodGroup: BloodGroup;
  state: string;
  city: string;
  area: string;
  pincode: string;
  lastDonationDate: string;
  availabilityStatus: AvailabilityStatus;
  consentToContact: boolean;
}

export type EmergencyStatus = 'active' | 'fulfilled' | 'closed';

export interface EmergencyRequest {
  id: string;
  requesterUid: string;
  patientName: string;
  requiredBloodGroup: BloodGroup;
  hospitalName: string;
  city: string;
  hospitalAddress: string;
  contactNumber: string;
  requiredUnits: number;
  emergencyDescription: string;
  status: EmergencyStatus;
  verified: boolean;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmergencyRequestInput {
  patientName: string;
  requiredBloodGroup: BloodGroup;
  hospitalName: string;
  city: string;
  hospitalAddress: string;
  contactNumber: string;
  requiredUnits: number;
  emergencyDescription: string;
}

export type ContactUrgency = 'critical' | 'urgent' | 'planned';
export type ContactRequestStatus = 'pending' | 'approved' | 'declined' | 'connected';

export interface ContactRequest {
  id: string;
  donorId: string;
  donorOwnerUid: string;
  donorDisplayName: string;
  donorBloodGroup: BloodGroup;
  requesterUid: string;
  requesterName: string;
  requesterEmail: string;
  hospitalName: string;
  city: string;
  urgency: ContactUrgency;
  message: string;
  status: ContactRequestStatus;
  sharedContact: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  userId: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'new' | 'reviewed';
  createdAt?: unknown;
}

export interface PublicStats {
  totalConnections: number;
  updatedAt?: unknown;
}

export interface PredictorLowAlert {
  bloodGroup: string;
  city: string;
  severity: string;
  reason: string;
  recommendation: string;
}

export interface PredictorCityDemand {
  city: string;
  riskLevel: string;
  note: string;
}

export interface PredictorAnalysis {
  headlineSummary: string;
  lowAvailabilityAlerts: PredictorLowAlert[];
  highDemandCities: PredictorCityDemand[];
  smartSuggestions: string[];
  disclaimer: string;
}

export type HospitalSector = 'Government' | 'Private';
export type HospitalCostTier = 'Cheap' | 'Moderate' | 'Expensive';
export type FacilityCategory = 'Hospital' | 'Blood Bank';

export interface NearbyHospital {
  name: string;
  facilityCategory: FacilityCategory;
  sector: HospitalSector;
  costTier: HospitalCostTier;
  costLabel: string;
  distanceKm: number;
  address: string;
  hasBloodBank: boolean;
  emergency24x7: boolean;
  specialtyNote: string;
  latitude?: number;
  longitude?: number;
}

export type BloodCampStatus = 'upcoming' | 'completed' | 'cancelled';

export interface BloodCamp {
  id: string;
  organizerUid: string;
  organizerName: string;
  title: string;
  city: string;
  venue: string;
  campDate: string;
  timing: string;
  contactNumber: string;
  status: BloodCampStatus;
  verified: boolean;
  isSample: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BloodCampInput {
  organizerName: string;
  title: string;
  city: string;
  venue: string;
  campDate: string;
  timing: string;
  contactNumber: string;
}

export interface NearbyHospitalLocationInput {
  state?: string;
  city?: string;
  area?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
}

export interface GroundingSourceLink {
  title: string;
  uri: string;
}

export interface NearbyHospitalsResponse {
  locationLabel: string;
  centerLat?: number;
  centerLon?: number;
  hospitals: NearbyHospital[];
  sources: GroundingSourceLink[];
  disclaimer: string;
}

// Validation limits synchronized with firebase-blueprint.json
export const FIELD_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 100,
  DISPLAY_NAME_MAX: 80,
  EMAIL_MAX: 160,
  MOBILE_MIN: 7,
  MOBILE_MAX: 20,
  AGE_MIN: 18,
  AGE_MAX: 65,
  STATE_MAX: 80,
  CITY_MAX: 80,
  AREA_MAX: 100,
  PINCODE_MIN: 3,
  PINCODE_MAX: 12,
  HOSPITAL_MAX: 120,
  ADDRESS_MAX: 200,
  UNITS_MIN: 1,
  UNITS_MAX: 20,
  DESCRIPTION_MAX: 600,
  MESSAGE_MAX: 500,
} as const;

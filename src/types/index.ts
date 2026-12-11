export type UserRole = 'donor' | 'ngo' | 'volunteer' | 'admin';

export type FoodCategory =
  | 'Prepared Meals'
  | 'Bakery & Bread'
  | 'Fresh Produce'
  | 'Dairy & Chilled'
  | 'Packaged & Dry'
  | 'Beverages';

export type DonationUnit = 'kg' | 'meals' | 'trays' | 'boxes' | 'liters';

export type DonationStatus =
  | 'AVAILABLE'
  | 'REQUESTED'
  | 'ACCEPTED'
  | 'PICKUP SCHEDULED'
  | 'COLLECTED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED';

export type RequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export type VolunteerTaskStatus =
  | 'OPEN'
  | 'PICKUP SCHEDULED'
  | 'COLLECTED'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED';

export type AppRoute =
  | 'landing'
  | 'auth'
  | 'role-select'
  | 'donor-dashboard'
  | 'ngo-dashboard'
  | 'volunteer-dashboard'
  | 'donations'
  | 'add-donation'
  | 'donation-details'
  | 'smart-matching'
  | 'live-map'
  | 'requests'
  | 'tracking'
  | 'analytics'
  | 'profile'
  | 'admin';

export interface UserProfile {
  userId: string;
  fullName: string;
  email: string;
  phone?: string;
  role: UserRole;
  organisationName?: string;
  address?: string;
  city?: string;
  lat?: number;
  lng?: number;
  preferredCategories?: FoodCategory[];
  capacityKg?: number;
  availabilityStatus?: 'available' | 'busy' | 'offline';
  vehicleType?: string;
  bio?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface OrganisationProfile {
  orgId: string;
  ownerId: string;
  name: string;
  orgType: 'donor' | 'ngo';
  categoryPreferences: FoodCategory[];
  capacityKg: number;
  availability: 'open' | 'limited' | 'closed';
  pickupHours: string;
  address: string;
  city: string;
  lat?: number;
  lng?: number;
  verified: boolean;
  isSample?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DonationListing {
  donationId: string;
  donorId: string;
  donorName: string;
  foodName: string;
  category: FoodCategory;
  description: string;
  tags: string[];
  imageUrl: string;
  quantity: number;
  unit: DonationUnit;
  estimatedKg: number;
  preparedAt: string;
  pickupDeadline: string;
  storageCondition: string;
  handlingNotes?: string;
  safetyConfirmed: boolean;
  pickupAddress: string;
  lat?: number;
  lng?: number;
  status: DonationStatus;
  acceptedRequestId?: string;
  acceptedNgoId?: string;
  acceptedNgoName?: string;
  assignedVolunteerId?: string;
  assignedVolunteerName?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DonationRequest {
  requestId: string;
  donationId: string;
  donorId: string;
  ngoId: string;
  ngoName: string;
  foodName: string;
  requestedQuantity: number;
  pickupWindow: string;
  notes?: string;
  status: RequestStatus;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface VolunteerTask {
  taskId: string;
  donationId: string;
  donorId: string;
  donorName: string;
  ngoId: string;
  ngoName: string;
  volunteerId?: string;
  volunteerName?: string;
  foodName: string;
  quantityLabel: string;
  pickupAddress: string;
  pickupLat?: number;
  pickupLng?: number;
  dropoffAddress: string;
  dropoffLat?: number;
  dropoffLng?: number;
  pickupDeadline: string;
  status: VolunteerTaskStatus;
  deliveryNotes?: string;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  notificationId: string;
  userId: string;
  type: 'request' | 'accepted' | 'pickup' | 'delivered' | 'completed' | 'system';
  title: string;
  message: string;
  read: boolean;
  linkRoute?: AppRoute;
  createdAt: string;
}

export interface ImpactRecord {
  recordId: string;
  donationId: string;
  donorId: string;
  donorName: string;
  ngoId: string;
  ngoName: string;
  volunteerId?: string;
  category: FoodCategory;
  quantityKg: number;
  estimatedMeals: number;
  estimatedCo2Kg: number;
  isSample?: boolean;
  completedAt: string;
}

export interface MatchScoreBreakdown {
  proximity: number; // 0-30
  category: number; // 0-20
  quantity: number; // 0-20
  availability: number; // 0-15
  timing: number; // 0-15
}

export interface MatchRecommendation {
  ngo: OrganisationProfile;
  totalScore: number; // 0-100
  distanceKm: number | null;
  hoursUntilDeadline: number;
  urgencyLevel: 'Critical' | 'High' | 'Moderate';
  breakdown: MatchScoreBreakdown;
  reasons: string[];
}

export interface FoodRecognitionResult {
  foodName: string;
  category: FoodCategory;
  description: string;
  tags: string[];
  suggestedStorage: string;
  safetyDisclaimer: string;
}

export interface ImpactInsightResult {
  executiveSummary: string;
  keyFindings: string[];
  operationalRecommendations: string[];
  assumptionsNote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

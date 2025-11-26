import { Request } from 'express';

// User Types
export interface IUser {
  _id: string;
  email: string;
  password: string;
  name: string;
  phoneNumber?: string;
  preferences: UserPreferences;
  deviceHistory: DeviceInfo[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UserPreferences {
  travelStyle?: 'budget' | 'moderate' | 'luxury';
  interests?: string[];
  pace?: 'relaxed' | 'moderate' | 'packed';
  accommodation?: 'hostel' | 'hotel' | 'resort' | 'apartment';
  dietary?: string[];
  language?: string;
  currency?: string;
}

export interface DeviceInfo {
  deviceId: string;
  deviceType: string;
  lastLogin: Date;
  ipAddress: string;
}

// Trip Types
export interface ITrip {
  _id: string;
  userId: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  budget: Budget;
  travelers: number;
  preferences: TripPreferences;
  constraints?: TripConstraints;
  itinerary: Itinerary;
  status: 'planning' | 'confirmed' | 'active' | 'completed' | 'cancelled';
  notes: TripNote[];
  costTracking: CostTracking;
  createdAt: Date;
  updatedAt: Date;
}

export interface Budget {
  amount: number;
  currency: string;
  breakdown?: {
    accommodation?: number;
    food?: number;
    activities?: number;
    transport?: number;
    miscellaneous?: number;
  };
}

export interface TripPreferences {
  travelStyle?: 'budget' | 'moderate' | 'luxury';
  interests?: string[];
  pace?: 'relaxed' | 'moderate' | 'packed';
  accommodation?: 'hostel' | 'hotel' | 'resort' | 'apartment';
  dietary?: string[];
}

export interface TripConstraints {
  mustVisit?: string[];
  avoid?: string[];
  accessibility?: boolean;
}

export interface Itinerary {
  days: DayPlan[];
  generatedAt: Date;
  optimizedAt?: Date;
  version: number;
}

export interface DayPlan {
  day: number;
  date: Date;
  activities: Activity[];
  estimatedCost: number;
  weather?: WeatherInfo;
}

export interface Activity {
  id: string;
  name: string;
  type: 'attraction' | 'restaurant' | 'transport' | 'accommodation' | 'custom';
  location: Location;
  startTime: string;
  endTime: string;
  duration: number; // in minutes
  cost: number;
  description?: string;
  bookingInfo?: BookingInfo;
  notes?: string[];
}

export interface Location {
  name: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  placeId?: string;
}

export interface BookingInfo {
  required: boolean;
  url?: string;
  reference?: string;
  status?: 'pending' | 'confirmed' | 'cancelled';
}

export interface TripNote {
  id: string;
  content: string;
  type: 'general' | 'activity' | 'reminder' | 'warning';
  activityId?: string;
  createdAt: Date;
}

export interface CostTracking {
  planned: number;
  actual: number;
  currency: string;
  expenses: Expense[];
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  description: string;
  date: Date;
}

// Weather Types
export interface WeatherInfo {
  temperature: number;
  feelsLike: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  precipitation: number;
  icon: string;
  alerts?: WeatherAlert[];
}

export interface WeatherAlert {
  severity: 'low' | 'medium' | 'high';
  event: string;
  description: string;
  start: Date;
  end: Date;
}

// Provider Response Types
export interface PlaceDetails {
  placeId: string;
  name: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  rating?: number;
  priceLevel?: number;
  types?: string[];
  photos?: string[];
  openingHours?: {
    openNow: boolean;
    periods?: Array<{
      open: { day: number; time: string };
      close: { day: number; time: string };
    }>;
  };
  reviews?: Array<{
    author: string;
    rating: number;
    text: string;
    time: Date;
  }>;
}

export interface FlightResult {
  id: string;
  airline: string;
  flightNumber: string;
  origin: string;
  destination: string;
  departure: Date;
  arrival: Date;
  duration: number; // in minutes
  price: number;
  currency: string;
  bookingUrl?: string;
}

export interface HotelResult {
  id: string;
  name: string;
  address: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  rating: number;
  pricePerNight: number;
  currency: string;
  amenities: string[];
  photos: string[];
  bookingUrl?: string;
}

export interface CurrencyConversion {
  from: string;
  to: string;
  rate: number;
  amount: number;
  converted: number;
  timestamp: Date;
}

// AI Agent Types
export interface AgentContext {
  userId: string;
  tripId?: string;
  destination: string;
  dateRange: {
    start: Date;
    end: Date;
  };
  budget: Budget;
  travelers: number;
  preferences: TripPreferences;
  constraints?: TripConstraints;
}

export interface AgentResult {
  success: boolean;
  data?: unknown;
  error?: string;
  tokensUsed?: {
    input: number;
    output: number;
  };
  cost?: number;
  executionTime: number;
}

export interface DestinationAnalysis {
  destination: string;
  insights: {
    bestTimeToVisit: string;
    climate: string;
    localCurrency: string;
    language: string;
    visa Requirements: string;
    safety: string;
    highlights: string[];
  };
  recommendations: string[];
}

export interface ItineraryGeneration {
  itinerary: Itinerary;
  summary: string;
  highlights: string[];
  warnings: string[];
}

// Queue Types
export interface QueueJob<T = unknown> {
  id: string;
  name: string;
  data: T;
  opts?: {
    priority?: number;
    delay?: number;
    attempts?: number;
    backoff?: number | { type: string; delay: number };
  };
}

export interface TripGenerationJobData {
  userId: string;
  tripId: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  budget: Budget;
  travelers: number;
  preferences: TripPreferences;
  constraints?: TripConstraints;
}

export interface PriceMonitoringJobData {
  tripId: string;
  flights: string[];
  hotels: string[];
}

export interface WeatherAlertJobData {
  tripId: string;
  userId: string;
  destination: string;
  dates: Date[];
}

// WhatsApp Types
export interface WhatsAppMessage {
  from: string;
  to: string;
  body: string;
  mediaUrl?: string;
  location?: {
    latitude: number;
    longitude: number;
  };
  timestamp: Date;
}

export interface WhatsAppIntent {
  type: 'weather' | 'navigation' | 'plan' | 'query' | 'update' | 'help';
  confidence: number;
  entities: Record<string, unknown>;
  action?: string;
}

export interface WhatsAppResponse {
  to: string;
  body: string;
  mediaUrl?: string;
}

// Request Extensions
export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

// API Response Types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  error?: {
    code: string;
    message: string;
    details?: unknown;
  };
  metadata?: {
    page?: number;
    limit?: number;
    total?: number;
    timestamp: Date;
  };
}

// Cost Types
export interface AICallCost {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
}

export interface ExternalAPICost {
  provider: string;
  endpoint: string;
  cost: number;
}


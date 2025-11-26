// Common types and interfaces

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginationParams {
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Trip related types
export interface TripPreferences {
  food?: string[];
  nature?: boolean;
  nightlife?: boolean;
  culture?: boolean;
  adventure?: boolean;
  relaxation?: boolean;
  budget?: number;
  duration?: number;
}

export interface Activity {
  name: string;
  type: string;
  location: string;
  startTime: string;
  endTime: string;
  cost: number;
  description?: string;
}

export interface DayPlan {
  day: number;
  date: string;
  activities: Activity[];
  totalCost: number;
  notes?: string;
}

export interface TripStatus {
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress?: number;
  message?: string;
}

// Agent types
export interface AgentInput {
  [key: string]: unknown;
}

export interface AgentOutput {
  success: boolean;
  data: unknown;
  metadata?: {
    [key: string]: unknown;
  };
}

// Destination Analyzer Agent
export interface DestinationAnalyzerInput {
  destination: string;
  travelDates: {
    start: string;
    end: string;
  };
}

export interface DestinationAnalyzerOutput {
  weather: {
    averageTemp: number;
    conditions: string;
    season: string;
  };
  popularity: {
    score: number;
    peakSeason: string;
    recommendations: string[];
  };
  bestTimeToVisit: string;
  insights: string[];
}

// Flight + Hotel Price Agent
export interface FlightHotelPriceInput {
  origin: string;
  destination: string;
  dates: {
    departure: string;
    return: string;
  };
  passengers: number;
}

export interface FlightHotelPriceOutput {
  flights: {
    price: number;
    airline: string;
    departureTime: string;
    arrivalTime: string;
    duration: string;
  }[];
  hotels: {
    name: string;
    price: number;
    rating: number;
    location: string;
  }[];
  totalEstimatedCost: number;
}

// Itinerary Generator Agent
export interface ItineraryGeneratorInput {
  destination: string;
  duration: number;
  preferences: TripPreferences;
  budget: number;
  availableActivities: Activity[];
}

export interface ItineraryGeneratorOutput {
  itinerary: DayPlan[];
  totalCost: number;
  recommendations: string[];
}

// Constraint Validator Agent
export interface ConstraintValidatorInput {
  itinerary: DayPlan[];
  budget: number;
  preferences: TripPreferences;
  timeConstraints?: {
    [key: string]: string;
  };
}

export interface ConstraintValidatorOutput {
  isValid: boolean;
  violations: {
    type: string;
    message: string;
    severity: 'error' | 'warning';
  }[];
  suggestions: string[];
}

// Optimizer Agent
export interface OptimizerInput {
  itinerary: DayPlan[];
  preferences: TripPreferences;
  budget: number;
}

export interface OptimizerOutput {
  optimizedItinerary: DayPlan[];
  improvements: string[];
  costSavings: number;
  timeOptimizations: string[];
}


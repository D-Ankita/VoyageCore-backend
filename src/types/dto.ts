// DTOs (Data Transfer Objects) for request/response validation

export interface CreateTripDto {
  userId: string;
  destination: string;
  startDate: string;
  endDate: string;
  budget: number;
  preferences: {
    food?: string[];
    nature?: boolean;
    nightlife?: boolean;
    culture?: boolean;
    adventure?: boolean;
    relaxation?: boolean;
  };
  passengers?: number;
}

export interface UpdateTripDto {
  destination?: string;
  startDate?: string;
  endDate?: string;
  budget?: number;
  preferences?: {
    food?: string[];
    nature?: boolean;
    nightlife?: boolean;
    culture?: boolean;
    adventure?: boolean;
    relaxation?: boolean;
  };
}

export interface RegisterUserDto {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export interface LoginUserDto {
  email: string;
  password: string;
}

export interface UpdatePreferencesDto {
  food?: string[];
  nature?: boolean;
  nightlife?: boolean;
  culture?: boolean;
  adventure?: boolean;
  relaxation?: boolean;
  budget?: number;
}


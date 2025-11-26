import mongoose, { Schema, Document } from 'mongoose';
import {
  ITrip,
  Budget,
  TripPreferences,
  TripConstraints,
  Itinerary,
  DayPlan,
  Activity,
  Location,
  BookingInfo,
  TripNote,
  CostTracking,
  Expense,
  WeatherInfo,
  WeatherAlert,
} from '../types';

interface ITripDocument extends Omit<ITrip, '_id'>, Document {}

const locationSchema = new Schema<Location>({
  name: { type: String, required: true },
  address: { type: String, required: true },
  coordinates: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  placeId: { type: String },
});

const bookingInfoSchema = new Schema<BookingInfo>({
  required: { type: Boolean, required: true },
  url: { type: String },
  reference: { type: String },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled'],
  },
});

const activitySchema = new Schema<Activity>({
  id: { type: String, required: true },
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['attraction', 'restaurant', 'transport', 'accommodation', 'custom'],
    required: true,
  },
  location: { type: locationSchema, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  duration: { type: Number, required: true },
  cost: { type: Number, required: true },
  description: { type: String },
  bookingInfo: { type: bookingInfoSchema },
  notes: [{ type: String }],
});

const weatherAlertSchema = new Schema<WeatherAlert>({
  severity: {
    type: String,
    enum: ['low', 'medium', 'high'],
    required: true,
  },
  event: { type: String, required: true },
  description: { type: String, required: true },
  start: { type: Date, required: true },
  end: { type: Date, required: true },
});

const weatherInfoSchema = new Schema<WeatherInfo>({
  temperature: { type: Number, required: true },
  feelsLike: { type: Number, required: true },
  condition: { type: String, required: true },
  humidity: { type: Number, required: true },
  windSpeed: { type: Number, required: true },
  precipitation: { type: Number, required: true },
  icon: { type: String, required: true },
  alerts: [weatherAlertSchema],
});

const dayPlanSchema = new Schema<DayPlan>({
  day: { type: Number, required: true },
  date: { type: Date, required: true },
  activities: [activitySchema],
  estimatedCost: { type: Number, required: true },
  weather: { type: weatherInfoSchema },
});

const itinerarySchema = new Schema<Itinerary>({
  days: [dayPlanSchema],
  generatedAt: { type: Date, required: true },
  optimizedAt: { type: Date },
  version: { type: Number, required: true, default: 1 },
});

const budgetSchema = new Schema<Budget>({
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  breakdown: {
    accommodation: { type: Number },
    food: { type: Number },
    activities: { type: Number },
    transport: { type: Number },
    miscellaneous: { type: Number },
  },
});

const tripPreferencesSchema = new Schema<TripPreferences>({
  travelStyle: {
    type: String,
    enum: ['budget', 'moderate', 'luxury'],
  },
  interests: [{ type: String }],
  pace: {
    type: String,
    enum: ['relaxed', 'moderate', 'packed'],
  },
  accommodation: {
    type: String,
    enum: ['hostel', 'hotel', 'resort', 'apartment'],
  },
  dietary: [{ type: String }],
});

const tripConstraintsSchema = new Schema<TripConstraints>({
  mustVisit: [{ type: String }],
  avoid: [{ type: String }],
  accessibility: { type: Boolean },
});

const tripNoteSchema = new Schema<TripNote>({
  id: { type: String, required: true },
  content: { type: String, required: true },
  type: {
    type: String,
    enum: ['general', 'activity', 'reminder', 'warning'],
    required: true,
  },
  activityId: { type: String },
  createdAt: { type: Date, required: true, default: Date.now },
});

const expenseSchema = new Schema<Expense>({
  id: { type: String, required: true },
  category: { type: String, required: true },
  amount: { type: Number, required: true },
  description: { type: String, required: true },
  date: { type: Date, required: true },
});

const costTrackingSchema = new Schema<CostTracking>({
  planned: { type: Number, required: true },
  actual: { type: Number, required: true, default: 0 },
  currency: { type: String, required: true },
  expenses: [expenseSchema],
});

const tripSchema = new Schema<ITripDocument>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    destination: {
      type: String,
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    endDate: {
      type: Date,
      required: true,
    },
    budget: {
      type: budgetSchema,
      required: true,
    },
    travelers: {
      type: Number,
      required: true,
      min: 1,
    },
    preferences: {
      type: tripPreferencesSchema,
      default: {},
    },
    constraints: {
      type: tripConstraintsSchema,
    },
    itinerary: {
      type: itinerarySchema,
      required: true,
    },
    status: {
      type: String,
      enum: ['planning', 'confirmed', 'active', 'completed', 'cancelled'],
      default: 'planning',
    },
    notes: [tripNoteSchema],
    costTracking: {
      type: costTrackingSchema,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better query performance
tripSchema.index({ userId: 1, startDate: -1 });
tripSchema.index({ status: 1 });
tripSchema.index({ destination: 1 });

export const Trip = mongoose.model<ITripDocument>('Trip', tripSchema);
export default Trip;


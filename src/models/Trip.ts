import mongoose, { Schema, Document } from 'mongoose';
import { DayPlan, TripStatus } from '../types';

export interface ITrip extends Document {
  userId: mongoose.Types.ObjectId;
  destination: string;
  startDate: Date;
  endDate: Date;
  budget: number;
  preferences: {
    food?: string[];
    nature?: boolean;
    nightlife?: boolean;
    culture?: boolean;
    adventure?: boolean;
    relaxation?: boolean;
  };
  itinerary?: DayPlan[];
  status: TripStatus;
  totalCost?: number;
  passengers?: number;
  createdAt: Date;
  updatedAt: Date;
}

const ActivitySchema = new Schema(
  {
    name: { type: String, required: true },
    type: { type: String, required: true },
    location: { type: String, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    cost: { type: Number, required: true, default: 0 },
    description: String,
  },
  { _id: false }
);

const DayPlanSchema = new Schema(
  {
    day: { type: Number, required: true },
    date: { type: String, required: true },
    activities: [ActivitySchema],
    totalCost: { type: Number, required: true, default: 0 },
    notes: String,
  },
  { _id: false }
);

const TripStatusSchema = new Schema(
  {
    status: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    progress: Number,
    message: String,
  },
  { _id: false }
);

const TripSchema = new Schema<ITrip>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    destination: {
      type: String,
      required: true,
      trim: true,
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
      type: Number,
      required: true,
      min: 0,
    },
    preferences: {
      food: [String],
      nature: Boolean,
      nightlife: Boolean,
      culture: Boolean,
      adventure: Boolean,
      relaxation: Boolean,
    },
    itinerary: [DayPlanSchema],
    status: {
      type: TripStatusSchema,
      default: { status: 'pending' },
    },
    totalCost: Number,
    passengers: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  {
    timestamps: true,
  }
);

TripSchema.index({ userId: 1, createdAt: -1 });
TripSchema.index({ status: 1 });

export const Trip = mongoose.model<ITrip>('Trip', TripSchema);


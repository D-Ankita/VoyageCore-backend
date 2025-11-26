import mongoose, { Schema, Document } from 'mongoose';

export interface IPricingSnapshot extends Document {
  tripId: mongoose.Types.ObjectId;
  flightPrice: number;
  hotelPrice: number;
  activityPrice: number;
  totalPrice: number;
  currency: string;
  snapshotDate: Date;
  metadata?: {
    [key: string]: unknown;
  };
  createdAt: Date;
}

const PricingSnapshotSchema = new Schema<IPricingSnapshot>(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
    },
    flightPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    hotelPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    activityPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'USD',
    },
    snapshotDate: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

PricingSnapshotSchema.index({ tripId: 1, snapshotDate: -1 });

export const PricingSnapshot = mongoose.model<IPricingSnapshot>(
  'PricingSnapshot',
  PricingSnapshotSchema
);


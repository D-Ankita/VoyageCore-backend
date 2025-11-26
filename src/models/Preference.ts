import mongoose, { Schema, Document } from 'mongoose';

export interface IPreference extends Document {
  userId: mongoose.Types.ObjectId;
  food: string[];
  nature: boolean;
  nightlife: boolean;
  culture: boolean;
  adventure: boolean;
  relaxation: boolean;
  budget: number;
  createdAt: Date;
  updatedAt: Date;
}

const PreferenceSchema = new Schema<IPreference>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    food: {
      type: [String],
      default: [],
    },
    nature: {
      type: Boolean,
      default: false,
    },
    nightlife: {
      type: Boolean,
      default: false,
    },
    culture: {
      type: Boolean,
      default: false,
    },
    adventure: {
      type: Boolean,
      default: false,
    },
    relaxation: {
      type: Boolean,
      default: false,
    },
    budget: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

PreferenceSchema.index({ userId: 1 });

export const Preference = mongoose.model<IPreference>('Preference', PreferenceSchema);


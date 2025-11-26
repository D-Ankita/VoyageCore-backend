import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { IUser, UserPreferences, DeviceInfo } from '../types';

interface IUserDocument extends Omit<IUser, '_id'>, Document {
  comparePassword(candidatePassword: string): Promise<boolean>;
}

const deviceInfoSchema = new Schema<DeviceInfo>({
  deviceId: { type: String, required: true },
  deviceType: { type: String, required: true },
  lastLogin: { type: Date, required: true },
  ipAddress: { type: String, required: true },
});

const userPreferencesSchema = new Schema<UserPreferences>({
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
  language: { type: String },
  currency: { type: String },
});

const userSchema = new Schema<IUserDocument>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: true,
      minlength: 8,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    phoneNumber: {
      type: String,
      trim: true,
    },
    preferences: {
      type: userPreferencesSchema,
      default: {},
    },
    deviceHistory: [deviceInfoSchema],
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }

  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Method to compare passwords
userSchema.methods.comparePassword = async function (
  candidatePassword: string
): Promise<boolean> {
  return bcrypt.compare(candidatePassword, this.password);
};

// Remove password from JSON responses
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

export const User = mongoose.model<IUserDocument>('User', userSchema);
export default User;


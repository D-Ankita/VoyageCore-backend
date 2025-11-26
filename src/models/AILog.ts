import mongoose, { Schema, Document } from 'mongoose';

interface IAILog extends Document {
  userId: string;
  tripId?: string;
  agentName: string;
  provider: string;
  model: string;
  input: {
    prompt: string;
    tokens: number;
  };
  output: {
    response: string;
    tokens: number;
  };
  cost: number;
  executionTime: number;
  success: boolean;
  error?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const aiLogSchema = new Schema<IAILog>(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    tripId: {
      type: String,
      index: true,
    },
    agentName: {
      type: String,
      required: true,
      index: true,
    },
    provider: {
      type: String,
      required: true,
      enum: ['openai', 'anthropic', 'google'],
    },
    model: {
      type: String,
      required: true,
    },
    input: {
      prompt: { type: String, required: true },
      tokens: { type: Number, required: true },
    },
    output: {
      response: { type: String, required: true },
      tokens: { type: Number, required: true },
    },
    cost: {
      type: Number,
      required: true,
    },
    executionTime: {
      type: Number,
      required: true,
    },
    success: {
      type: Boolean,
      required: true,
    },
    error: {
      type: String,
    },
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for analytics
aiLogSchema.index({ createdAt: -1 });
aiLogSchema.index({ provider: 1, createdAt: -1 });

export const AILog = mongoose.model<IAILog>('AILog', aiLogSchema);
export default AILog;


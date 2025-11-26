import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentRunLog extends Document {
  tripId: mongoose.Types.ObjectId;
  agentName: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  input: {
    [key: string]: unknown;
  };
  output?: {
    [key: string]: unknown;
  };
  error?: string;
  executionTime?: number; // in milliseconds
  metadata?: {
    [key: string]: unknown;
  };
  createdAt: Date;
  updatedAt: Date;
}

const AgentRunLogSchema = new Schema<IAgentRunLog>(
  {
    tripId: {
      type: Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
    },
    agentName: {
      type: String,
      required: true,
      enum: [
        'DestinationAnalyzer',
        'FlightHotelPrice',
        'ItineraryGenerator',
        'ConstraintValidator',
        'Optimizer',
      ],
    },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'pending',
    },
    input: {
      type: Schema.Types.Mixed,
      required: true,
    },
    output: {
      type: Schema.Types.Mixed,
    },
    error: String,
    executionTime: Number,
    metadata: {
      type: Schema.Types.Mixed,
    },
  },
  {
    timestamps: true,
  }
);

AgentRunLogSchema.index({ tripId: 1, createdAt: -1 });
AgentRunLogSchema.index({ agentName: 1, status: 1 });

export const AgentRunLog = mongoose.model<IAgentRunLog>('AgentRunLog', AgentRunLogSchema);


import Joi from 'joi';

export const userRegistrationSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).required(),
  name: Joi.string().min(2).max(100).required(),
  phoneNumber: Joi.string().optional(),
});

export const userLoginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

export const tripCreationSchema = Joi.object({
  destination: Joi.string().required(),
  startDate: Joi.date().iso().required(),
  endDate: Joi.date().iso().greater(Joi.ref('startDate')).required(),
  budget: Joi.object({
    amount: Joi.number().positive().required(),
    currency: Joi.string().length(3).uppercase().required(),
  }).required(),
  travelers: Joi.number().integer().min(1).max(20).required(),
  preferences: Joi.object({
    travelStyle: Joi.string().valid('budget', 'moderate', 'luxury').optional(),
    interests: Joi.array().items(Joi.string()).optional(),
    pace: Joi.string().valid('relaxed', 'moderate', 'packed').optional(),
    accommodation: Joi.string().valid('hostel', 'hotel', 'resort', 'apartment').optional(),
    dietary: Joi.array().items(Joi.string()).optional(),
  }).optional(),
  constraints: Joi.object({
    mustVisit: Joi.array().items(Joi.string()).optional(),
    avoid: Joi.array().items(Joi.string()).optional(),
    accessibility: Joi.boolean().optional(),
  }).optional(),
});

export const tripUpdateSchema = Joi.object({
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  budget: Joi.object({
    amount: Joi.number().positive().required(),
    currency: Joi.string().length(3).uppercase().required(),
  }).optional(),
  preferences: Joi.object({
    travelStyle: Joi.string().valid('budget', 'moderate', 'luxury').optional(),
    interests: Joi.array().items(Joi.string()).optional(),
    pace: Joi.string().valid('relaxed', 'moderate', 'packed').optional(),
    accommodation: Joi.string().valid('hostel', 'hotel', 'resort', 'apartment').optional(),
    dietary: Joi.array().items(Joi.string()).optional(),
  }).optional(),
}).min(1);

export const noteCreationSchema = Joi.object({
  content: Joi.string().min(1).max(2000).required(),
  type: Joi.string().valid('general', 'activity', 'reminder', 'warning').required(),
  activityId: Joi.string().optional(),
});

export const userPreferencesSchema = Joi.object({
  travelStyle: Joi.string().valid('budget', 'moderate', 'luxury').optional(),
  interests: Joi.array().items(Joi.string()).optional(),
  pace: Joi.string().valid('relaxed', 'moderate', 'packed').optional(),
  accommodation: Joi.string().valid('hostel', 'hotel', 'resort', 'apartment').optional(),
  dietary: Joi.array().items(Joi.string()).optional(),
  language: Joi.string().optional(),
  currency: Joi.string().length(3).uppercase().optional(),
}).min(1);

export const validate = <T>(schema: Joi.Schema, data: unknown): T => {
  const { error, value } = schema.validate(data, { abortEarly: false, stripUnknown: true });

  if (error) {
    const messages = error.details.map((detail) => detail.message).join(', ');
    throw new Error(messages);
  }

  return value as T;
};


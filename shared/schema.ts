import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const analysisSession = pgTable("analysis_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id"),
  startTime: timestamp("start_time").defaultNow().notNull(),
  endTime: timestamp("end_time"),
  totalPredictions: integer("total_predictions").default(0),
  averageConfidence: integer("average_confidence").default(0),
  sessionData: jsonb("session_data"),
});

export const prediction = pgTable("predictions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionId: varchar("session_id").references(() => analysisSession.id),
  timestamp: timestamp("timestamp").defaultNow().notNull(),
  emotion: text("emotion").notNull(),
  sentiment: text("sentiment").notNull(),
  predictionText: text("prediction_text").notNull(),
  confidence: integer("confidence").notNull(),
  facialExpression: text("facial_expression"),
  audioSentiment: text("audio_sentiment"),
  engagementLevel: text("engagement_level"),
});

export const insertAnalysisSessionSchema = createInsertSchema(analysisSession).omit({
  id: true,
  startTime: true,
});

export const insertPredictionSchema = createInsertSchema(prediction).omit({
  id: true,
  timestamp: true,
});

export type InsertAnalysisSession = z.infer<typeof insertAnalysisSessionSchema>;
export type InsertPrediction = z.infer<typeof insertPredictionSchema>;
export type AnalysisSession = typeof analysisSession.$inferSelect;
export type Prediction = typeof prediction.$inferSelect;

export const EmotionEnum = z.enum([
  'happy', 'sad', 'surprised', 'neutral', 'angry', 'fearful', 'disgusted',
  'confused', 'disbelief', 'contempt', 'bored', 'amused', 'excited', 
  'worried', 'skeptical', 'impressed', 'shocked', 'frustrated'
]);
export const SentimentEnum = z.enum(['positive', 'negative', 'neutral', 'mixed']);
export const EngagementEnum = z.enum(['low', 'medium', 'high', 'very-high']);

export type Emotion = z.infer<typeof EmotionEnum>;
export type Sentiment = z.infer<typeof SentimentEnum>;
export type Engagement = z.infer<typeof EngagementEnum>;

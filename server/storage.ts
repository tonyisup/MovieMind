import { type AnalysisSession, type InsertAnalysisSession, type Prediction, type InsertPrediction } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  createAnalysisSession(session: InsertAnalysisSession): Promise<AnalysisSession>;
  getAnalysisSession(id: string): Promise<AnalysisSession | undefined>;
  updateAnalysisSession(id: string, updates: Partial<AnalysisSession>): Promise<AnalysisSession | undefined>;
  createPrediction(prediction: InsertPrediction): Promise<Prediction>;
  getPredictionsBySession(sessionId: string): Promise<Prediction[]>;
  getRecentPredictions(sessionId: string, limit?: number): Promise<Prediction[]>;
}

export class MemStorage implements IStorage {
  private sessions: Map<string, AnalysisSession>;
  private predictions: Map<string, Prediction>;

  constructor() {
    this.sessions = new Map();
    this.predictions = new Map();
  }

  async createAnalysisSession(insertSession: InsertAnalysisSession): Promise<AnalysisSession> {
    const id = randomUUID();
    const session: AnalysisSession = {
      id,
      userId: insertSession.userId ?? null,
      startTime: new Date(),
      endTime: null,
      totalPredictions: insertSession.totalPredictions ?? 0,
      averageConfidence: insertSession.averageConfidence ?? 0,
      sessionData: insertSession.sessionData ?? null,
    };
    this.sessions.set(id, session);
    return session;
  }

  async getAnalysisSession(id: string): Promise<AnalysisSession | undefined> {
    return this.sessions.get(id);
  }

  async updateAnalysisSession(id: string, updates: Partial<AnalysisSession>): Promise<AnalysisSession | undefined> {
    const session = this.sessions.get(id);
    if (!session) return undefined;
    
    const updatedSession = { ...session, ...updates };
    this.sessions.set(id, updatedSession);
    return updatedSession;
  }

  async createPrediction(insertPrediction: InsertPrediction): Promise<Prediction> {
    const id = randomUUID();
    const prediction: Prediction = {
      id,
      sessionId: insertPrediction.sessionId ?? null,
      timestamp: new Date(),
      emotion: insertPrediction.emotion,
      sentiment: insertPrediction.sentiment,
      predictionText: insertPrediction.predictionText,
      confidence: insertPrediction.confidence,
      facialExpression: insertPrediction.facialExpression ?? null,
      audioSentiment: insertPrediction.audioSentiment ?? null,
      engagementLevel: insertPrediction.engagementLevel ?? null,
    };
    this.predictions.set(id, prediction);
    return prediction;
  }

  async getPredictionsBySession(sessionId: string): Promise<Prediction[]> {
    return Array.from(this.predictions.values()).filter(
      (prediction) => prediction.sessionId === sessionId
    );
  }

  async getRecentPredictions(sessionId: string, limit: number = 10): Promise<Prediction[]> {
    const sessionPredictions = await this.getPredictionsBySession(sessionId);
    return sessionPredictions
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())
      .slice(0, limit);
  }
}

export const storage = new MemStorage();

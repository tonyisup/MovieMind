import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertAnalysisSessionSchema, insertPredictionSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);

  // WebSocket server for real-time communication
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  // Store active connections
  const connections = new Map<string, WebSocket>();

  wss.on('connection', (ws, request) => {
    const sessionId = new URL(request.url!, 'http://localhost').searchParams.get('sessionId');
    
    if (sessionId) {
      connections.set(sessionId, ws);
      console.log(`WebSocket connected for session: ${sessionId}`);
    }

    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        
        if (message.type === 'prediction' && sessionId) {
          // Create prediction in storage
          const prediction = await storage.createPrediction({
            sessionId,
            emotion: message.emotion,
            sentiment: message.sentiment,
            predictionText: message.predictionText,
            confidence: message.confidence,
            facialExpression: message.facialExpression,
            audioSentiment: message.audioSentiment,
            engagementLevel: message.engagementLevel,
          });

          // Broadcast to client
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({
              type: 'predictionUpdate',
              prediction
            }));
          }
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (sessionId) {
        connections.delete(sessionId);
        console.log(`WebSocket disconnected for session: ${sessionId}`);
      }
    });
  });

  // REST API endpoints
  app.post('/api/sessions', async (req, res) => {
    try {
      const sessionData = insertAnalysisSessionSchema.parse(req.body);
      const session = await storage.createAnalysisSession(sessionData);
      res.json(session);
    } catch (error) {
      console.error('Create session error:', error);
      res.status(400).json({ message: 'Invalid session data' });
    }
  });

  app.get('/api/sessions/:id', async (req, res) => {
    try {
      const session = await storage.getAnalysisSession(req.params.id);
      if (!session) {
        return res.status(404).json({ message: 'Session not found' });
      }
      res.json(session);
    } catch (error) {
      console.error('Get session error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.patch('/api/sessions/:id', async (req, res) => {
    try {
      const session = await storage.updateAnalysisSession(req.params.id, req.body);
      if (!session) {
        return res.status(404).json({ message: 'Session not found' });
      }
      res.json(session);
    } catch (error) {
      console.error('Update session error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.get('/api/sessions/:id/predictions', async (req, res) => {
    try {
      // DEBUG: Log every request to identify excessive calls
      const timestamp = new Date().toISOString();
      console.log(`[${timestamp}] PREDICTIONS REQUEST for session ${req.params.id} - Caller IP: ${req.ip}`);
      
      // Enable aggressive caching to reduce data usage
      res.set('Cache-Control', 'max-age=30, must-revalidate');
      
      const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
      const predictions = await storage.getRecentPredictions(req.params.id, limit);
      res.json(predictions);
    } catch (error) {
      console.error('Get predictions error:', error);
      res.status(500).json({ message: 'Internal server error' });
    }
  });

  app.post('/api/predictions', async (req, res) => {
    try {
      const predictionData = insertPredictionSchema.parse(req.body);
      const prediction = await storage.createPrediction(predictionData);
      
      // Send real-time update via WebSocket
      const sessionConnection = connections.get(prediction.sessionId!);
      if (sessionConnection && sessionConnection.readyState === WebSocket.OPEN) {
        sessionConnection.send(JSON.stringify({
          type: 'predictionUpdate',
          prediction
        }));
      }
      
      res.json(prediction);
    } catch (error) {
      console.error('Create prediction error:', error);
      res.status(400).json({ message: 'Invalid prediction data' });
    }
  });

  return httpServer;
}

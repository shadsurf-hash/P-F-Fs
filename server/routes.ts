import type { Express } from "express";
import { createServer, type Server } from "node:http";
import path from "node:path";
import { storage } from "./storage";
import { randomUUID } from "crypto";

export async function registerRoutes(app: Express): Promise<Server> {
  app.get("/privacy-policy", (_req, res) => {
    res.sendFile(path.resolve("server/templates/privacy-policy.html"));
  });

  app.get("/terms", (_req, res) => {
    res.sendFile(path.resolve("server/templates/terms.html"));
  });

  app.get("/legal", (_req, res) => {
    res.sendFile(path.resolve("server/templates/legal.html"));
  });

  app.get("/contact", (_req, res) => {
    res.sendFile(path.resolve("server/templates/contact.html"));
  });

  app.get("/user-safety", (_req, res) => {
    res.sendFile(path.resolve("server/templates/user-safety.html"));
  });

  app.get("/community-safety", (_req, res) => {
    res.sendFile(path.resolve("server/templates/community-safety.html"));
  });

  app.post("/api/location", async (req, res) => {
    try {
      const { userId, username, lat, lng, isVerified } = req.body;
      if (!userId || !username || lat == null || lng == null) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      await storage.updateLocation({
        userId,
        username,
        lat: parseFloat(lat),
        lng: parseFloat(lng),
        isActive: true,
        lastUpdated: Date.now(),
        isVerified: !!isVerified,
      });
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.delete("/api/location", async (req, res) => {
    try {
      const { userId } = req.body;
      if (!userId) return res.status(400).json({ error: "Missing userId" });
      await storage.removeLocation(userId);
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/location/nearby", async (req, res) => {
    try {
      const lat = parseFloat(req.query.lat as string);
      const lng = parseFloat(req.query.lng as string);
      const radius = parseFloat(req.query.radius as string) || 1;
      const excludeUserId = req.query.excludeUserId as string;

      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }

      const nearby = await storage.getNearbyUsers(lat, lng, radius, excludeUserId);
      res.json({
        count: nearby.length,
        users: nearby.map(u => ({
          username: u.username,
          distance: Math.round(haversineDistance(lat, lng, u.lat, u.lng) * 1000),
          isVerified: !!u.isVerified,
        })),
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/party", async (req, res) => {
    try {
      const { hostId, hostName, partyName, lat, lng, isVerified } = req.body;
      if (!hostId || !hostName) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const party = await storage.createParty({
        code: "",
        hostId,
        hostName,
        partyName: partyName || undefined,
        isActive: true,
        createdAt: Date.now(),
        lat: lat ? parseFloat(lat) : undefined,
        lng: lng ? parseFloat(lng) : undefined,
      });
      await storage.joinParty({
        roomCode: party.code,
        userId: hostId,
        username: hostName,
        joinedAt: Date.now(),
        isVerified: !!isVerified,
      });
      res.json(party);
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/party/nearby", async (req, res) => {
    try {
      const lat = parseFloat(req.query.lat as string);
      const lng = parseFloat(req.query.lng as string);
      const radius = parseFloat(req.query.radius as string) || 1;

      if (isNaN(lat) || isNaN(lng)) {
        return res.status(400).json({ error: "Invalid coordinates" });
      }

      const rawParties = await storage.getNearbyParties(lat, lng, radius);
      const parties = await Promise.all(rawParties.map(async (p) => {
        const participants = await storage.getPartyParticipants(p.code);
        const dist = p.lat && p.lng
          ? Math.sqrt(Math.pow((p.lat - lat) * 111, 2) + Math.pow((p.lng - lng) * 111 * Math.cos(lat * Math.PI / 180), 2))
          : 0;
        return {
          code: p.code,
          hostName: p.hostName,
          partyName: p.partyName,
          participantCount: participants.length,
          distance: Math.round(dist * 1000) / 1000,
        };
      }));
      res.json({ parties });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/party/join", async (req, res) => {
    try {
      const { code, userId, username, isVerified } = req.body;
      if (!code || !userId || !username) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const party = await storage.getParty(code.toUpperCase());
      if (!party || !party.isActive) {
        return res.status(404).json({ error: "Party not found or has ended" });
      }
      const joined = await storage.joinParty({
        roomCode: party.code,
        userId,
        username,
        joinedAt: Date.now(),
        isVerified: !!isVerified,
      });
      if (!joined) {
        return res.status(400).json({ error: "Could not join party" });
      }
      const participants = await storage.getPartyParticipants(party.code);
      res.json({ party, participantCount: participants.length });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.get("/api/party/:code", async (req, res) => {
    try {
      const code = req.params.code.toUpperCase();
      const party = await storage.getParty(code);
      if (!party) {
        return res.status(404).json({ error: "Party not found" });
      }
      const participants = await storage.getPartyParticipants(code);
      const since = parseInt(req.query.since as string) || 0;
      const signals = await storage.getPartySignals(code, since);
      res.json({
        party,
        participants,
        participantCount: participants.length,
        signals,
      });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/party/:code/location", async (req, res) => {
    try {
      const code = req.params.code.toUpperCase();
      const { userId, lat, lng } = req.body;
      if (!userId || lat == null || lng == null) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const party = await storage.getParty(code);
      if (!party || !party.isActive) {
        return res.status(404).json({ error: "Party not found or has ended" });
      }
      await storage.updateParticipantLocation(code, userId, parseFloat(lat), parseFloat(lng));
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/party/:code/signal", async (req, res) => {
    try {
      const code = req.params.code.toUpperCase();
      const { userId, username, signalType } = req.body;
      if (!userId || !username || !signalType) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      const party = await storage.getParty(code);
      if (!party || !party.isActive) {
        return res.status(404).json({ error: "Party not found or has ended" });
      }
      await storage.addPartySignal({
        id: randomUUID(),
        roomCode: code,
        userId,
        username,
        signalType,
        timestamp: Date.now(),
      });
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/party/:code/leave", async (req, res) => {
    try {
      const code = req.params.code.toUpperCase();
      const { userId } = req.body;
      if (!userId) return res.status(400).json({ error: "Missing userId" });
      await storage.leaveParty(code, userId);
      const party = await storage.getParty(code);
      if (party && party.hostId === userId) {
        await storage.endParty(code);
      }
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  app.post("/api/party/:code/end", async (req, res) => {
    try {
      const code = req.params.code.toUpperCase();
      await storage.endParty(code);
      res.json({ ok: true });
    } catch (e: any) {
      res.status(500).json({ error: e.message });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

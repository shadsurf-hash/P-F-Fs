import { type User, type InsertUser } from "@shared/schema";
import { randomUUID } from "crypto";

export interface UserLocation {
  userId: string;
  username: string;
  lat: number;
  lng: number;
  isActive: boolean;
  lastUpdated: number;
  isVerified?: boolean;
}

export interface PartyRoom {
  code: string;
  hostId: string;
  hostName: string;
  partyName?: string;
  isActive: boolean;
  createdAt: number;
  lat?: number;
  lng?: number;
}

export interface PartyParticipant {
  roomCode: string;
  userId: string;
  username: string;
  joinedAt: number;
  lat?: number;
  lng?: number;
  lastLocationUpdate?: number;
  isVerified?: boolean;
}

export interface PartySignal {
  id: string;
  roomCode: string;
  userId: string;
  username: string;
  signalType: string;
  timestamp: number;
}

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  updateLocation(loc: UserLocation): Promise<void>;
  removeLocation(userId: string): Promise<void>;
  getNearbyUsers(lat: number, lng: number, radiusKm: number, excludeUserId?: string): Promise<UserLocation[]>;

  createParty(room: PartyRoom): Promise<PartyRoom>;
  getParty(code: string): Promise<PartyRoom | undefined>;
  endParty(code: string): Promise<void>;
  joinParty(participant: PartyParticipant): Promise<boolean>;
  leaveParty(roomCode: string, userId: string): Promise<void>;
  getPartyParticipants(roomCode: string): Promise<PartyParticipant[]>;
  updateParticipantLocation(roomCode: string, userId: string, lat: number, lng: number): Promise<void>;
  addPartySignal(signal: PartySignal): Promise<void>;
  getPartySignals(roomCode: string, since: number): Promise<PartySignal[]>;
  getNearbyParties(lat: number, lng: number, radiusKm: number): Promise<PartyRoom[]>;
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

function generatePartyCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private locations: Map<string, UserLocation>;
  private parties: Map<string, PartyRoom>;
  private participants: Map<string, PartyParticipant[]>;
  private signals: Map<string, PartySignal[]>;

  constructor() {
    this.users = new Map();
    this.locations = new Map();
    this.parties = new Map();
    this.participants = new Map();
    this.signals = new Map();

    setInterval(() => this.cleanup(), 60000);
  }

  private cleanup() {
    const now = Date.now();
    const staleThreshold = 5 * 60 * 1000;
    for (const [userId, loc] of this.locations) {
      if (now - loc.lastUpdated > staleThreshold) {
        this.locations.delete(userId);
      }
    }
    const partyStale = 3 * 60 * 60 * 1000;
    for (const [code, party] of this.parties) {
      if (now - party.createdAt > partyStale) {
        this.parties.delete(code);
        this.participants.delete(code);
        this.signals.delete(code);
      }
    }
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async updateLocation(loc: UserLocation): Promise<void> {
    this.locations.set(loc.userId, { ...loc, lastUpdated: Date.now() });
  }

  async removeLocation(userId: string): Promise<void> {
    this.locations.delete(userId);
  }

  async getNearbyUsers(lat: number, lng: number, radiusKm: number, excludeUserId?: string): Promise<UserLocation[]> {
    const now = Date.now();
    const staleThreshold = 5 * 60 * 1000;
    const nearby: UserLocation[] = [];

    for (const loc of this.locations.values()) {
      if (!loc.isActive) continue;
      if (now - loc.lastUpdated > staleThreshold) continue;
      if (excludeUserId && loc.userId === excludeUserId) continue;

      const dist = haversineDistance(lat, lng, loc.lat, loc.lng);
      if (dist <= radiusKm) {
        nearby.push(loc);
      }
    }
    return nearby;
  }

  async createParty(room: Omit<PartyRoom, "code">): Promise<PartyRoom> {
    let code = generatePartyCode();
    while (this.parties.has(code)) {
      code = generatePartyCode();
    }
    const party: PartyRoom = { ...room, code };
    this.parties.set(code, party);
    this.participants.set(code, []);
    this.signals.set(code, []);
    return party;
  }

  async getParty(code: string): Promise<PartyRoom | undefined> {
    return this.parties.get(code.toUpperCase());
  }

  async endParty(code: string): Promise<void> {
    const party = this.parties.get(code);
    if (party) {
      party.isActive = false;
    }
  }

  async joinParty(participant: PartyParticipant): Promise<boolean> {
    const party = this.parties.get(participant.roomCode);
    if (!party || !party.isActive) return false;

    const existing = this.participants.get(participant.roomCode) || [];
    const alreadyJoined = existing.find(p => p.userId === participant.userId);
    if (!alreadyJoined) {
      existing.push(participant);
      this.participants.set(participant.roomCode, existing);
    }
    return true;
  }

  async leaveParty(roomCode: string, userId: string): Promise<void> {
    const existing = this.participants.get(roomCode) || [];
    this.participants.set(roomCode, existing.filter(p => p.userId !== userId));
  }

  async getPartyParticipants(roomCode: string): Promise<PartyParticipant[]> {
    return this.participants.get(roomCode) || [];
  }

  async updateParticipantLocation(roomCode: string, userId: string, lat: number, lng: number): Promise<void> {
    const existing = this.participants.get(roomCode) || [];
    const participant = existing.find(p => p.userId === userId);
    if (participant) {
      participant.lat = lat;
      participant.lng = lng;
      participant.lastLocationUpdate = Date.now();
    }
  }

  async addPartySignal(signal: PartySignal): Promise<void> {
    const signals = this.signals.get(signal.roomCode) || [];
    signals.push(signal);
    if (signals.length > 100) {
      signals.splice(0, signals.length - 100);
    }
    this.signals.set(signal.roomCode, signals);
  }

  async getPartySignals(roomCode: string, since: number): Promise<PartySignal[]> {
    const signals = this.signals.get(roomCode) || [];
    return signals.filter(s => s.timestamp > since);
  }

  async getNearbyParties(lat: number, lng: number, radiusKm: number): Promise<PartyRoom[]> {
    const nearby: PartyRoom[] = [];
    for (const party of this.parties.values()) {
      if (!party.isActive || !party.lat || !party.lng) continue;
      const dist = haversineDistance(lat, lng, party.lat, party.lng);
      if (dist <= radiusKm) {
        nearby.push(party);
      }
    }
    return nearby;
  }
}

export const storage = new MemStorage();

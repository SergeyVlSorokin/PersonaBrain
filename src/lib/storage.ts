import type { BrainstormingSession } from './types';

const SESSIONS_KEY = 'personaBrainSessions_v1'; // Added versioning to key

// Helper to generate unique IDs
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

export function getAllSessions(): BrainstormingSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const sessionsJson = localStorage.getItem(SESSIONS_KEY);
    const sessions = sessionsJson ? JSON.parse(sessionsJson) : [];
    // Ensure all sessions have lastModified, createdAt, and topic
    return sessions.map((s: any) => ({
      ...s,
      topic: s.topic || "Untitled Session",
      createdAt: s.createdAt || new Date().toISOString(),
      lastModified: s.lastModified || new Date().toISOString(),
      personas: s.personas || [],
      chatHistory: s.chatHistory || [],
    })).sort((a: BrainstormingSession, b: BrainstormingSession) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
  } catch (error) {
    console.error("Error reading sessions from localStorage:", error);
    return []; // Return empty array on error
  }
}

export function getSessionById(sessionId: string): BrainstormingSession | null {
  if (typeof window === 'undefined') return null;
  const sessions = getAllSessions();
  const session = sessions.find(s => s.id === sessionId) || null;
  if (session) {
    // Ensure all nested structures are initialized if missing
    session.personas = session.personas || [];
    session.chatHistory = session.chatHistory || [];
  }
  return session;
}

export function saveSession(session: BrainstormingSession): boolean {
  if (typeof window === 'undefined') return false;
  const sessions = getAllSessions();
  const existingIndex = sessions.findIndex(s => s.id === session.id);
  
  // Ensure session has all required fields before saving
  const sessionToSave: BrainstormingSession = {
    id: session.id || generateId(),
    topic: session.topic || "Untitled Session",
    createdAt: session.createdAt || new Date().toISOString(),
    lastModified: new Date().toISOString(), // Always update lastModified on save
    personas: session.personas || [],
    chatHistory: session.chatHistory || [],
  };

  if (existingIndex > -1) {
    sessions[existingIndex] = sessionToSave;
  } else {
    sessions.push(sessionToSave);
  }
  // Sort by lastModified descending
  sessions.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
  
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    return true; // Indicate success
  } catch (error) {
    console.error("Error saving session to localStorage:", error);
    return false; // Indicate failure
  }
}

export function deleteSession(sessionId: string): void {
  if (typeof window === 'undefined') return;
  let sessions = getAllSessions();
  sessions = sessions.filter(s => s.id !== sessionId);
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (error) {
    console.error("Error deleting session from localStorage:", error);
  }
}

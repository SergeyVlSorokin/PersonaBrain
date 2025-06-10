
import type { BrainstormingSession } from './types';

const SESSIONS_KEY = 'personaBrainSessions_v1'; // Added versioning to key

// Helper to generate unique IDs
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// Helper function to check if localStorage is available and usable
function isLocalStorageAvailable(): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
    console.warn("localStorage is undefined or window is not available.");
    return false;
  }
  try {
    const testKey = '__localStorageTest__';
    localStorage.setItem(testKey, testKey);
    const readValue = localStorage.getItem(testKey);
    localStorage.removeItem(testKey);
    if (readValue !== testKey) {
        console.warn("localStorage self-test failed: read value did not match written value.");
        return false;
    }
    return true;
  } catch (e) {
    console.error("localStorage is not available or not writable during self-test:", e);
    return false;
  }
}

export function getAllSessions(): BrainstormingSession[] {
  if (!isLocalStorageAvailable()) {
    return [];
  }
  try {
    const sessionsJson = localStorage.getItem(SESSIONS_KEY);
    if (!sessionsJson) {
      return [];
    }
    const sessions = JSON.parse(sessionsJson);
    // Ensure all sessions have required fields and are sorted
    return sessions.map((s: any) => ({
      id: s.id || generateId(), // Ensure ID exists
      topic: s.topic || "Untitled Session",
      createdAt: s.createdAt || new Date().toISOString(),
      lastModified: s.lastModified || new Date().toISOString(),
      personas: s.personas || [],
      chatHistory: s.chatHistory || [],
    })).sort((a: BrainstormingSession, b: BrainstormingSession) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
  } catch (error) {
    console.error(`Error reading or parsing sessions from localStorage (key: ${SESSIONS_KEY}):`, error);
    return []; 
  }
}

export function getSessionById(sessionId: string): BrainstormingSession | null {
  if (!isLocalStorageAvailable()) {
    return null;
  }
  const sessions = getAllSessions();
  const session = sessions.find(s => s.id === sessionId) || null;
  if (session) {
    session.personas = session.personas || [];
    session.chatHistory = session.chatHistory || [];
  }
  return session;
}

export function saveSession(session: BrainstormingSession): boolean {
  if (!isLocalStorageAvailable()) {
    console.error("saveSession: localStorage is not available. Session cannot be saved.");
    return false;
  }
  
  const sessions = getAllSessions(); 
  const existingIndex = sessions.findIndex(s => s.id === session.id);
  
  const sessionToSave: BrainstormingSession = {
    id: session.id || generateId(),
    topic: session.topic || "Untitled Session",
    createdAt: session.createdAt || new Date().toISOString(),
    lastModified: new Date().toISOString(), 
    personas: session.personas || [],
    chatHistory: session.chatHistory || [],
  };

  if (existingIndex > -1) {
    sessions[existingIndex] = sessionToSave;
  } else {
    sessions.push(sessionToSave);
  }
  sessions.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
  
  const dataToWrite = JSON.stringify(sessions);

  try {
    localStorage.setItem(SESSIONS_KEY, dataToWrite);
    
    const writtenData = localStorage.getItem(SESSIONS_KEY);
    if (writtenData === dataToWrite) {
      return true;
    } else {
      console.error("saveSession: localStorage save verification FAILED. Data read back does not match data written. This could be due to storage limits or interference.");
      localStorage.removeItem(SESSIONS_KEY);
      return false;
    }
  } catch (error) {
    console.error("saveSession: Error during localStorage.setItem or subsequent verification:", error);
    return false;
  }
}

export function deleteSession(sessionId: string): void {
  if (!isLocalStorageAvailable()) {
    console.warn("localStorage is not available. Session cannot be deleted.");
    return;
  }
  let sessions = getAllSessions();
  sessions = sessions.filter(s => s.id !== sessionId);
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch (error) {
    console.error("Error deleting session from localStorage:", error);
  }
}

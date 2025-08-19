
import type { BrainstormingSession, Persona } from './types';

const SESSIONS_KEY = 'personaBrainSessions_v2'; // Upped version for new data model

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

// Migration function from v1 to v2
function migrateV1ToV2(v1Session: any): BrainstormingSession {
  const topic = (v1Session.topic && typeof v1Session.topic === 'string') ? v1Session.topic : "Untitled Session";
  
  const migratedPersonas: Persona[] = (v1Session.personas && Array.isArray(v1Session.personas) ? v1Session.personas : [])
    .filter((p: any) => p && typeof p === 'object' && typeof p.id === 'string')
    .map((p: any) => ({
      id: p.id,
      name: typeof p.name === 'string' ? p.name : 'Unnamed Persona',
      role: typeof p.role === 'string' ? p.role : 'No Role Assigned',
      description: typeof p.description === 'string' ? p.description : 'No description available.',
      // Add new fields with default values
      knowledge_base: ['Migrated from old version - please update.'],
      mission: 'Migrated from old version - please update mission.',
      communication_style: 'Migrated from old version - please update style.',
    }));

  return {
    id: (v1Session.id && typeof v1Session.id === 'string') ? v1Session.id : generateId(),
    name: (v1Session.name && typeof v1Session.name === 'string') ? v1Session.name : topic,
    topic: topic,
    createdAt: (v1Session.createdAt && typeof v1Session.createdAt === 'string') ? v1Session.createdAt : new Date().toISOString(),
    lastModified: (v1Session.lastModified && typeof v1Session.lastModified === 'string') ? v1Session.lastModified : new Date().toISOString(),
    personas: migratedPersonas,
    chatHistory: (v1Session.chatHistory && Array.isArray(v1Session.chatHistory) ? v1Session.chatHistory : []),
  };
}


export function getAllSessions(): BrainstormingSession[] {
  if (!isLocalStorageAvailable()) {
    console.warn("localStorage is not available. Sessions cannot be loaded.");
    return [];
  }

  // Check for old data and migrate if necessary
  const oldDataJson = localStorage.getItem('personaBrainSessions_v1');
  if (oldDataJson) {
    try {
      const oldSessions = JSON.parse(oldDataJson);
      if (Array.isArray(oldSessions)) {
        console.log("Found old v1 session data. Migrating to v2.");
        const migratedSessions = oldSessions.map(migrateV1ToV2);
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(migratedSessions));
        localStorage.removeItem('personaBrainSessions_v1'); // Remove old key
      }
    } catch (e) {
      console.error("Error migrating v1 session data:", e);
      localStorage.removeItem('personaBrainSessions_v1'); // Remove corrupted old data
    }
  }

  let sessionsJson;
  try {
    sessionsJson = localStorage.getItem(SESSIONS_KEY);
  } catch (error) {
    console.error(`Error reading sessions from localStorage (key: ${SESSIONS_KEY}) during getItem:`, error);
    return [];
  }

  if (!sessionsJson) {
    return [];
  }

  let parsedSessions;
  try {
    parsedSessions = JSON.parse(sessionsJson);
    if (!Array.isArray(parsedSessions)) {
      console.warn(`Data in localStorage for key ${SESSIONS_KEY} is not an array. Resetting to empty array.`);
      localStorage.setItem(SESSIONS_KEY, JSON.stringify([])); // Clear corrupted data
      return [];
    }
  } catch (error) {
    console.error(`Error parsing sessions JSON from localStorage (key: ${SESSIONS_KEY}):`, error, "Raw data:", sessionsJson);
    localStorage.setItem(SESSIONS_KEY, JSON.stringify([])); // Clear corrupted data
    return [];
  }
  
  const sanitizedSessions = parsedSessions.map((s: any) => {
    const topic = (s.topic && typeof s.topic === 'string') ? s.topic : "Untitled Session";
    
    return {
      id: (s.id && typeof s.id === 'string') ? s.id : generateId(),
      name: (s.name && typeof s.name === 'string') ? s.name : topic,
      topic: topic,
      createdAt: (s.createdAt && typeof s.createdAt === 'string') ? s.createdAt : new Date().toISOString(),
      lastModified: (s.lastModified && typeof s.lastModified === 'string') ? s.lastModified : new Date().toISOString(),
      personas: (s.personas && Array.isArray(s.personas) ? s.personas.map((p: any) => ({
        id: p.id || generateId(),
        name: p.name || 'Unnamed Persona',
        role: p.role || 'No Role',
        description: p.description || 'No Description',
        knowledge_base: p.knowledge_base || [],
        mission: p.mission || 'No Mission',
        communication_style: p.communication_style || 'No Style',
      })) : []),
      chatHistory: (s.chatHistory && Array.isArray(s.chatHistory) ? s.chatHistory : []),
    };
  }).sort((a: BrainstormingSession, b: BrainstormingSession) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
  
  return sanitizedSessions;
}

export function getSessionById(sessionId: string): BrainstormingSession | null {
  if (!isLocalStorageAvailable()) {
    console.warn("localStorage is not available. Session cannot be retrieved by ID.");
    return null;
  }
  if (!sessionId || typeof sessionId !== 'string') {
    console.warn(`getSessionById: Invalid sessionId provided: ${sessionId}`);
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
  
  const sessionToSave: BrainstormingSession = {
    ...session,
    lastModified: new Date().toISOString(), 
  };

  const existingIndex = sessions.findIndex(s => s.id === sessionToSave.id);

  if (existingIndex > -1) {
    sessions[existingIndex] = sessionToSave;
  } else {
    sessions.push(sessionToSave);
  }
  sessions.sort((a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime());
  
  const dataToWrite = JSON.stringify(sessions);

  try {
    localStorage.setItem(SESSIONS_KEY, dataToWrite);
    return true;
  } catch (error) {
    console.error("saveSession: Error during localStorage.setItem:", error);
    return false;
  }
}

export function deleteSession(sessionId: string): void {
  if (!isLocalStorageAvailable()) {
    console.warn("localStorage is not available. Session cannot be deleted.");
    return;
  }
  if (!sessionId || typeof sessionId !== 'string') {
    console.warn(`deleteSession: Invalid sessionId provided: ${sessionId}`);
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

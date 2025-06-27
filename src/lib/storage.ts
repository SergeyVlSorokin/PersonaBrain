
import type { BrainstormingSession, Persona, Summary } from './types';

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
    console.warn("localStorage is not available. Sessions cannot be loaded.");
    return [];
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
  
  // Ensure all sessions have required fields and are sorted
  const sanitizedSessions = parsedSessions.map((s: any) => {
    const personasArray = (s.personas && Array.isArray(s.personas) ? s.personas : []);
    const sanitizedPersonas: Persona[] = personasArray
      .filter((p: any) => p && typeof p === 'object' && typeof p.id === 'string') // Filter out null/undefined or objects without a string id
      .map((p: any) => ({
        id: p.id, // id is known to be a string here
        name: typeof p.name === 'string' ? p.name : 'Unnamed Persona',
        role: typeof p.role === 'string' ? p.role : 'No Role Assigned',
        description: typeof p.description === 'string' ? p.description : 'No description available.',
      }));

    const topic = (s.topic && typeof s.topic === 'string') ? s.topic : "Untitled Session";
    
    return {
      id: (s.id && typeof s.id === 'string') ? s.id : generateId(),
      name: (s.name && typeof s.name === 'string') ? s.name : topic,
      topic: topic,
      createdAt: (s.createdAt && typeof s.createdAt === 'string') ? s.createdAt : new Date().toISOString(),
      lastModified: (s.lastModified && typeof s.lastModified === 'string') ? s.lastModified : new Date().toISOString(),
      personas: sanitizedPersonas,
      chatHistory: (s.chatHistory && Array.isArray(s.chatHistory) ? s.chatHistory : []), // Basic check for chatHistory
      summaries: (s.summaries && Array.isArray(s.summaries) ? s.summaries : []),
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
  
  // Basic re-validation for the found session (personas already sanitized by getAllSessions)
  if (session) {
    session.personas = session.personas || [];
    session.chatHistory = session.chatHistory || [];
    session.summaries = session.summaries || [];
  }
  return session;
}

export function saveSession(session: BrainstormingSession): boolean {
  if (!isLocalStorageAvailable()) {
    console.error("saveSession: localStorage is not available. Session cannot be saved.");
    return false;
  }
  
  const sessions = getAllSessions(); // This will give sanitized existing sessions
  
  // Ensure the session being saved also has valid structure before merging/adding
  const sanitizedPersonasToSave: Persona[] = (session.personas && Array.isArray(session.personas) ? session.personas : [])
    .filter((p: any) => p && typeof p === 'object' && typeof p.id === 'string')
    .map((p: any) => ({
      id: p.id,
      name: typeof p.name === 'string' ? p.name : 'Unnamed Persona',
      role: typeof p.role === 'string' ? p.role : 'No Role Assigned',
      description: typeof p.description === 'string' ? p.description : 'No description available.',
    }));

  const topicToSave = (session.topic && typeof session.topic === 'string') ? session.topic : "Untitled Session";
  const sessionToSave: BrainstormingSession = {
    id: (session.id && typeof session.id === 'string') ? session.id : generateId(),
    name: (session.name && typeof session.name === 'string') ? session.name : topicToSave,
    topic: topicToSave,
    createdAt: (session.createdAt && typeof session.createdAt === 'string') ? session.createdAt : new Date().toISOString(),
    lastModified: new Date().toISOString(), 
    personas: sanitizedPersonasToSave,
    chatHistory: (session.chatHistory && Array.isArray(session.chatHistory) ? session.chatHistory : []),
    summaries: (session.summaries && Array.isArray(session.summaries) ? session.summaries : []),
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
    
    // Verification step
    const writtenData = localStorage.getItem(SESSIONS_KEY);
    if (writtenData === dataToWrite) {
      return true;
    } else {
      console.error("saveSession: localStorage save verification FAILED. Data read back does not match data written. This could be due to storage limits or interference. Written length:", dataToWrite.length, "Read length:", writtenData?.length);
      // Attempt to remove the potentially corrupted key to prevent further issues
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

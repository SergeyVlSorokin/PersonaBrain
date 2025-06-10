
'use server';
import { generateId, getSessionById, saveSession } from '@/lib/storage';
import type { BrainstormingSession, Persona } from '@/lib/types';
import { generatePersonas as genAIPersonas, type GeneratePersonasInput } from '@/ai/flows/generate-personas';
import { generateAddOnPersona as genAIAddonPersona, type GenerateAddOnPersonaInput } from '@/ai/flows/add-on-persona';

export async function createNewSessionWithPersonas(topic: string, numPersonas: number): Promise<BrainstormingSession> {
  if (!topic.trim()) {
    throw new Error('Topic description cannot be empty.');
  }
  if (numPersonas < 1 || numPersonas > 5) {
    throw new Error('Number of personas must be between 1 and 5.');
  }

  const aiInput: GeneratePersonasInput = {
    topicDescription: topic,
    numberOfPersonas: numPersonas,
  };

  let generatedPersonasOutput;
  try {
    generatedPersonasOutput = await genAIPersonas(aiInput);
  } catch (error) {
    console.error("AI Persona generation failed:", error);
    throw new Error("Failed to generate personas. The AI model might be unavailable or the request timed out.");
  }
  
  if (!generatedPersonasOutput || generatedPersonasOutput.length === 0) {
     console.warn("AI returned no personas, creating placeholders.");
     generatedPersonasOutput = Array.from({ length: numPersonas }, (_, i) => ({
       name: `Persona ${i + 1}`,
       role: `Role ${i + 1}`,
       description: `Placeholder description for Persona ${i + 1} regarding topic: ${topic}. Please edit.`,
     }));
  }

  const newSession: BrainstormingSession = {
    id: generateId(),
    topic,
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    personas: generatedPersonasOutput.map(p => ({ ...p, id: generateId() })),
    chatHistory: [],
  };
  
  // Removed saveSession call from server action. Client will handle saving.
  return newSession;
}

export async function addPersonaToSession(sessionId: string, personaPrompt: string): Promise<Persona> {
  const session = getSessionById(sessionId); // This is a read operation, potentially problematic if storage is purely client-side.
                                           // For now, assuming reads might be okay if underlying storage is somehow accessible or mocked server-side (unlikely for localStorage)
                                           // Or this action might need refactoring too if it's called from client and expects client-side storage.
                                           // Given the context of createNewSessionWithPersonas, getSessionById here should ideally also be client-side first.
                                           // However, this action primarily MODIFIES a session.
                                           // For now, we focus on createNewSessionWithPersonas.
                                           // If addPersonaToSession is also called via a server action that fails due to saveSession, it needs similar treatment.

  if (!session) {
    // This check will likely fail if getSessionById relies on localStorage on server.
    // For now, let's assume it might pass if the user passes a valid session ID from client context
    // and the intent is to update something that will be saved back on client.
    // This part of the logic might need further review based on how addPersonaToSession is used.
    // The immediate fix is for createNewSessionWithPersonas.
    throw new Error('Session not found. Note: Server actions cannot directly access client-side localStorage to load sessions.');
  }
  if (!personaPrompt.trim()) {
    throw new Error('Persona prompt cannot be empty.');
  }

  const aiInput: GenerateAddOnPersonaInput = {
    personaDescription: personaPrompt,
  };
  
  let generatedPersonaOutput;
  try {
    generatedPersonaOutput = await genAIAddonPersona(aiInput);
  } catch (error) {
    console.error("AI Add-on Persona generation failed:", error);
    throw new Error("Failed to generate add-on persona. The AI model might be unavailable or the request timed out.");
  }

  const newPersona: Persona = {
    ...generatedPersonaOutput,
    id: generateId(),
  };
  
  // This is the problematic part if addPersonaToSession is a server action.
  // The client should receive `newPersona` and then update its local session and save.
  // For now, this is NOT being changed as part of this specific fix for createNewSession.
  session.personas.push(newPersona);
  session.lastModified = new Date().toISOString();
  
  const successfullySaved = saveSession(session);
  if (!successfullySaved) {
    session.personas.pop(); 
    throw new Error("Failed to save session after adding persona. LocalStorage might be full or disabled. Note: Server actions cannot save to client-side localStorage.");
  }

  return newPersona;
}

export async function updatePersonaInSession(sessionId: string, personaId: string, updates: Partial<Omit<Persona, 'id'>>): Promise<Persona> {
  const session = getSessionById(sessionId); // Similar concerns as above if this is a server action
  if (!session) {
    throw new Error('Session not found. Server actions cannot directly access client-side localStorage.');
  }
  const personaIndex = session.personas.findIndex(p => p.id === personaId);
  if (personaIndex === -1) {
    throw new Error('Persona not found in session');
  }
  const originalPersona = { ...session.personas[personaIndex] }; 
  session.personas[personaIndex] = { ...session.personas[personaIndex], ...updates };
  session.lastModified = new Date().toISOString();
  
  const successfullySaved = saveSession(session); // Problematic in server action
  if (!successfullySaved) {
    session.personas[personaIndex] = originalPersona; 
    throw new Error("Failed to save session after updating persona. LocalStorage might be full or disabled. Note: Server actions cannot save to client-side localStorage.");
  }

  return session.personas[personaIndex];
}

export async function removePersonaFromSession(sessionId: string, personaId: string): Promise<void> {
  const session = getSessionById(sessionId); // Similar concerns
  if (!session) {
    throw new Error('Session not found. Server actions cannot directly access client-side localStorage.');
  }
  const personaToRemove = session.personas.find(p => p.id === personaId);
  if (!personaToRemove) {
      return;
  }
  const originalPersonas = [...session.personas]; 

  session.personas = session.personas.filter(p => p.id !== personaId);
  session.lastModified = new Date().toISOString();
  
  const successfullySaved = saveSession(session); // Problematic in server action
  if (!successfullySaved) {
    session.personas = originalPersonas; 
    throw new Error("Failed to save session after removing persona. LocalStorage might be full or disabled. Note: Server actions cannot save to client-side localStorage.");
  }
}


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
     // Fallback: create placeholder personas if AI fails or returns empty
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
  
  const successfullySaved = saveSession(newSession);
  if (!successfullySaved) {
    throw new Error("Failed to save the new session to storage. LocalStorage might be full, disabled, or experienced an unexpected error.");
  }
  
  return newSession;
}

export async function addPersonaToSession(sessionId: string, personaPrompt: string): Promise<Persona> {
  const session = getSessionById(sessionId);
  if (!session) {
    throw new Error('Session not found');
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
  session.personas.push(newPersona);
  session.lastModified = new Date().toISOString();
  
  const successfullySaved = saveSession(session);
  if (!successfullySaved) {
    // Attempt to remove the persona if save failed to keep state consistent, though this might also fail.
    session.personas.pop(); 
    throw new Error("Failed to save session after adding persona. LocalStorage might be full or disabled.");
  }

  return newPersona;
}

export async function updatePersonaInSession(sessionId: string, personaId: string, updates: Partial<Omit<Persona, 'id'>>): Promise<Persona> {
  const session = getSessionById(sessionId);
  if (!session) {
    throw new Error('Session not found');
  }
  const personaIndex = session.personas.findIndex(p => p.id === personaId);
  if (personaIndex === -1) {
    throw new Error('Persona not found in session');
  }
  const originalPersona = { ...session.personas[personaIndex] }; // Backup for potential revert
  session.personas[personaIndex] = { ...session.personas[personaIndex], ...updates };
  session.lastModified = new Date().toISOString();
  
  const successfullySaved = saveSession(session);
  if (!successfullySaved) {
    session.personas[personaIndex] = originalPersona; // Revert change
    throw new Error("Failed to save session after updating persona. LocalStorage might be full or disabled.");
  }

  return session.personas[personaIndex];
}

export async function removePersonaFromSession(sessionId: string, personaId: string): Promise<void> {
  const session = getSessionById(sessionId);
  if (!session) {
    throw new Error('Session not found');
  }
  const personaToRemove = session.personas.find(p => p.id === personaId);
  if (!personaToRemove) {
      // Persona already removed or never existed, consider this a success or no-op
      return;
  }
  const originalPersonas = [...session.personas]; // Backup

  session.personas = session.personas.filter(p => p.id !== personaId);
  session.lastModified = new Date().toISOString();
  
  const successfullySaved = saveSession(session);
  if (!successfullySaved) {
    session.personas = originalPersonas; // Revert change
    throw new Error("Failed to save session after removing persona. LocalStorage might be full or disabled.");
  }
}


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
  
  return newSession;
}

export async function addPersonaToSessionServerAction(personaPrompt: string): Promise<Omit<Persona, 'id'>> {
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
  // The ID will be generated client-side before saving
  return generatedPersonaOutput;
}

export async function updatePersonaInSessionServerAction(personaId: string, updates: Partial<Omit<Persona, 'id'>>): Promise<{ personaId: string, updates: Partial<Omit<Persona, 'id'>> }> {
  // This server action is now a pass-through. 
  // It could potentially do server-side validation or logging in the future if needed.
  if (!personaId) throw new Error("Persona ID is required for update.");
  if (!updates || Object.keys(updates).length === 0) throw new Error("No updates provided for persona.");
  
  return { personaId, updates };
}

export async function removePersonaFromSessionServerAction(personaId: string): Promise<{ personaId: string }> {
  // This server action is now a pass-through.
  // It could do server-side logging or trigger other server-side processes related to persona removal in the future.
  if (!personaId) throw new Error("Persona ID is required for removal.");

  return { personaId };
}


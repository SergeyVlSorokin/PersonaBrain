
'use server';
import { generateId, getSessionById, saveSession } from '@/lib/storage';
import type { BrainstormingSession, Persona } from '@/lib/types';
import { generatePersonas as genAIPersonas, type GeneratePersonasInput } from '@/ai/flows/generate-personas';
import { generateAddOnPersona as genAIAddonPersona, type GenerateAddOnPersonaInput } from '@/ai/flows/add-on-persona';
import { generateSessionName } from '@/ai/flows/generate-session-name';

// Helper to ensure an array of personas has unique names, appending (2), (3), etc. as needed.
function uniquifyPersonaNames(personas: Omit<Persona, 'id'>[]): Omit<Persona, 'id'>[] {
  const names = new Set<string>();
  return personas.map(persona => {
    let newName = persona.name;
    let counter = 2;
    // Find a unique name by appending a number if it already exists (case-insensitive)
    while (names.has(newName.toLowerCase())) {
        newName = `${persona.name} (${counter})`;
        counter++;
    }
    names.add(newName.toLowerCase());
    return { ...persona, name: newName };
  });
}

export async function createNewSessionWithPersonas(topic: string, numPersonas: number): Promise<BrainstormingSession> {
  if (!topic.trim()) {
    throw new Error('Topic description cannot be empty.');
  }
  if (numPersonas < 1 || numPersonas > 5) {
    throw new Error('Number of personas must be between 1 and 5.');
  }

  // Generate session name and personas in parallel to save time
  const [sessionNameResult, personasResult] = await Promise.all([
    generateSessionName({ topicDescription: topic }),
    genAIPersonas({ topicDescription: topic, numberOfPersonas: numPersonas })
  ]).catch(error => {
    console.error("AI Generation failed (name or personas):", error);
    throw new Error("Failed to generate session details. The AI model might be unavailable or the request timed out.");
  });

  const sessionName = sessionNameResult.sessionName;
  let generatedPersonasOutput = personasResult;
  
  if (!generatedPersonasOutput || generatedPersonasOutput.length === 0) {
     console.warn("AI returned no personas, creating placeholders.");
     generatedPersonasOutput = Array.from({ length: numPersonas }, (_, i) => ({
       name: `Persona ${i + 1}`,
       role: `Role ${i + 1}`,
       description: `Placeholder description for Persona ${i + 1} regarding topic: ${topic}. Please edit.`,
       knowledge_base: ["Example knowledge point. Please edit."],
       mission: "Default mission. Please edit.",
       communication_style: "Default communication style. Please edit.",
     }));
  }

  const uniqueNamePersonas = uniquifyPersonaNames(generatedPersonasOutput);

  const newSession: BrainstormingSession = {
    id: generateId(),
    name: sessionName,
    topic,
    createdAt: new Date().toISOString(),
    lastModified: new Date().toISOString(),
    personas: uniqueNamePersonas.map(p => ({ ...p, id: generateId() })),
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

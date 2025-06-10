'use server';
import { getSessionById, saveSession, generateId } from '@/lib/storage';
import type { ChatMessage, Persona } from '@/lib/types';

// IMPORTANT: The AI flows for generating chat replies from personas are NOT available.
// This function will simulate persona replies.
// In a real scenario, this would involve calls to an LLM for each persona.

export async function processUserMessage(sessionId: string, messageText: string): Promise<ChatMessage[]> {
  const session = getSessionById(sessionId);
  if (!session) {
    throw new Error('Session not found');
  }

  const userMessage: ChatMessage = {
    id: generateId(),
    sessionId,
    senderType: 'user',
    senderId: 'user', // Static ID for the user in this context
    senderName: 'You',
    text: messageText,
    timestamp: new Date().toISOString(),
  };
  session.chatHistory.push(userMessage);

  const newPersonaMessages: ChatMessage[] = [];

  const mentionedPersonas: Persona[] = [];
  const unmentionedPersonas: Persona[] = [];

  const mentionRegex = /@([\w-]+)/g; // Allow hyphens in names
  let match;
  const mentionedNames: string[] = [];
  while ((match = mentionRegex.exec(messageText)) !== null) {
    mentionedNames.push(match[1].toLowerCase());
  }
  
  session.personas.forEach(p => {
    if (mentionedNames.includes(p.name.toLowerCase())) {
      mentionedPersonas.push(p);
    } else {
      unmentionedPersonas.push(p);
    }
  });

  const personasToReply = mentionedPersonas.length > 0 ? mentionedPersonas : unmentionedPersonas;
  
  // Simulate sequential replies
  for (const persona of personasToReply) {
    // Simulate thinking delay
    await new Promise(resolve => setTimeout(resolve, 500 + Math.random() * 1000));

    let replyText = `I'm ${persona.name} (${persona.role}). `;
    
    // Basic contextual awareness simulation
    const relevantHistory = session.chatHistory.slice(-5); // Look at last 5 messages
    const userLastMessage = relevantHistory.find(msg => msg.senderType === 'user');
    if (userLastMessage) {
      replyText += `Regarding your point "${userLastMessage.text.substring(0,25)}...", `;
    }

    if (newPersonaMessages.length > 0) {
      const lastPersonaMessage = newPersonaMessages[newPersonaMessages.length-1];
      replyText += `Building on what ${lastPersonaMessage.senderName} said, `;
    }
    
    replyText += `I think... [Placeholder: ${persona.name}'s thoughts on the topic based on their description: "${persona.description.substring(0,50)}..."]`;
    
    // Persona Memory simulation (very basic): Referencing own description
    replyText += ` As someone who ${persona.description.split('.')[0].toLowerCase()}, my perspective is... [Further placeholder text reflecting persona's supposed memory/consistency]`;


    const personaMessage: ChatMessage = {
      id: generateId(),
      sessionId,
      senderType: 'persona',
      senderId: persona.id,
      senderName: persona.name,
      text: replyText,
      timestamp: new Date().toISOString(),
      avatarUrl: `https://placehold.co/40x40/E0E0E0/000000?text=${persona.name.substring(0,1)}` // Simple placeholder avatar
    };
    newPersonaMessages.push(personaMessage);
    session.chatHistory.push(personaMessage);
  }

  session.lastModified = new Date().toISOString();
  saveSession(session);
  
  // Return only newly generated messages (user message + persona replies for this turn)
  return [userMessage, ...newPersonaMessages];
}

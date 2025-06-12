
'use server';
import { generateId } from '@/lib/storage';
import type { ChatMessage, Persona } from '@/lib/types';

// IMPORTANT: The AI flows for generating chat replies from personas are NOT available.
// This function will simulate persona replies.
// In a real scenario, this would involve calls to an LLM for each persona.

interface ProcessUserMessageArgs {
  sessionId: string;
  messageText: string;
  personas: Persona[];
  existingChatHistory: ChatMessage[];
}

export async function processUserMessage({
  sessionId,
  messageText,
  personas,
  existingChatHistory,
}: ProcessUserMessageArgs): Promise<ChatMessage[]> {
  if (!personas) {
    throw new Error('Personas are required to process user message.');
  }
  if (!existingChatHistory) {
    throw new Error('Existing chat history is required.');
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

  const newMessagesThisTurn: ChatMessage[] = [userMessage];
  const combinedChatHistoryForContext = [...existingChatHistory, userMessage];

  const mentionedPersonas: Persona[] = [];
  const unmentionedPersonas: Persona[] = [];

  const mentionRegex = /@([\w-]+)/g; // Allow hyphens in names
  let match;
  const mentionedNames: string[] = [];
  while ((match = mentionRegex.exec(messageText)) !== null) {
    mentionedNames.push(match[1].toLowerCase());
  }

  personas.forEach(p => {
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
    const relevantHistory = combinedChatHistoryForContext.slice(-5); // Look at last 5 messages
    const userLastMessageContext = relevantHistory.find(msg => msg.id === userMessage.id); // Check current user message
    if (userLastMessageContext) {
      replyText += `Regarding your point "${userLastMessageContext.text.substring(0, 25)}...", `;
    }

    const previousPersonaMessagesInTurn = newMessagesThisTurn.filter(m => m.senderType === 'persona');
    if (previousPersonaMessagesInTurn.length > 0) {
      const lastPersonaMessage = previousPersonaMessagesInTurn[previousPersonaMessagesInTurn.length - 1];
      replyText += `Building on what ${lastPersonaMessage.senderName} said, `;
    }

    replyText += `I think... [Placeholder: ${persona.name}'s thoughts on the topic based on their description: "${persona.description.substring(0, 50)}..."]`;
    replyText += ` As someone who ${persona.description.split('.')[0].toLowerCase()}, my perspective is... [Further placeholder text reflecting persona's supposed memory/consistency]`;

    const personaMessage: ChatMessage = {
      id: generateId(),
      sessionId,
      senderType: 'persona',
      senderId: persona.id,
      senderName: persona.name,
      text: replyText,
      timestamp: new Date().toISOString(),
      avatarUrl: `https://placehold.co/40x40/E0E0E0/000000?text=${persona.name.substring(0, 1)}`
    };
    newMessagesThisTurn.push(personaMessage);
  }

  // This function NO LONGER saves the session. It only returns the new messages.
  return newMessagesThisTurn;
}

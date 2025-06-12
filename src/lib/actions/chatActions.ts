
'use server';
import { generateId } from '@/lib/storage';
import type { ChatMessage, Persona } from '@/lib/types';
import { generatePersonaChatReply, type GeneratePersonaChatReplyInput } from '@/ai/flows/generate-persona-chat-reply';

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
  if (!personas || personas.length === 0) {
    // If no personas, just return the user message.
    // This case should ideally be handled by UI (e.g., disable chat if no personas).
    const userMessageOnly: ChatMessage = {
      id: generateId(),
      sessionId,
      senderType: 'user',
      senderId: 'user',
      senderName: 'You',
      text: messageText,
      timestamp: new Date().toISOString(),
    };
    return [userMessageOnly];
  }

  if (!existingChatHistory) {
    throw new Error('Existing chat history is required.');
  }

  const userMessage: ChatMessage = {
    id: generateId(),
    sessionId,
    senderType: 'user',
    senderId: 'user', 
    senderName: 'You',
    text: messageText,
    timestamp: new Date().toISOString(),
  };

  const newMessagesThisTurn: ChatMessage[] = [userMessage];
  
  // Determine which personas should reply
  const mentionedPersonas: Persona[] = [];
  const unmentionedPersonas: Persona[] = [];
  const mentionRegex = /@([\w-]+)/gi; // Allow hyphens in names, case-insensitive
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

  const personasToReply = mentionedPersonas.length > 0 ? mentionedPersonas : personas; // If specific mention, only they reply; otherwise all reply.

  // Prepare a simplified version of chat history for the AI prompt (e.g., last 5-10 messages)
  const historyForAI = [...existingChatHistory, userMessage] // include current user message
    .slice(-10) // Take last 10 messages for context
    .map(msg => ({ senderName: msg.senderName, text: msg.text }));

  // Generate replies from personas using the new AI flow
  for (const persona of personasToReply) {
    try {
      const aiInput: GeneratePersonaChatReplyInput = {
        personaName: persona.name,
        personaRole: persona.role,
        personaDescription: persona.description,
        chatHistory: historyForAI.slice(0, -1), // History before the current user message
        currentUserMessageText: userMessage.text,
      };
      
      const aiOutput = await generatePersonaChatReply(aiInput);
      
      const personaMessage: ChatMessage = {
        id: generateId(),
        sessionId,
        senderType: 'persona',
        senderId: persona.id,
        senderName: persona.name,
        text: aiOutput.replyText,
        timestamp: new Date().toISOString(),
        avatarUrl: `https://placehold.co/40x40/E0E0E0/000000?text=${persona.name.substring(0, 1).toUpperCase()}`
      };
      newMessagesThisTurn.push(personaMessage);
      // Update historyForAI for the next persona in the same turn
      historyForAI.push({ senderName: persona.name, text: aiOutput.replyText });
      if (historyForAI.length > 10) historyForAI.shift(); // Keep context window limited

    } catch (error) {
      console.error(`Error generating reply for persona ${persona.name}:`, error);
      // Create a fallback error message from the persona
      const errorMessage: ChatMessage = {
        id: generateId(),
        sessionId,
        senderType: 'persona',
        senderId: persona.id,
        senderName: persona.name,
        text: `I'm having a bit of trouble formulating a thought right now. (Error: ${error instanceof Error ? error.message.substring(0,100) : 'AI generation failed'})`,
        timestamp: new Date().toISOString(),
        avatarUrl: `https://placehold.co/40x40/E0E0E0/000000?text=${persona.name.substring(0, 1).toUpperCase()}`
      };
      newMessagesThisTurn.push(errorMessage);
       historyForAI.push({ senderName: persona.name, text: errorMessage.text });
       if (historyForAI.length > 10) historyForAI.shift();
    }
  }
  return newMessagesThisTurn;
}

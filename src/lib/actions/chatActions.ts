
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
  // Regex now allows hyphens and is case-insensitive.
  const mentionRegex = /@([\w-]+)/gi;
  const mentions = messageText.match(mentionRegex);
  let personasToReply: Persona[] = [];

  if (mentions && mentions.length > 0) {
    // If @-mentions are present, only those mentioned will reply.
    const mentionedNames = mentions.map(mention => mention.substring(1).toLowerCase());

    personas.forEach(persona => {
      const personaNameLower = persona.name.toLowerCase();
      // Match if the persona's name starts with a mentioned name.
      // This allows `@Sarah` to match a persona named "Sarah Miller".
      if (mentionedNames.some(mentionedName => personaNameLower.startsWith(mentionedName))) {
        // Avoid adding duplicates if a persona is matched by multiple mentions
        if (!personasToReply.find(p => p.id === persona.id)) {
            personasToReply.push(persona);
        }
      }
    });
    // If a user tries to mention someone but it doesn't match, no persona will reply. This is intended.

  } else {
    // If there are no @-mentions, all personas will reply.
    personasToReply = [...personas];
  }

  // Prepare a simplified version of chat history for the AI prompt (e.g., last 10 messages)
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
      };
      newMessagesThisTurn.push(errorMessage);
       historyForAI.push({ senderName: persona.name, text: errorMessage.text });
       if (historyForAI.length > 10) historyForAI.shift();
    }
  }
  return newMessagesThisTurn;
}

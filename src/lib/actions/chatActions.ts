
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
  const mentionRegex = /@([\w-]+)/gi;
  const mentions = messageText.match(mentionRegex);
  let personasToReply: Persona[];

  if (mentions && mentions.length > 0) {
    // If @-mentions are present, only those mentioned will reply.
    // De-duplicate the mentioned names first to avoid multiple replies from the same person.
    const mentionedNames = [...new Set(mentions.map(mention => mention.substring(1).toLowerCase()))];
    
    personasToReply = personas.filter(persona => {
      const personaNameLower = persona.name.toLowerCase();
      // Match if the persona's name starts with a mentioned name.
      // This allows `@Sarah` to match a persona named "Sarah Miller".
      return mentionedNames.some(mentionedName => personaNameLower.startsWith(mentionedName));
    });

  } else {
    // If there are no @-mentions, all personas will reply.
    personasToReply = [...personas];
  }

  // Final defense against any duplicates. This creates a unique list of personas based on their ID.
  const uniquePersonasToReply = Array.from(new Map(personasToReply.map(p => [p.id, p])).values());

  // Prepare a simplified version of chat history for the AI prompt (e.g., last 10 messages)
  const historyForAI = [...existingChatHistory, userMessage] // include current user message
    .slice(-10) // Take last 10 messages for context
    .map(msg => ({ senderName: msg.senderName, text: msg.text }));

  // Generate replies from personas using the new AI flow
  for (const persona of uniquePersonasToReply) {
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

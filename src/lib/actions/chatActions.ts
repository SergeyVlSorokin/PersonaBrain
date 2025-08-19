
'use server';
import { generateId } from '@/lib/storage';
import type { ChatMessage, Persona, BrainstormingSession } from '@/lib/types';
import { generatePersonaChatReply, type GeneratePersonaChatReplyInput } from '@/ai/flows/generate-persona-chat-reply';

interface ProcessUserMessageArgs {
  sessionId: string;
  messageText: string;
  session: BrainstormingSession;
}

export async function processUserMessage({
  sessionId,
  messageText,
  session,
}: ProcessUserMessageArgs): Promise<ChatMessage[]> {
  const { personas, chatHistory: existingChatHistory, topic } = session;
  
  if (!personas || personas.length === 0) {
    // If no personas, just return the user message.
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
  
  const mentionRegex = /@([\w-]+)/gi;
  const mentions = messageText.match(mentionRegex);
  let personasToReply: Persona[];

  if (mentions && mentions.length > 0) {
    const mentionedNames = [...new Set(mentions.map(mention => mention.substring(1).toLowerCase()))];
    
    personasToReply = personas.filter(persona => {
      const personaNameLower = persona.name.toLowerCase();
      return mentionedNames.some(mentionedName => personaNameLower.startsWith(mentionedName));
    });

  } else {
    personasToReply = [...personas];
  }

  const uniquePersonasToReply = Array.from(new Map(personasToReply.map(p => [p.id, p])).values());

  const historyForAI = [...existingChatHistory, userMessage]
    .slice(-10) 
    .map(msg => ({ senderName: msg.senderName, text: msg.text }));

  for (const persona of uniquePersonasToReply) {
    try {
      const aiInput: GeneratePersonaChatReplyInput = {
        topicDescription: topic,
        personaName: persona.name,
        personaRole: persona.role,
        personaDescription: persona.description,
        knowledge_base: persona.knowledge_base,
        mission: persona.mission,
        communication_style: persona.communication_style,
        chatHistory: historyForAI.slice(0, -1),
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
      historyForAI.push({ senderName: persona.name, text: aiOutput.replyText });
      if (historyForAI.length > 10) historyForAI.shift();

    } catch (error) {
      console.error(`Error generating reply for persona ${persona.name}:`, error);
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

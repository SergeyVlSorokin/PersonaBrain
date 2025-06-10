'use server';
import { getSessionById } from '@/lib/storage';
import { summarizeBrainstormingSession as genAISummarize } from '@/ai/flows/summarize-brainstorming-session';
import type { ChatMessage } from '@/lib/types';

export async function requestSummary(sessionId: string, summaryRequest: string): Promise<string> {
  const session = getSessionById(sessionId);
  if (!session) {
    throw new Error('Session not found');
  }

  if (!summaryRequest.trim()) {
    return "Please provide a specific request for the summary (e.g., 'key takeaways', 'action items').";
  }

  if (session.chatHistory.length === 0) {
    return "Cannot generate summary for an empty chat history.";
  }

  const chatHistoryText = session.chatHistory
    .map((msg: ChatMessage) => `${msg.senderName}: ${msg.text}`)
    .join('\n\n'); // Added double newline for better separation in prompt

  try {
    const result = await genAISummarize({
      chatHistory: chatHistoryText,
      summaryRequest: summaryRequest,
    });
    return result.summary;
  } catch (error) {
    console.error("Error generating summary via AI flow:", error);
    // Provide a more user-friendly error message
    if (error instanceof Error && error.message.includes('DEADLINE_EXCEEDED')) {
      return "Failed to generate summary: The request to the AI model timed out. Please try again later or with a shorter chat history.";
    }
    return "Failed to generate summary. An unexpected error occurred with the AI model. Please try again.";
  }
}

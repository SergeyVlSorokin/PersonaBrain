
'use server';
import { getSessionById } from '@/lib/storage';
import { summarizeBrainstormingSession as genAISummarize } from '@/ai/flows/summarize-brainstorming-session';
import type { ChatMessage } from '@/lib/types';

export async function requestSummary(sessionId: string, summaryRequest: string): Promise<string> {
  const session = getSessionById(sessionId);
  if (!session) {
    throw new Error('Session not found. It may have been deleted. Please refresh the page.');
  }

  if (!summaryRequest.trim()) {
    throw new Error("Please provide a specific request for the summary (e.g., 'key takeaways', 'action items').");
  }

  if (session.chatHistory.length === 0) {
    throw new Error("Cannot generate summary for an empty chat history.");
  }

  const chatHistoryText = session.chatHistory
    .map((msg: ChatMessage) => `${msg.senderName}: ${msg.text}`)
    .join('\n\n');

  try {
    const result = await genAISummarize({
      chatHistory: chatHistoryText,
      summaryRequest: summaryRequest,
    });
    return result.summary;
  } catch (error) {
    console.error("Error generating summary via AI flow:", error);
    if (error instanceof Error && error.message.includes('DEADLINE_EXCEEDED')) {
      throw new Error("Failed to generate summary: The request to the AI model timed out. Please try again later or with a shorter chat history.");
    }
    throw new Error("Failed to generate summary. An unexpected error occurred with the AI model. Please try again.");
  }
}

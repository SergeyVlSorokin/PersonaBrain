'use server';
/**
 * @fileOverview Summarizes a brainstorming session based on user input.
 *
 * - summarizeBrainstormingSession - A function that handles the summarization process.
 * - SummarizeBrainstormingSessionInput - The input type for the summarizeBrainstormingSession function.
 * - SummarizeBrainstormingSessionOutput - The return type for the summarizeBrainstormingSession function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SummarizeBrainstormingSessionInputSchema = z.object({
  chatHistory: z
    .string()
    .describe('The complete chat history of the brainstorming session.'),
  summaryRequest: z
    .string()
    .describe(
      'A free-form text input specifying the type of summary needed (e.g., \'summarize the key takeaways,\' \'list all proposed marketing strategies,\' \'what were the main objections raised by @Steve?\').'
    ),
});
export type SummarizeBrainstormingSessionInput = z.infer<
  typeof SummarizeBrainstormingSessionInputSchema
>;

const SummarizeBrainstormingSessionOutputSchema = z.object({
  summary: z.string().describe('The summary of the brainstorming session.'),
});
export type SummarizeBrainstormingSessionOutput = z.infer<
  typeof SummarizeBrainstormingSessionOutputSchema
>;

export async function summarizeBrainstormingSession(
  input: SummarizeBrainstormingSessionInput
): Promise<SummarizeBrainstormingSessionOutput> {
  return summarizeBrainstormingSessionFlow(input);
}

const summarizeBrainstormingSessionPrompt = ai.definePrompt({
  name: 'summarizeBrainstormingSessionPrompt',
  input: {schema: SummarizeBrainstormingSessionInputSchema},
  output: {schema: SummarizeBrainstormingSessionOutputSchema},
  prompt: `You are an AI assistant tasked with summarizing brainstorming sessions.

  Given the following chat history and a specific request, generate a concise and informative summary.

  Chat History:
  {{chatHistory}}

  Summary Request:
  {{summaryRequest}}
  `,
});

const summarizeBrainstormingSessionFlow = ai.defineFlow(
  {
    name: 'summarizeBrainstormingSessionFlow',
    inputSchema: SummarizeBrainstormingSessionInputSchema,
    outputSchema: SummarizeBrainstormingSessionOutputSchema,
  },
  async input => {
    const {output} = await summarizeBrainstormingSessionPrompt(input);
    return output!;
  }
);

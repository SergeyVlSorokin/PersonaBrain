
'use server';

/**
 * @fileOverview Generates a short, catchy name for a brainstorming session based on its topic.
 *
 * - generateSessionName - A function that generates a session name.
 * - GenerateSessionNameInput - The input type for the generateSessionName function.
 * - GenerateSessionNameOutput - The return type for the generateSessionName function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateSessionNameInputSchema = z.object({
  topicDescription: z.string().describe('A detailed description of the brainstorming topic.'),
});
export type GenerateSessionNameInput = z.infer<typeof GenerateSessionNameInputSchema>;

const GenerateSessionNameOutputSchema = z.object({
  sessionName: z.string().describe('A short, catchy, title-like name for the session (2-5 words).'),
});
export type GenerateSessionNameOutput = z.infer<typeof GenerateSessionNameOutputSchema>;

export async function generateSessionName(input: GenerateSessionNameInput): Promise<GenerateSessionNameOutput> {
  return generateSessionNameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateSessionNamePrompt',
  input: {schema: GenerateSessionNameInputSchema},
  output: {schema: GenerateSessionNameOutputSchema},
  prompt: `You are an AI assistant that creates concise and catchy titles. Based on the following detailed topic, create a short, memorable name for a brainstorming session. The name should be 2-5 words long.

Topic Description: {{{topicDescription}}}
`,
});

const generateSessionNameFlow = ai.defineFlow(
  {
    name: 'generateSessionNameFlow',
    inputSchema: GenerateSessionNameInputSchema,
    outputSchema: GenerateSessionNameOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

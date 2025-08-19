
'use server';

/**
 * @fileOverview A flow to generate an additional persona based on a short description.
 *
 * - generateAddOnPersona - A function that handles the generation of an additional persona.
 * - GenerateAddOnPersonaInput - The input type for the generateAddOnPersona function.
 * - GenerateAddOnPersonaOutput - The return type for the generateAddOnPersona function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateAddOnPersonaInputSchema = z.object({
  personaDescription: z
    .string()
    .describe('A short description of the desired persona (e.g., \"a skeptical user experience researcher\").'),
});
export type GenerateAddOnPersonaInput = z.infer<typeof GenerateAddOnPersonaInputSchema>;

const GenerateAddOnPersonaOutputSchema = z.object({
  name: z.string().describe("The persona's full name."),
  role: z.string().describe("A concise job title or role in the context of the topic."),
  description: z.string().describe("A detailed paragraph covering the persona's background, core motivations, and general worldview."),
  knowledge_base: z.array(z.string()).describe("A list of 3-5 specific bullet points detailing the concrete facts, data, or experiences this persona can draw upon. This is their area of expertise."),
  mission: z.string().describe("A single sentence describing what this persona wants to achieve in this specific brainstorming session. What is their primary goal or bias?"),
  communication_style: z.string().describe("A short description of how they talk. Are they data-driven, cynical, optimistic, questioning, anecdotal?"),
});
export type GenerateAddOnPersonaOutput = z.infer<typeof GenerateAddOnPersonaOutputSchema>;

export async function generateAddOnPersona(input: GenerateAddOnPersonaInput): Promise<GenerateAddOnPersonaOutput> {
  return generateAddOnPersonaFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAddOnPersonaPrompt',
  input: {schema: GenerateAddOnPersonaInputSchema},
  output: {schema: GenerateAddOnPersonaOutputSchema},
  prompt: `You are an expert in strategic foresight, brainstorming, and character design. Your task is to generate one distinct, deeply-realized persona based on a short user description.

The persona must possess specific, tangible knowledge, a clear goal, and a unique way of communicating.

User's Persona Description: {{{personaDescription}}}

Output the persona as a JSON object. The object must have the following fields:

- "name": The persona's full name.
- "role": A concise job title or role in the context of the topic.
- "description": A detailed paragraph covering the persona's background, core motivations, and general worldview.
- "knowledge_base": A list of 3-5 specific bullet points detailing the concrete facts, data, or experiences this persona can draw upon. This is their area of expertise.
- "mission": A single sentence describing what this persona wants to achieve in a brainstorming session. What is their primary goal or bias?
- "communication_style": A short description of how they talk. Are they data-driven, cynical, optimistic, questioning, anecdotal?
  `,
});

const generateAddOnPersonaFlow = ai.defineFlow(
  {
    name: 'generateAddOnPersonaFlow',
    inputSchema: GenerateAddOnPersonaInputSchema,
    outputSchema: GenerateAddOnPersonaOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

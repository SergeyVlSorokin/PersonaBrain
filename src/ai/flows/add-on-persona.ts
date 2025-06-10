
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
  name: z.string().describe('The name of the persona.'),
  role: z.string().describe('The role of the persona.'),
  description: z.string().describe('A concise description (around 2-4 sentences) of the persona including background, motivations, communication style, beliefs, etc. Keep the description focused and brief.'),
});
export type GenerateAddOnPersonaOutput = z.infer<typeof GenerateAddOnPersonaOutputSchema>;

export async function generateAddOnPersona(input: GenerateAddOnPersonaInput): Promise<GenerateAddOnPersonaOutput> {
  return generateAddOnPersonaFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateAddOnPersonaPrompt',
  input: {schema: GenerateAddOnPersonaInputSchema},
  output: {schema: GenerateAddOnPersonaOutputSchema},
  prompt: `You are an AI assistant that generates personas based on a short description.

  Based on the following description, generate a persona with a name, role, and a concise description (around 2-4 sentences) including background, motivations, communication style, beliefs, etc. Keep the description focused and brief.

  Description: {{{personaDescription}}}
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

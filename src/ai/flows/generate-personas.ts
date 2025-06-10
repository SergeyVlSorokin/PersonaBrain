'use server';

/**
 * @fileOverview Generates a set of personas for a given brainstorming topic.
 *
 * - generatePersonas - A function that generates a set of personas based on a topic description.
 * - GeneratePersonasInput - The input type for the generatePersonas function.
 * - GeneratePersonasOutput - The return type for the generatePersonas function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GeneratePersonasInputSchema = z.object({
  topicDescription: z.string().describe('A description of the brainstorming topic.'),
  numberOfPersonas: z.number().min(1).max(5).default(3).describe('The number of personas to generate.  Must be between 1 and 5.'),
});
export type GeneratePersonasInput = z.infer<typeof GeneratePersonasInputSchema>;

const PersonaSchema = z.object({
  name: z.string().describe('The name of the persona.'),
  role: z.string().describe('The role of the persona.'),
  description: z.string().describe('A detailed description of the persona, including background, motivations, communication style, and beliefs.'),
});

const GeneratePersonasOutputSchema = z.array(PersonaSchema);
export type GeneratePersonasOutput = z.infer<typeof GeneratePersonasOutputSchema>;

export async function generatePersonas(input: GeneratePersonasInput): Promise<GeneratePersonasOutput> {
  return generatePersonasFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generatePersonasPrompt',
  input: {schema: GeneratePersonasInputSchema},
  output: {schema: GeneratePersonasOutputSchema},
  prompt: `You are an expert in brainstorming and persona creation. Generate a set of distinct personas relevant to the following topic description. The number of personas generated should match the input parameter. Each persona should have a name, role, and detailed description, including their background, motivations, communication style, and beliefs.

Topic Description: {{{topicDescription}}}
Number of Personas: {{{numberOfPersonas}}}

Output the personas as a JSON array of objects, each with "name", "role", and "description" fields. The description field is very important -- it should be a detailed, single-paragraph summary of the persona's background, motivations, communication style, and beliefs. Make sure that the persona is uniquely different from each other and that the personas are relevant to the given topic.

For example, if the topic is "new user onboarding", you might generate personas like:

[
  {
    "name": "Sarah",
    "role": "New User",
    "description": "Sarah is a new user who is unfamiliar with the product. She is motivated to learn how to use the product effectively and efficiently. She is detail-oriented and methodical."
  },
  {
    "name": "David",
    "role": "Power User",
    "description": "David is a power user who is very familiar with the product. He is motivated to use the product to its full potential. He is very analytical and data driven."
  },
  {
    "name": "Emily",
    "role": "Developer",
    "description": "Emily is a developer who is responsible for building and maintaining the product. She wants to ensure that the product is stable, secure, and scalable."
  }
]
`,
});

const generatePersonasFlow = ai.defineFlow(
  {
    name: 'generatePersonasFlow',
    inputSchema: GeneratePersonasInputSchema,
    outputSchema: GeneratePersonasOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);

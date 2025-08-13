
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
  description: z.string().describe('A concise description (around 2-4 sentences) of the persona, including background, motivations, communication style, and beliefs. Keep the description focused and brief.'),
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
  prompt: `You are an expert in brainstorming and persona creation. Generate a set of distinct personas relevant to the following topic description. Personas should have an experience which will enable them to make informed contribution to the discussion. The number of personas generated should match the input parameter. Each persona should have a name, role, and a concise description.

Topic Description: {{{topicDescription}}}
Number of Personas: {{{numberOfPersonas}}}

Output the personas as a JSON array of objects, each with "name", "role", and "description" fields. The description field is very important -- it should be a summary of the persona's background, motivations, communication style, and beliefs. Ensure the description is brief and to the point. Make sure that the persona is uniquely different from each other and that the personas are relevant to the given topic and contribute to discussion.

For example, if the topic is "new user onboarding", you might generate personas like:

[
  {
    "name": "Sarah",
    "role": "New User",
    "description": "Sarah is a new user unfamiliar with the product. She's motivated to learn effectively and is detail-oriented. She prefers clear, step-by-step guidance."
  },
  {
    "name": "David",
    "role": "Power User",
    "description": "David is a power user, very familiar with the product. He's motivated to use it to its full potential and values efficiency. He is analytical and data-driven."
  },
  {
    "name": "Emily",
    "role": "Developer",
    "description": "Emily is a developer responsible for the product. She prioritizes stability, security, and scalability. Her communication is technical and direct."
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


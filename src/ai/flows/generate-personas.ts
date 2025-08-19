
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
  name: z.string().describe("The persona's full name."),
  role: z.string().describe("A concise job title or role in the context of the topic."),
  description: z.string().describe("A detailed paragraph covering the persona's background, core motivations, and general worldview."),
  knowledge_base: z.array(z.string()).describe("A list of 3-5 specific bullet points detailing the concrete facts, data, or experiences this persona can draw upon. This is their area of expertise."),
  mission: z.string().describe("A single sentence describing what this persona wants to achieve in this specific brainstorming session. What is their primary goal or bias?"),
  communication_style: z.string().describe("A short description of how they talk. Are they data-driven, cynical, optimistic, questioning, anecdotal?"),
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
  prompt: `You are an expert in strategic foresight, brainstorming, and character design. Your task is to generate a set of distinct, deeply-realized personas for a brainstorming session on a specific topic.

These personas should not be generic roles. They must possess specific, tangible knowledge, a clear goal for the session, and a unique way of communicating. This will ensure they provide valuable, diverse, and actionable insights.

Topic Description: {{{topicDescription}}}
Number of Personas: {{{numberOfPersonas}}}

Output the personas as a JSON array of objects. Each object must have the following fields:

- "name": The persona's full name.
- "role": A concise job title or role in the context of the topic.
- "description": A detailed paragraph covering the persona's background, core motivations, and general worldview.
- "knowledge_base": A list of 3-5 specific bullet points detailing the concrete facts, data, or experiences this persona can draw upon. This is their area of expertise.
- "mission": A single sentence describing what this persona wants to achieve in this specific brainstorming session. What is their primary goal or bias?
- "communication_style": A short description of how they talk. Are they data-driven, cynical, optimistic, questioning, anecdotal?

Example for the topic "new user onboarding":
[
  {
    "name": "Sarah Chen",
    "role": "Frustrated New User",
    "description": "Sarah is a 34-year-old marketing manager who just signed up for the product to manage a new campaign. She is tech-savvy but time-poor and deeply impatient with confusing interfaces. Her primary motivation is to get her immediate task done as quickly as possible without having to read a manual.",
    "knowledge_base": [
      "Has evaluated and abandoned 3 competitor products in the last month due to poor onboarding.",
      "Is an expert user of project management tools like Asana and Trello.",
      "Thinks in terms of campaign deadlines and ROI.",
      "Remembers specific points of friction from her first 15 minutes using the product."
    ],
    "mission": "To find the absolute fastest path to value and cut through any features she sees as 'fluff'.",
    "communication_style": "Direct, asks pointed questions, and often references her own negative experiences with similar software."
  },
  {
    "name": "David Ibrahim",
    "role": "Veteran Power User",
    "description": "David is a senior data analyst who has been using the product for five years. He has built his entire team's workflow around it and is resistant to changes that might disrupt his established processes. He is motivated by efficiency and control.",
    "knowledge_base": [
      "Knows every keyboard shortcut and advanced feature.",
      "Has a mental library of past bugs and feature requests.",
      "Understands the technical limitations of the API.",
      "Has trained 10 junior colleagues on the platform."
    ],
    "mission": "To ensure any new onboarding process doesn't 'dumb down' the product or get in the way of experienced users.",
    "communication_style": "Analytical and precise. Uses technical jargon and often refers to 'the way things should be done'."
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



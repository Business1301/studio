'use server';

/**
 * @fileOverview This file defines a Genkit flow for analyzing pitch decks.
 *
 * It allows VC/Investors to upload a pitch deck (PDF, PPT) and have the AI analyze it to extract key information like problem, solution, and TAM.
 *
 * @exports {
 *   analyzePitchDeck: (input: AnalyzePitchDeckInput) => Promise<AnalyzePitchDeckOutput>;
 *   AnalyzePitchDeckInput: type
 *   AnalyzePitchDeckOutput: type
 * }
 */

import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';
import {z} from 'genkit';

// Create a dedicated AI instance configured for the powerful multimodal model.
const multimodalAi = genkit({
  plugins: [googleAI({
    // In a production environment, the API key is not needed.
    // The library will automatically use the service account credentials.
  })],
  model: 'googleai/gemini-1.5-pro-preview',
});

const AnalyzePitchDeckInputSchema = z.object({
  pitchDeckDataUri: z
    .string()
    .describe(
      "The pitch deck file (PDF, PPT) as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type AnalyzePitchDeckInput = z.infer<typeof AnalyzePitchDeckInputSchema>;

const AnalyzePitchDeckOutputSchema = z.object({
  problem: z.string().describe('The problem the startup is addressing.'),
  solution: z.string().describe('The startup’s proposed solution to the problem.'),
  tam: z.string().describe('The total addressable market (TAM) for the startup.'),
  summary: z.string().describe('A brief summary of the pitch deck.'),
});
export type AnalyzePitchDeckOutput = z.infer<typeof AnalyzePitchDeckOutputSchema>;

export async function analyzePitchDeck(
  input: AnalyzePitchDeckInput
): Promise<AnalyzePitchDeckOutput> {
  return analyzePitchDeckFlow(input);
}

const analyzePitchDeckFlow = multimodalAi.defineFlow(
  {
    name: 'analyzePitchDeckFlow',
    inputSchema: AnalyzePitchDeckInputSchema,
    outputSchema: AnalyzePitchDeckOutputSchema,
  },
  async (input) => {
    const { output } = await multimodalAi.generate({
      output: { schema: AnalyzePitchDeckOutputSchema },
      prompt: `You are an expert analyst reviewing startup pitch decks.
  Your goal is to extract key information to quickly assess the startup's potential.

  Analyze the content of the provided pitch deck and extract the following information:
  - problem: What problem is the startup trying to solve?
  - solution: What is the startup's proposed solution to the problem?
  - tam: What is the total addressable market (TAM) for the startup?
  - summary: Provide a brief summary of the pitch deck.

  Here is the pitch deck:
  {{media url=pitchDeckDataUri}}
  `,
    });
    return output!;
  }
);

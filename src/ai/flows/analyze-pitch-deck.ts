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

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// A (currently placeholder) tool to extract text from a document.
// In a real-world scenario, this would use a library like pdf-parse or a cloud service like Cloud Vision AI.
const extractDocumentText = ai.defineTool(
  {
    name: 'extractDocumentText',
    description: 'Extracts text content from a document provided as a data URI.',
    inputSchema: z.object({
      documentDataUri: z.string(),
    }),
    outputSchema: z.string(),
  },
  async ({documentDataUri}) => {
    // In a real implementation, you would have logic here to decode the base64 URI
    // and use a library to parse the specific file type (PDF, PPTX, etc.).
    // For this example, we'll pass the media to the model and let it do its best,
    // as we don't have external libraries for parsing. The tool structure is the key takeaway.
    console.log('Document extraction tool called. In a real app, this would parse the file.');
    return `Document content is embedded in the prompt.`;
  }
);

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

const analyzePitchDeckPrompt = ai.definePrompt({
  name: 'analyzePitchDeckPrompt',
  input: {schema: AnalyzePitchDeckInputSchema},
  output: {schema: AnalyzePitchDeckOutputSchema},
  tools: [extractDocumentText],
  prompt: `You are an expert analyst reviewing startup pitch decks.
  Your goal is to extract key information to quickly assess the startup's potential.

  First, use the provided tool to extract the text from the document. Then analyze the content and extract the following information:
  - problem: What problem is the startup trying to solve?
  - solution: What is the startup's proposed solution to the problem?
  - tam: What is the total addressable market (TAM) for the startup?
  - summary: Provide a brief summary of the pitch deck.

  Here is the pitch deck:
  {{media url=pitchDeckDataUri}}
  `,
});

const analyzePitchDeckFlow = ai.defineFlow(
  {
    name: 'analyzePitchDeckFlow',
    inputSchema: AnalyzePitchDeckInputSchema,
    outputSchema: AnalyzePitchDeckOutputSchema,
  },
  async input => {
    const {output} = await analyzePitchDeckPrompt(input);
    return output!;
  }
);

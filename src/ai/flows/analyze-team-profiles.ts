'use server';

/**
 * @fileOverview LinkedIn profile analysis AI agent.
 *
 * - analyzeTeamProfiles - A function that handles the analysis of LinkedIn profiles to understand background, skills, and credibility.
 * - AnalyzeTeamProfilesInput - The input type for the analyzeTeamProfiles function.
 * - AnalyzeTeamProfilesOutput - The return type for the analyzeTeamProfiles function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeTeamProfilesInputSchema = z.object({
  linkedInProfiles: z
    .array(z.string())
    .describe('An array of LinkedIn profile URLs to analyze.'),
});
export type AnalyzeTeamProfilesInput = z.infer<typeof AnalyzeTeamProfilesInputSchema>;

const AnalyzeTeamProfilesOutputSchema = z.array(z.object({
  profileUrl: z.string().describe('The LinkedIn profile URL.'),
  summary: z.string().describe('A summary of the profile, including background, skills, and credibility.'),
}));
export type AnalyzeTeamProfilesOutput = z.infer<typeof AnalyzeTeamProfilesOutputSchema>;

export async function analyzeTeamProfiles(input: AnalyzeTeamProfilesInput): Promise<AnalyzeTeamProfilesOutput> {
  return analyzeTeamProfilesFlow(input);
}

const analyzeProfilePrompt = ai.definePrompt({
  name: 'analyzeProfilePrompt',
  input: {schema: z.object({profileUrl: z.string()})},
  output: {schema: z.object({summary: z.string()})},
  prompt: `You are an expert in analyzing LinkedIn profiles to assess an individual's background, skills, and credibility.

  Analyze the following LinkedIn profile and provide a concise summary of their background, skills, and credibility. Focus on aspects relevant to assessing their suitability as a startup founder. 

  LinkedIn Profile: {{{profileUrl}}}
  `,
});

const analyzeTeamProfilesFlow = ai.defineFlow(
  {
    name: 'analyzeTeamProfilesFlow',
    inputSchema: AnalyzeTeamProfilesInputSchema,
    outputSchema: AnalyzeTeamProfilesOutputSchema,
  },
  async input => {
    const results: AnalyzeTeamProfilesOutput = [];

    for (const profileUrl of input.linkedInProfiles) {
      const {output} = await analyzeProfilePrompt({profileUrl});
      results.push({profileUrl: profileUrl, summary: output!.summary});
    }

    return results;
  }
);

'use server';

/**
 * @fileOverview An AI agent that assesses risk factors based on the outputs of other agents.
 *
 * - assessRiskFactors - A function that analyzes agent outputs to identify potential risks and inconsistencies.
 * - AssessRiskFactorsInput - The input type for the assessRiskFactors function.
 * - AssessRiskFactorsOutput - The return type for the assessRiskFactors function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AssessRiskFactorsInputSchema = z.object({
  pitchDeckAnalysis: z.any().describe('The JSON output from the Pitch Deck Analyst agent.'),
  marketResearch: z.any().describe('The JSON output from the Market Research agent.'),
  teamAnalysis: z.any().describe('The JSON output from the Team Analyst agent.'),
});
export type AssessRiskFactorsInput = z.infer<typeof AssessRiskFactorsInputSchema>;

const AssessRiskFactorsOutputSchema = z.object({
  riskFactors: z.array(z.string()).describe('An array of potential risk factors and inconsistencies identified across the agent outputs.'),
  overallRiskAssessment: z.string().describe('An overall assessment of the risk associated with the startup.'),
});
export type AssessRiskFactorsOutput = z.infer<typeof AssessRiskFactorsOutputSchema>;

export async function assessRiskFactors(input: AssessRiskFactorsInput): Promise<AssessRiskFactorsOutput> {
  return assessRiskFactorsFlow(input);
}

const assessRiskFactorsPrompt = ai.definePrompt({
  name: 'assessRiskFactorsPrompt',
  input: {schema: AssessRiskFactorsInputSchema},
  output: {schema: AssessRiskFactorsOutputSchema},
  prompt: `You are an experienced venture capital investor performing due diligence on a startup. You will be provided with outputs from several AI agents that have analyzed different aspects of the startup, including its pitch deck, market, and team.

  Your task is to analyze these outputs and identify potential risks, inconsistencies, and red flags that could impact the startup's success. Provide a comprehensive risk assessment and identify specific risk factors.

  Here are the outputs from the agents:

  Pitch Deck Analysis: {{{pitchDeckAnalysis}}}
  Market Research: {{{marketResearch}}}
  Team Analysis: {{{teamAnalysis}}}

  Based on these outputs, identify potential risk factors and provide an overall risk assessment. Be specific and justify your assessment with evidence from the agent outputs.

  Format your response as a JSON object with the following structure:
  {
    "riskFactors": ["List of potential risk factors and inconsistencies"],
    "overallRiskAssessment": "Overall assessment of the risk associated with the startup"
  }`,
});

const assessRiskFactorsFlow = ai.defineFlow(
  {
    name: 'assessRiskFactorsFlow',
    inputSchema: AssessRiskFactorsInputSchema,
    outputSchema: AssessRiskFactorsOutputSchema,
  },
  async input => {
    const {output} = await assessRiskFactorsPrompt(input);
    return output!;
  }
);

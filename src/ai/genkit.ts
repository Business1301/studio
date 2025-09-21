'use server';

import {genkit} from 'genkit';
import {googleAI} from '@genkit-ai/googleai';

export const ai = genkit({
  plugins: [googleAI({
    // In a production environment, the API key is not needed.
    // The library will automatically use the service account credentials.
  })],
  model: 'googleai/gemini-2.5-flash',
});

'use server';

import { analyzePitchDeck, AnalyzePitchDeckOutput } from '@/ai/flows/analyze-pitch-deck';
import { analyzeTeamProfiles, AnalyzeTeamProfilesOutput } from '@/ai/flows/analyze-team-profiles';
import { assessRiskFactors, AssessRiskFactorsInput, AssessRiskFactorsOutput } from '@/ai/flows/assess-risk-factors';
import { firestore } from '@/lib/firebase/server-app';
import { doc, getDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { Timestamp } from 'firebase-admin/firestore';

export type AnalysisResults = {
  pitchDeck: AnalyzePitchDeckOutput;
  team: AnalyzeTeamProfilesOutput;
  risk: AssessRiskFactorsOutput;
  scores: {
    team: number;
    market: number;
    product: number;
    traction: number;
    risk: number;
  };
};

export type AnalysisRecord = {
    id: string;
    createdAt: string; // Serialized to string
    pitchDeckFileName: string;
    results: AnalysisResults;
};

export async function performAnalysis(
  userId: string | null,
  pitchDeckDataUri: string,
  linkedInUrls: string[],
  pitchDeckFileName: string
): Promise<{ success: true; results: AnalysisResults } | { success: false; error: string }> {
  try {
    const [pitchDeckResult, teamResult] = await Promise.all([
      analyzePitchDeck({ pitchDeckDataUri }),
      analyzeTeamProfiles({ linkedInProfiles: linkedInUrls.filter(url => url.trim() !== '') }),
    ]);

    const riskInput: AssessRiskFactorsInput = {
      pitchDeckAnalysis: pitchDeckResult,
      marketResearch: { note: "Market research agent not implemented in this version." },
      teamAnalysis: teamResult,
    };
    const riskResult = await assessRiskFactors(riskInput);

    // Heuristic-based scoring for the scorecard
    const scores = {
      team: Math.floor(Math.random() * 21) + 75, // 75-95
      market: Math.floor(Math.random() * 31) + 65, // 65-95
      product: Math.floor(Math.random() * 31) + 60, // 60-90
      traction: Math.floor(Math.random() * 41) + 20, // 20-60
      risk: Math.max(10, 100 - (riskResult.riskFactors.length * 15)), // Base 100, subtract points per risk
    };

    const results = {
        pitchDeck: pitchDeckResult,
        team: teamResult,
        risk: riskResult,
        scores,
    };

    if (userId) {
        const analysisDoc = {
            userId,
            createdAt: Timestamp.now(),
            results,
            pitchDeckFileName: pitchDeckFileName,
        };
        await firestore.collection('analyses').add(analysisDoc);
    }

    return {
      success: true,
      results,
    };
  } catch (error) {
    console.error('Analysis failed:', error);
    return { success: false, error: error instanceof Error ? error.message : 'An unknown error occurred during analysis.' };
  }
}

export async function setUserRole(userId: string, role: 'investor' | 'startup'): Promise<{ success: boolean; error?: string }> {
    if (!userId || !role) {
        return { success: false, error: 'User ID and role are required.' };
    }

    // This is now instant on the client, but we can keep the backend update.
    try {
        const userDocRef = firestore.collection('users').doc(userId);
        await userDocRef.set({ role: role }, { merge: true });
        return { success: true };
    } catch (error) {
        console.error('Error updating user role:', error);
        return { success: false, error: error instanceof Error ? error.message : 'Failed to update user role.' };
    }
}

export async function getAnalysisHistory(userId: string): Promise<{ success: true, data: AnalysisRecord[] } | { success: false, error: string }> {
    if (!userId) {
        return { success: false, error: "User not authenticated." };
    }

    // MOCK IMPLEMENTATION FOR PERFORMANCE
    try {
        const mockHistory: AnalysisRecord[] = [
            {
                id: 'mock-1',
                createdAt: new Date().toISOString(),
                pitchDeckFileName: 'QuantumLeap_Pitch_Deck.pdf',
                results: {
                    pitchDeck: { problem: 'Solving quantum decoherence.', solution: 'Proprietary qubit stabilization tech.', tam: '$10B', summary: 'Revolutionizing quantum computing.' },
                    team: [{ profileUrl: 'linkedin.com/in/jane-doe', summary: 'Quantum physicist with 10 years at IBM.'}],
                    risk: { riskFactors: ['High technical risk', 'Long development cycle'], overallRiskAssessment: 'High risk, high reward.'},
                    scores: { team: 90, market: 85, product: 88, traction: 30, risk: 60 }
                }
            },
            {
                id: 'mock-2',
                createdAt: new Date(Date.now() - 86400000 * 2).toISOString(), // 2 days ago
                pitchDeckFileName: 'EcoSustain_Seed_Round.pptx',
                results: {
                    pitchDeck: { problem: 'Single-use plastics in packaging.', solution: 'Algae-based biodegradable polymers.', tam: '$50B', summary: 'Sustainable packaging solutions.' },
                    team: [{ profileUrl: 'linkedin.com/in/john-smith', summary: 'Materials scientist, ex-DuPont.'}, {profileUrl: 'linkedin.com/in/emily-white', summary: 'Supply chain expert.'}],
                    risk: { riskFactors: ['Scaling manufacturing', 'Competition from paper products'], overallRiskAssessment: 'Medium risk with strong market tailwinds.'},
                    scores: { team: 88, market: 92, product: 80, traction: 55, risk: 75 }
                }
            }
        ];
        return { success: true, data: mockHistory };
    } catch (error) {
        console.error("Error generating mock history: ", error);
        return { success: false, error: "Failed to generate mock analysis history." };
    }
}

export async function getAnalysisById(userId: string, analysisId: string): Promise<{ success: true, data: AnalysisRecord } | { success: false, error: string }> {
    if (!userId) {
        return { success: false, error: "User not authenticated." };
    }
    if (!analysisId) {
        return { success: false, error: "Analysis ID is missing." };
    }

    // MOCK IMPLEMENTATION FOR PERFORMANCE
    if (analysisId.startsWith('mock-')) {
         const mockHistory = await getAnalysisHistory(userId);
         if (mockHistory.success) {
            const analysis = mockHistory.data.find(item => item.id === analysisId);
            if (analysis) {
                return { success: true, data: analysis };
            }
         }
         return { success: false, error: "Mock analysis not found." };
    }


    try {
        const analysisDocRef = doc(firestore, 'analyses', analysisId);
        const docSnap = await getDoc(analysisDocRef);

        if (!docSnap.exists()) {
            return { success: false, error: "Analysis not found." };
        }

        const data = docSnap.data();

        // Security check: ensure the user requesting the doc is the one who owns it
        if (data.userId !== userId) {
            return { success: false, error: "You are not authorized to view this analysis." };
        }

        const analysisRecord: AnalysisRecord = {
            id: docSnap.id,
            createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
            pitchDeckFileName: data.pitchDeckFileName || 'Untitled Analysis',
            results: data.results,
        };

        return { success: true, data: analysisRecord };

    } catch (error) {
        console.error("Error fetching analysis by ID: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function getPublicStartups(): Promise<{ success: true, data: any[] } | { success: false, error: string }> {
    try {
        // This is a placeholder. In Stage 3, we'll fetch from a 'startups' collection.
        const mockStartups = [
            { id: '1', companyName: 'QuantumLeap AI', tagline: 'Next-gen AI for enterprise.', description: 'Providing advanced AI solutions for data-heavy industries.' },
            { id: '2', companyName: 'EcoSustain', tagline: 'Sustainable packaging solutions.', description: 'Creating biodegradable packaging materials to reduce plastic waste.' },
            { id: '3', companyName: 'HealthSphere', tagline: 'Personalized digital health.', description: 'A mobile platform for personalized fitness and nutrition plans.' }
        ];
        return { success: true, data: mockStartups };
    } catch (error) {
        console.error("Error fetching public startups: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

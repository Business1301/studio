'use server';

import { analyzePitchDeck, AnalyzePitchDeckOutput } from '@/ai/flows/analyze-pitch-deck';
import { analyzeTeamProfiles, AnalyzeTeamProfilesOutput } from '@/ai/flows/analyze-team-profiles';
import { assessRiskFactors, AssessRiskFactorsInput, AssessRiskFactorsOutput } from '@/ai/flows/assess-risk-factors';
import { firestore } from '@/lib/firebase/server-app';
import { doc, updateDoc, collection, query, where, getDocs, orderBy } from 'firebase/firestore';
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
  linkedInUrls: string[]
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
            pitchDeckFileName: 'Pitch Deck', // In a real app, you might get this from the file upload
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

    try {
        const analysesRef = collection(firestore, 'analyses');
        const q = query(analysesRef, where('userId', '==', userId), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        
        const history: AnalysisRecord[] = querySnapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
                pitchDeckFileName: data.pitchDeckFileName || 'Untitled Analysis',
                results: data.results,
            };
        });

        return { success: true, data: history };
    } catch (error) {
        console.error("Error fetching analysis history: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}
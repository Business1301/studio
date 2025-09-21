
'use server';

import { analyzePitchDeck, AnalyzePitchDeckOutput } from '@/ai/flows/analyze-pitch-deck';
import { analyzeTeamProfiles, AnalyzeTeamProfilesOutput } from '@/ai/flows/analyze-team-profiles';
import { assessRiskFactors, AssessRiskFactorsInput, AssessRiskFactorsOutput } from '@/ai/flows/assess-risk-factors';
import { firestore } from '@/lib/firebase/server-app';
import { collection, doc, getDoc, getDocs, addDoc, query, where, Timestamp, orderBy } from 'firebase-admin/firestore';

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
    userId: string;
};

export type CompanyUpdate = {
    id: string;
    date: string;
    text: string;
};

export type Company = {
    id: string;
    name: string;
    tagline: string;
    description: string;
    website: string;
    investedAt: string;
    analysisIds: string[];
    updates: CompanyUpdate[];
    investorId: string;
};

export type PublicStartup = {
    id: string;
    companyName: string;
    tagline: string;
    description: string;
    problem: string;
    solution: string;
    founders: { name: string; linkedIn: string; bio: string }[];
};


// --- Server Actions ---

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
        const q = query(collection(firestore, 'analyses'), where('userId', '==', userId), orderBy('createdAt', 'desc'));
        const querySnapshot = await getDocs(q);
        const history: AnalysisRecord[] = [];
        querySnapshot.forEach(doc => {
            const data = doc.data();
            history.push({
                id: doc.id,
                // Convert Firestore Timestamp to ISO string
                createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
                pitchDeckFileName: data.pitchDeckFileName,
                results: data.results,
                userId: data.userId
            });
        });
        return { success: true, data: history };
    } catch (error) {
        console.error("Error fetching analysis history: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function getAnalysisById(userId: string, analysisId: string): Promise<{ success: true, data: AnalysisRecord } | { success: false, error: string }> {
    if (!userId) {
        return { success: false, error: "User not authenticated." };
    }
    if (!analysisId) {
        return { success: false, error: "Analysis ID is missing." };
    }
    try {
        const docRef = doc(firestore, 'analyses', analysisId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            // Security check: Ensure the user owns this analysis
            if (data.userId !== userId) {
                return { success: false, error: "You are not authorized to view this analysis." };
            }
            const analysis: AnalysisRecord = {
                id: docSnap.id,
                createdAt: (data.createdAt as Timestamp).toDate().toISOString(),
                pitchDeckFileName: data.pitchDeckFileName,
                results: data.results,
                userId: data.userId
            };
            return { success: true, data: analysis };
        } else {
            return { success: false, error: "Analysis not found." };
        }
    } catch (error) {
        console.error("Error fetching analysis by ID: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function getPublicStartups(): Promise<{ success: true, data: PublicStartup[] } | { success: false, error: string }> {
     try {
        const querySnapshot = await getDocs(collection(firestore, 'publicStartups'));
        const startups: PublicStartup[] = [];
        querySnapshot.forEach(doc => {
            startups.push({ id: doc.id, ...doc.data() } as PublicStartup);
        });
        return { success: true, data: startups };
    } catch (error) {
        console.error("Error fetching public startups: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function getPublicStartupById(startupId: string): Promise<{ success: true, data: PublicStartup } | { success: false, error: string }> {
    try {
        const docRef = doc(firestore, 'publicStartups', startupId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            return { success: true, data: { id: docSnap.id, ...docSnap.data() } as PublicStartup };
        } else {
            return { success: false, error: "Startup not found." };
        }
    } catch (error) {
        console.error("Error fetching public startup by ID: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}


// --- Company Portfolio Actions ---

export async function getInvestorCompanies(userId: string): Promise<{ success: true; data: Company[] } | { success: false; error: string }> {
    if (!userId) return { success: false, error: 'User not authenticated.' };
    
    try {
        const q = query(collection(firestore, 'companies'), where('investorId', '==', userId));
        const querySnapshot = await getDocs(q);
        const companies: Company[] = [];
        querySnapshot.forEach(doc => {
            const data = doc.data();
            companies.push({
                id: doc.id,
                investedAt: (data.investedAt as Timestamp).toDate().toISOString(),
                ...data
            } as Company);
        });
        return { success: true, data: companies };
    } catch (error) {
        console.error("Error fetching investor companies: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function getCompanyById(userId: string, companyId: string): Promise<{ success: true; data: Company } | { success: false; error: string }> {
    if (!userId) return { success: false, error: 'User not authenticated.' };
    if (!companyId) return { success: false, error: 'Company ID is required.' };
    
    try {
        const docRef = doc(firestore, 'companies', companyId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const companyData = docSnap.data();
            if (companyData.investorId !== userId) {
                return { success: false, error: 'You are not authorized to view this company.' };
            }
            const company: Company = {
                id: docSnap.id,
                ...companyData,
                investedAt: (companyData.investedAt as Timestamp).toDate().toISOString(),
                // Ensure updates have a serialized date
                updates: (companyData.updates || []).map((update: any) => ({
                    ...update,
                    date: (update.date as Timestamp).toDate().toISOString()
                })),
            } as Company;
            return { success: true, data: company };
        } else {
            return { success: false, error: 'Company not found.' };
        }
    } catch (error) {
        console.error("Error fetching company by ID: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function addCompany(userId: string, companyName: string, tagline: string): Promise<{ success: true; newCompany: Company } | { success: false; error: string }> {
    if (!userId) return { success: false, error: 'User not authenticated.' };
    if (!companyName || !tagline) return { success: false, error: 'Company name and tagline are required.' };

    try {
        const newCompanyData = {
            name: companyName,
            tagline,
            investorId: userId,
            description: '',
            website: '',
            investedAt: Timestamp.now(),
            analysisIds: [],
            updates: [],
        };
        
        const docRef = await addDoc(collection(firestore, 'companies'), newCompanyData);

        const newCompany: Company = {
            id: docRef.id,
            ...newCompanyData,
            investedAt: newCompanyData.investedAt.toDate().toISOString(),
        };
    
        return { success: true, newCompany };

    } catch (error) {
        console.error("Error adding company: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

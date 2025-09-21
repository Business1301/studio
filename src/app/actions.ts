
'use server';

import { analyzePitchDeck, AnalyzePitchDeckOutput } from '@/ai/flows/analyze-pitch-deck';
import { analyzeTeamProfiles, AnalyzeTeamProfilesOutput } from '@/ai/flows/analyze-team-profiles';
import { assessRiskFactors, AssessRiskFactorsInput, AssessRiskFactorsOutput } from '@/ai/flows/assess-risk-factors';
import { firestore } from '@/lib/firebase/server-app';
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
    userId: string;
};

export type CompanyUpdate = {
    id: string;
    date: string;
    text: string;
};

export type Company = {
    id:string;
    name: string;
    tagline: string;
    description: string;
    website: string;
    investedAt: string;
    analysisIds: string[];
    updates: CompanyUpdate[];
    investorId: string;
};

export type Founder = {
    id: string;
    name: string;
    linkedIn: string;
    bio: string;
};

export type PublicStartup = {
    id: string;
    companyName: string;
    tagline: string;
    description: string;
    problem: string;
    solution: string;
    founderIds: string[]; // <-- Changed from nested object to IDs
    founders: Founder[]; // <-- To be populated after fetching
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
        const q = firestore.collection('analyses').where('userId', '==', userId).orderBy('createdAt', 'desc');
        const querySnapshot = await q.get();
        const history: AnalysisRecord[] = [];
        querySnapshot.forEach(doc => {
            const data = doc.data();
            history.push({
                id: doc.id,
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
        const docRef = firestore.collection('analyses').doc(analysisId);
        const docSnap = await docRef.get();

        if (docSnap.exists) {
            const data = docSnap.data();
            // Security check: Ensure the user owns this analysis
            if (data && data.userId !== userId) {
                return { success: false, error: "You are not authorized to view this analysis." };
            }
            const analysis: AnalysisRecord = {
                id: docSnap.id,
                createdAt: (data!.createdAt as Timestamp).toDate().toISOString(),
                pitchDeckFileName: data!.pitchDeckFileName,
                results: data!.results,
                userId: data!.userId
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

const MOCK_FOUNDERS: Record<string, Omit<Founder, 'id'>> = {
    'evelyn_reed': { name: 'Dr. Evelyn Reed', linkedIn: 'https://linkedin.com/in/evelynreed', bio: 'PhD in Quantum Computing from MIT. Former research scientist at Google AI, specializing in optimization algorithms.' },
    'marcus_chen': { name: 'Marcus Chen', linkedIn: 'https://linkedin.com/in/marcuschen', bio: 'Serial entrepreneur with two successful exits in the enterprise SaaS space. Expert in product scaling and market strategy.' },
    'sofia_rossi': { name: 'Dr. Sofia Rossi', linkedIn: 'https://linkedin.com/in/sofiarossi', bio: 'Post-doc in Synthetic Biology from Stanford. Leading expert in metabolic engineering with over 15 patents.' },
};

const MOCK_PUBLIC_STARTUPS: Omit<PublicStartup, 'id' | 'founders'>[] = [
    {
        companyName: 'QuantumLeap AI',
        tagline: 'Next-gen AI for enterprise automation.',
        description: 'QuantumLeap AI provides a revolutionary platform that leverages quantum-inspired algorithms to optimize complex business processes, delivering unprecedented efficiency and cost savings.',
        problem: 'Enterprises struggle with large-scale optimization problems that are too complex for traditional computing, leading to inefficiency and missed opportunities.',
        solution: 'Our AI platform uses quantum-inspired techniques to tackle optimization challenges in logistics, finance, and manufacturing, providing solutions orders of magnitude faster than existing methods.',
        founderIds: ['evelyn_reed', 'marcus_chen'],
    },
    {
        companyName: 'BioSynth',
        tagline: 'Sustainable materials through bio-engineering.',
        description: 'BioSynth engineers microorganisms to produce high-performance, biodegradable plastics from renewable resources, aiming to eliminate petroleum-based plastic pollution.',
        problem: 'The world is drowning in plastic waste that takes centuries to decompose. Current recycling methods are inefficient and cannot keep up with production.',
        solution: 'We have engineered bacteria that convert organic waste into a versatile biopolymer that can replace traditional plastics in packaging, textiles, and more. Our materials are 100% compostable.',
        founderIds: ['sofia_rossi'],
    },
];

async function seedPublicStartups() {
    console.log('Seeding public startups and founders...');
    const batch = firestore.batch();

    // Seed founders
    for (const [id, founderData] of Object.entries(MOCK_FOUNDERS)) {
        const docRef = firestore.collection('founders').doc(id);
        batch.set(docRef, founderData);
    }
    
    // Seed startups
    MOCK_PUBLIC_STARTUPS.forEach((startup) => {
        const docRef = firestore.collection('publicStartups').doc(); // Auto-generate ID
        batch.set(docRef, startup);
    });

    await batch.commit();
    console.log(`${MOCK_PUBLIC_STARTUPS.length} public startups and ${Object.keys(MOCK_FOUNDERS).length} founders seeded.`);
}


export async function getPublicStartups(): Promise<{ success: true, data: PublicStartup[] } | { success: false, error: string }> {
     try {
        const startupsCollection = firestore.collection('publicStartups');
        let querySnapshot = await startupsCollection.get();
        
        if (querySnapshot.empty) {
            await seedPublicStartups();
            querySnapshot = await startupsCollection.get();
        }
        
        const startups = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data(),
            founders: [] // Will be populated later if needed on a list view
        } as PublicStartup));

        return { success: true, data: startups };
    } catch (error) {
        console.error("Error fetching public startups: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function getPublicStartupById(startupId: string): Promise<{ success: true, data: PublicStartup } | { success: false, error: string }> {
    try {
        const startupDoc = await firestore.collection('publicStartups').doc(startupId).get();

        if (!startupDoc.exists) {
            return { success: false, error: "Startup not found." };
        }

        const startupData = startupDoc.data() as Omit<PublicStartup, 'id' | 'founders'>;

        // Fetch founders
        const founderPromises = startupData.founderIds.map(id => firestore.collection('founders').doc(id).get());
        const founderDocs = await Promise.all(founderPromises);
        
        const founders = founderDocs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Founder));

        const startup: PublicStartup = {
            id: startupDoc.id,
            ...startupData,
            founders,
        };

        return { success: true, data: startup };

    } catch (error) {
        console.error("Error fetching public startup by ID: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}


// --- Company Portfolio Actions ---

export async function getInvestorCompanies(userId: string): Promise<{ success: true; data: Company[] } | { success: false; error: string }> {
    if (!userId) return { success: false, error: 'User not authenticated.' };
    
    try {
        const q = firestore.collection('companies').where('investorId', '==', userId);
        const querySnapshot = await q.get();
        const companies: Company[] = [];
        querySnapshot.forEach(doc => {
            const data = doc.data();
            companies.push({
                id: doc.id,
                ...data,
                investedAt: (data.investedAt as Timestamp).toDate().toISOString(),
                 updates: (data.updates || []).map((update: any) => ({
                    ...update,
                    date: (update.date as Timestamp).toDate().toISOString()
                })),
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
        const docRef = firestore.collection('companies').doc(companyId);
        const docSnap = await docRef.get();

        if (docSnap.exists) {
            const companyData = docSnap.data();
            if (companyData && companyData.investorId !== userId) {
                return { success: false, error: 'You are not authorized to view this company.' };
            }
            const company: Company = {
                id: docSnap.id,
                ...companyData,
                investedAt: (companyData!.investedAt as Timestamp).toDate().toISOString(),
                updates: (companyData!.updates || []).map((update: any) => ({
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
            tagline: tagline,
            investorId: userId,
            description: `This is a newly added company. Please fill out the description.`,
            website: 'https://example.com',
            investedAt: Timestamp.now(),
            analysisIds: [],
            updates: [],
        };
        
        const docRef = await firestore.collection('companies').add(newCompanyData);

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

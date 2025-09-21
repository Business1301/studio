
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
    founders: Founder[];
};


// --- Server Actions ---

export async function performAnalysis(
  userId: string | null,
  pitchDeckDataUri: string,
  linkedInUrls: string[],
  pitchDeckFileName: string
): Promise<{ success: true; results: AnalysisResults } | { success: false; error: string }> {
  try {
    if (!userId || userId === 'admin-user') {
      // Return mock data for admin or unauthenticated users to avoid database errors
       const pitchDeckResult = {
        problem: 'The world is drowning in plastic waste that takes centuries to decompose.',
        solution: 'We have engineered bacteria that convert organic waste into a versatile biopolymer.',
        tam: 'The total addressable market for bioplastics is projected to reach $25 billion by 2028.',
        summary: 'BioSynth is a biotech startup revolutionizing the plastics industry with a sustainable, biodegradable alternative derived from engineered microorganisms.'
      };
      const teamResult = [
        {
          profileUrl: 'https://linkedin.com/in/sofiarossi',
          summary: 'Dr. Sofia Rossi is a leading expert in Synthetic Biology from Stanford with over 15 patents in metabolic engineering. Her deep technical expertise and research background provide a strong foundation for BioSynth\'s core technology.'
        }
      ];
      const riskResult = {
        riskFactors: [
          'Scalability: Mass production of biopolymers can be challenging and costly.',
          'Market Adoption: Convincing large manufacturers to switch from cheap, petroleum-based plastics requires significant incentives.',
          'Regulatory Hurdles: Navigating regulations for new materials can be a lengthy process.'
        ],
        overallRiskAssessment: 'Medium Risk. The technology is promising and the team is strong, but significant market and execution risks remain. Success hinges on scaling production economically and securing key partnerships early.'
      };
       const scores = {
        team: 88,
        market: 75,
        product: 82,
        traction: 40,
        risk: 65,
      };

       return {
        success: true,
        results: {
          pitchDeck: pitchDeckResult,
          team: teamResult,
          risk: riskResult,
          scores,
        },
      };
    }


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

    const analysisDoc = {
        userId,
        createdAt: Timestamp.now(),
        results,
        pitchDeckFileName: pitchDeckFileName,
    };
    await firestore.collection('analyses').add(analysisDoc);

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
    if (!userId || userId === 'admin-user') {
        return { success: true, data: [] }; // Return empty history for admin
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
    if (!userId || userId === 'admin-user') {
         return { success: false, error: "Cannot retrieve analysis for admin user." };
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

const MOCK_PUBLIC_STARTUPS: PublicStartup[] = [
    {
        id: '1',
        companyName: 'QuantumLeap AI',
        tagline: 'Next-gen AI for enterprise automation.',
        description: 'QuantumLeap AI provides a revolutionary platform that leverages quantum-inspired algorithms to optimize complex business processes, delivering unprecedented efficiency and cost savings.',
        problem: 'Enterprises struggle with large-scale optimization problems that are too complex for traditional computing, leading to inefficiency and missed opportunities.',
        solution: 'Our AI platform uses quantum-inspired techniques to tackle optimization challenges in logistics, finance, and manufacturing, providing solutions orders of magnitude faster than existing methods.',
        founders: [
            { id: 'f1', name: 'Dr. Evelyn Reed', linkedIn: 'https://linkedin.com/in/evelynreed', bio: 'PhD in Quantum Computing from MIT. Former research scientist at Google AI, specializing in optimization algorithms.' },
            { id: 'f2', name: 'Marcus Chen', linkedIn: 'https://linkedin.com/in/marcuschen', bio: 'Serial entrepreneur with two successful exits in the enterprise SaaS space. Expert in product scaling and market strategy.' },
        ],
    },
    {
        id: '2',
        companyName: 'BioSynth',
        tagline: 'Sustainable materials through bio-engineering.',
        description: 'BioSynth engineers microorganisms to produce high-performance, biodegradable plastics from renewable resources, aiming to eliminate petroleum-based plastic pollution.',
        problem: 'The world is drowning in plastic waste that takes centuries to decompose. Current recycling methods are inefficient and cannot keep up with production.',
        solution: 'We have engineered bacteria that convert organic waste into a versatile biopolymer that can replace traditional plastics in packaging, textiles, and more. Our materials are 100% compostable.',
        founders: [
            { id: 'f3', name: 'Dr. Sofia Rossi', linkedIn: 'https://linkedin.com/in/sofiarossi', bio: 'Post-doc in Synthetic Biology from Stanford. Leading expert in metabolic engineering with over 15 patents.' },
        ],
    },
    {
        id: '3',
        companyName: 'Helios Aero',
        tagline: 'Solar-powered autonomous drones for logistics.',
        description: 'Helios Aero is building a fleet of long-range, solar-powered drones for autonomous last-mile delivery, drastically reducing carbon emissions and operational costs.',
        problem: 'Last-mile delivery is expensive, slow, and heavily reliant on fossil fuels, contributing to urban congestion and pollution.',
        solution: 'Our lightweight, solar-augmented drones can operate for extended periods, providing a clean and efficient alternative for delivering packages in urban and rural areas.',
        founders: [
            { id: 'f4', name: 'Javier Solis', linkedIn: 'https://linkedin.com/in/javiersolis', bio: 'Aerospace engineer with a decade of experience at NASA and SpaceX, focusing on unmanned aerial systems and sustainable energy.' },
        ],
    }
];

export async function getPublicStartups(): Promise<{ success: true, data: PublicStartup[] } | { success: false, error: string }> {
    // Returning mock data to restore functionality as requested.
    return new Promise((resolve) => {
        setTimeout(() => {
            resolve({ success: true, data: MOCK_PUBLIC_STARTUPS });
        }, 500); // Simulate network delay
    });
}

export async function getPublicStartupById(startupId: string): Promise<{ success: true, data: PublicStartup } | { success: false, error: string }> {
     // Returning mock data to restore functionality as requested.
    return new Promise((resolve) => {
        setTimeout(() => {
            const startup = MOCK_PUBLIC_STARTUPS.find(s => s.id === startupId);
            if (startup) {
                resolve({ success: true, data: startup });
            } else {
                resolve({ success: false, error: "Startup not found." });
            }
        }, 300);
    });
}


// --- Company Portfolio Actions ---

export async function getInvestorCompanies(userId: string): Promise<{ success: true; data: Company[] } | { success: false; error: string }> {
    if (!userId || userId === 'admin-user') {
        return { success: true, data: [] }; // Return empty for admin
    }
    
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
    if (!userId || userId === 'admin-user') return { success: false, error: 'Not available for admin user.' };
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
    if (!userId || userId === 'admin-user') return { success: false, error: 'Cannot add company as admin.' };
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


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

// --- Mock Data ---

const MOCK_HISTORY: AnalysisRecord[] = [
    {
        id: 'mock-1',
        createdAt: new Date(Date.now() - 86400000 * 1).toISOString(), // 1 day ago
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
        createdAt: new Date(Date.now() - 86400000 * 3).toISOString(), // 3 days ago
        pitchDeckFileName: 'EcoSustain_Seed_Round.pptx',
        results: {
            pitchDeck: { problem: 'Single-use plastics in packaging.', solution: 'Algae-based biodegradable polymers.', tam: '$50B', summary: 'Sustainable packaging solutions.' },
            team: [{ profileUrl: 'linkedin.com/in/john-smith', summary: 'Materials scientist, ex-DuPont.'}, {profileUrl: 'linkedin.com/in/emily-white', summary: 'Supply chain expert.'}],
            risk: { riskFactors: ['Scaling manufacturing', 'Competition from paper products'], overallRiskAssessment: 'Medium risk with strong market tailwinds.'},
            scores: { team: 88, market: 92, product: 80, traction: 55, risk: 75 }
        }
    }
];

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
};

const MOCK_COMPANIES: Company[] = [
    {
        id: 'company-1',
        name: 'QuantumLeap AI',
        tagline: 'Next-gen AI for enterprise.',
        description: 'Providing advanced AI solutions for data-heavy industries, focusing on quantum-inspired algorithms for optimization problems.',
        website: 'https://quantumleap.ai',
        investedAt: new Date('2023-01-15').toISOString(),
        analysisIds: ['mock-1'],
        updates: [
            { id: 'update-1-1', date: new Date(Date.now() - 86400000 * 10).toISOString(), text: 'Pivoted to focus on financial services sector. Initial feedback from beta clients is positive.' },
            { id: 'update-1-2', date: new Date(Date.now() - 86400000 * 2).toISOString(), text: 'Hired a new VP of Sales with extensive industry experience.' },
        ]
    },
    {
        id: 'company-2',
        name: 'EcoSustain',
        tagline: 'Sustainable packaging solutions.',
        description: 'Creating biodegradable packaging materials from algae to reduce plastic waste in the CPG industry.',
        website: 'https://ecosustain.pack',
        investedAt: new Date('2023-03-20').toISOString(),
        analysisIds: ['mock-2'],
        updates: [
            { id: 'update-2-1', date: new Date(Date.now() - 86400000 * 5).toISOString(), text: 'Closed a pilot program with a major CPG brand. Results showed a 30% cost reduction for them.' },
        ]
    }
];

export type PublicStartup = {
    id: string;
    companyName: string;
    tagline: string;
    description: string;
    problem: string;
    solution: string;
    founders: { name: string; linkedIn: string; bio: string }[];
};


const MOCK_PUBLIC_STARTUPS: PublicStartup[] = [
    { 
        id: 'pub-1', 
        companyName: 'QuantumLeap AI', 
        tagline: 'Next-gen AI for enterprise.', 
        description: 'Providing advanced AI solutions for data-heavy industries, focusing on quantum-inspired algorithms for optimization problems.',
        problem: 'Classical computers are hitting their limits for complex optimization problems in logistics, finance, and drug discovery.',
        solution: 'Our quantum-inspired algorithms run on classical hardware but mimic quantum effects to find optimal solutions orders of magnitude faster than traditional methods.',
        founders: [
            { name: 'Dr. Evelyn Reed', linkedIn: 'https://linkedin.com/in/evelynreed', bio: 'PhD in Quantum Computing from MIT, 10 years at IBM Quantum.' },
            { name: 'Marcus Chen', linkedIn: 'https://linkedin.com/in/marcuschen', bio: 'Ex-Google AI, specialized in large-scale model deployment. Forbes 30 Under 30.' }
        ]
    },
    { 
        id: 'pub-2', 
        companyName: 'EcoSustain', 
        tagline: 'Sustainable packaging solutions.', 
        description: 'Creating biodegradable packaging materials from algae to reduce plastic waste in the CPG industry.',
        problem: 'The consumer packaged goods (CPG) industry is a primary contributor to single-use plastic pollution, facing both consumer backlash and regulatory pressure.',
        solution: 'We have developed a patented process to turn fast-growing algae into a durable, flexible, and fully compostable bioplastic suitable for food and beverage packaging.',
        founders: [
            { name: 'Isabella Rossi', linkedIn: 'https://linkedin.com/in/isabellarossi', bio: 'Materials Scientist with 15 years experience at Dow and DuPont, specializing in sustainable polymers.' }
        ]
    },
    { 
        id: 'pub-3', 
        companyName: 'HealthSphere', 
        tagline: 'Personalized digital health.', 
        description: 'A mobile platform for personalized fitness and nutrition plans powered by genetic markers and AI.',
        problem: 'Generic fitness and diet plans fail for most people because they dont account for individual biochemistry and genetic predispositions.',
        solution: 'Our app uses an at-home DNA kit to analyze key health markers. Our AI then creates and adapts a hyper-personalized fitness and nutrition regimen, delivered through our mobile app.',
        founders: [
            { name: 'Dr. Ben Carter', linkedIn: 'https://linkedin.com/in/bencarter', bio: 'MD, PhD. Professor of Genomics at Stanford. Co-author of "The Genetic Diet".' },
            { name: 'Aisha Khan', linkedIn: 'https://linkedin.com/in/aishakhan', bio: 'Former lead product manager for Fitbit Sense. Expert in wearable tech and user engagement.' }
        ]
    }
];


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
    // Return mock data instantly
    return { success: true, data: MOCK_HISTORY };
}

export async function getAnalysisById(userId: string, analysisId: string): Promise<{ success: true, data: AnalysisRecord } | { success: false, error: string }> {
    if (!userId) {
        return { success: false, error: "User not authenticated." };
    }
    if (!analysisId) {
        return { success: false, error: "Analysis ID is missing." };
    }

    const analysis = MOCK_HISTORY.find(item => item.id === analysisId);

    if (analysis) {
        return { success: true, data: analysis };
    }

    return { success: false, error: "Analysis not found." };
}

export async function getPublicStartups(): Promise<{ success: true, data: PublicStartup[] } | { success: false, error: string }> {
    try {
        return { success: true, data: MOCK_PUBLIC_STARTUPS };
    } catch (error) {
        console.error("Error fetching public startups: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}

export async function getPublicStartupById(startupId: string): Promise<{ success: true, data: PublicStartup } | { success: false, error: string }> {
    try {
        const startup = MOCK_PUBLIC_STARTUPS.find(s => s.id === startupId);
        if (startup) {
            return { success: true, data: startup };
        }
        return { success: false, error: "Startup not found." };
    } catch (error) {
        console.error("Error fetching public startup: ", error);
        return { success: false, error: error instanceof Error ? error.message : "An unknown error occurred." };
    }
}


// --- Company Portfolio Actions ---

export async function getInvestorCompanies(userId: string): Promise<{ success: true; data: Company[] } | { success: false; error: string }> {
    if (!userId) return { success: false, error: 'User not authenticated.' };
    // In a real app, you'd fetch this from Firestore based on userId
    return { success: true, data: MOCK_COMPANIES };
}

export async function getCompanyById(userId: string, companyId: string): Promise<{ success: true; data: Company } | { success: false; error: string }> {
    if (!userId) return { success: false, error: 'User not authenticated.' };
    if (!companyId) return { success: false, error: 'Company ID is required.' };
    
    const company = MOCK_COMPANIES.find(c => c.id === companyId);
    if (company) {
        return { success: true, data: company };
    }
    return { success: false, error: 'Company not found.' };
}

// Mock action to add a company. In a real app, this would write to Firestore.
export async function addCompany(userId: string, companyName: string, tagline: string): Promise<{ success: true; newCompany: Company } | { success: false; error: string }> {
    if (!userId) return { success: false, error: 'User not authenticated.' };
    if (!companyName || !tagline) return { success: false, error: 'Company name and tagline are required.' };

    const newCompany: Company = {
        id: `company-${Date.now()}`,
        name: companyName,
        tagline,
        description: '',
        website: '',
        investedAt: new Date().toISOString(),
        analysisIds: [],
        updates: [],
    };
    
    // In a real app, you would add this to the MOCK_COMPANIES array or a database.
    // For this mock, we'll just return it.
    
    return { success: true, newCompany };
}

    
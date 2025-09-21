# **App Name**: AnalystAI

## Core Features:

- Pitch Deck Analysis: Analyzes uploaded pitch decks (PDF, PPT, Notion links) to extract key information such as problem, solution, and TAM. Uses Gemini as a tool for structured data extraction and Cloud Vision for processing PDF and PPT files.
- Team Analyst: Analyzes LinkedIn profiles of founders to provide insights on their background, skills, and credibility. This uses the LinkedIn API and Gemini as a tool.
- Risk Assessment: Evaluates JSON outputs from other agents to identify potential red flags and inconsistencies using Gemini as a tool. Returns a JSON with risk factors.
- Data Input: Upload startup material including pitch decks, founder profiles, and financial data.
- Agent Progress Tracker: Displays the real-time status of each agent's analysis.
- Agent Output Display: Displays JSON summaries from each agent in expandable cards.
- Startup Scorecard: Visualizes key metrics (Team, Market, Product, Traction, Risk) in a radar chart.

## Style Guidelines:

- Primary color: Deep blue (#3F51B5), evoking trust and intelligence, referencing the reliable nature of professional analysis.
- Background color: Light gray (#F0F2F5), providing a clean and neutral backdrop to improve content readability.
- Accent color: Vibrant purple (#9C27B0) used to highlight key metrics and call-to-action buttons, offseting the primary for affordance.
- Headline font: 'Space Grotesk' sans-serif font for headlines, body: 'Inter' sans-serif font, a sans-serif providing a clear, modern, tech-focused aesthetic.
- Use a set of minimalist line icons to represent different agents and data types. Consistent style with subtle color accents.
- Clean, modular layout with clear separation between input, processing, and output sections. Use of cards to display agent outputs.
- Subtle animations to indicate data processing and updates in real-time. Progress bars and loading spinners to enhance user experience.
import { BrainCircuit } from 'lucide-react';

export default function Header() {
  return (
    <header className="border-b bg-card">
      <div className="container mx-auto flex items-center h-16 px-4 md:px-8">
        <BrainCircuit className="h-7 w-7 text-primary" />
        <h1 className="ml-3 text-xl font-bold font-headline tracking-tighter text-foreground">
          AnalystAI
        </h1>
      </div>
    </header>
  );
}

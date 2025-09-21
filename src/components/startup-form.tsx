'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { UploadCloud, PlusCircle, XCircle, Send, RotateCcw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface StartupFormProps {
  onSubmit: (pitchDeckDataUri: string, linkedInUrls: string[]) => void;
  onReset: () => void;
  isRunning: boolean;
  hasResults: boolean;
}

export default function StartupForm({ onSubmit, onReset, isRunning, hasResults }: StartupFormProps) {
  const [pitchDeckFile, setPitchDeckFile] = useState<File | null>(null);
  const [pitchDeckDataUri, setPitchDeckDataUri] = useState<string | null>(null);
  const [linkedInUrls, setLinkedInUrls] = useState<string[]>(['']);
  const { toast } = useToast();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) { // 10MB limit
        toast({
          variant: 'destructive',
          title: 'File too large',
          description: 'Please upload a pitch deck under 10MB.',
        });
        return;
      }
      setPitchDeckFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setPitchDeckDataUri(e.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlChange = (index: number, value: string) => {
    const newUrls = [...linkedInUrls];
    newUrls[index] = value;
    setLinkedInUrls(newUrls);
  };

  const handleAddUrlInput = () => {
    if (linkedInUrls.length < 5) {
      setLinkedInUrls([...linkedInUrls, '']);
    }
  };

  const handleRemoveUrlInput = (index: number) => {
    if (linkedInUrls.length > 1) {
      const newUrls = linkedInUrls.filter((_, i) => i !== index);
      setLinkedInUrls(newUrls);
    }
  };
  
  const handleInternalReset = () => {
    setPitchDeckFile(null);
    setPitchDeckDataUri(null);
    setLinkedInUrls(['']);
    onReset();
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!pitchDeckDataUri) {
      toast({
        variant: 'destructive',
        title: 'Missing Pitch Deck',
        description: 'Please upload a pitch deck to begin analysis.',
      });
      return;
    }
    const validUrls = linkedInUrls.filter(url => url.trim() !== '');
    if (validUrls.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Missing LinkedIn Profiles',
        description: 'Please provide at least one founder LinkedIn profile.',
      });
      return;
    }
    onSubmit(pitchDeckDataUri, validUrls);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-headline text-lg">New Analysis</CardTitle>
        <CardDescription>Upload a pitch deck and add founder profiles.</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="pitch-deck">Pitch Deck</Label>
            <div className="relative">
                <Input id="pitch-deck" type="file" accept=".pdf,.ppt,.pptx" onChange={handleFileChange} className="hidden" disabled={isRunning} />
                <Label htmlFor="pitch-deck" className={cn("border-2 border-dashed rounded-lg p-4 flex flex-col items-center justify-center text-center cursor-pointer hover:border-primary", isRunning && "cursor-not-allowed opacity-50")}>
                    <UploadCloud className="w-8 h-8 text-muted-foreground" />
                    <span className="mt-2 text-sm font-medium text-foreground">
                      {pitchDeckFile ? pitchDeckFile.name : 'Click to upload or drag & drop'}
                    </span>
                    <span className="mt-1 text-xs text-muted-foreground">PDF, PPT, PPTX (Max 10MB)</span>
                </Label>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Founder LinkedIn Profiles</Label>
            {linkedInUrls.map((url, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  type="url"
                  placeholder="https://linkedin.com/in/founder"
                  value={url}
                  onChange={(e) => handleUrlChange(index, e.target.value)}
                  disabled={isRunning}
                  required
                />
                {linkedInUrls.length > 1 ? (
                  <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveUrlInput(index)} disabled={isRunning}>
                    <XCircle className="h-5 w-5 text-muted-foreground" />
                  </Button>
                ) : <div className="w-10 h-10"/>}
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={handleAddUrlInput} disabled={isRunning || linkedInUrls.length >= 5} className="w-full">
              <PlusCircle className="mr-2 h-4 w-4" /> Add Profile
            </Button>
          </div>

          <div className="flex gap-2">
            {hasResults ? (
                <Button type="button" onClick={handleInternalReset} className="w-full" variant="outline">
                    <RotateCcw />
                    Start New Analysis
                </Button>
            ) : (
                <Button type="submit" disabled={isRunning} className="w-full bg-accent hover:bg-accent/90">
                    {isRunning ? <Loader className="animate-spin" /> : <Send />}
                    {isRunning ? 'Analyzing...' : 'Run Analysis'}
                </Button>
            )}
            </div>
        </form>
      </CardContent>
    </Card>
  );
}

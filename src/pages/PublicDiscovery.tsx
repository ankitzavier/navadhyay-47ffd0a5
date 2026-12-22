import { ArrowLeft, UserRound } from 'lucide-react';
import { useNavigate, useSearchParams } from '@/lib/router-compat';
import AISearchBar from '@/components/landing/AISearchBar';
import { Button } from '@/components/ui/button';

export default function PublicDiscovery() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Button variant="ghost" className="gap-2" onClick={() => navigate('/')}><ArrowLeft className="h-4 w-4" /> Navadhyay</Button>
          <Button variant="ghost" className="gap-2" onClick={() => navigate('/auth?mode=login')}><UserRound className="h-4 w-4" /> Sign in</Button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 md:py-12">
        <h1 className="text-3xl font-bold">Explore nearby</h1>
        <div className="mt-6 max-w-3xl">
          <AISearchBar initialQuery={params.get('q') ?? ''} browse />
        </div>
      </main>
    </div>
  );
}
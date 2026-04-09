import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import StudentBottomNav from '@/components/StudentBottomNav';
import LazyImage from '@/components/LazyImage';
import { ArrowLeft, ExternalLink, AlertTriangle, Coins } from 'lucide-react';

interface EarnApp {
  id: string;
  name: string;
  logo_url: string | null;
  description: string | null;
  play_store_link: string | null;
  category: string;
  tags: string[];
  meta_info: string | null;
}

const EarnMoney = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('all');
  const [show18Warning, setShow18Warning] = useState(false);
  const [confirmed18, setConfirmed18] = useState(false);

  const { data: apps = [], isLoading } = useQuery({
    queryKey: ['earn-apps'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('earn_apps')
        .select('id, name, logo_url, description, play_store_link, category, tags, meta_info')
        .eq('is_active', true)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as EarnApp[];
    },
  });

  const filteredApps = activeTab === 'all'
    ? apps.filter(a => confirmed18 || a.category !== '18+')
    : apps.filter(a => a.category === activeTab);

  const handleTabChange = (value: string) => {
    if (value === '18+' && !confirmed18) {
      setShow18Warning(true);
      return;
    }
    setActiveTab(value);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-base font-bold text-foreground flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-accent" /> Earn Money
            </h1>
            <p className="text-[10px] text-muted-foreground">Install apps & earn rewards</p>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 max-w-lg mx-auto">
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="w-full grid grid-cols-4">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="browser">Browser</TabsTrigger>
            <TabsTrigger value="apk">APK</TabsTrigger>
            <TabsTrigger value="18+">18+</TabsTrigger>
          </TabsList>

          {['all', 'browser', 'apk', '18+'].map(tab => (
            <TabsContent key={tab} value={tab} className="mt-4 space-y-3">
              {isLoading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
                ))
              ) : filteredApps.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground py-8">No apps available yet</p>
              ) : (
                filteredApps.map(app => (
                  <AppCard key={app.id} app={app} />
                ))
              )}
            </TabsContent>
          ))}
        </Tabs>

        {/* Referral section */}
        <Card className="mt-6 border-accent/20 bg-accent/5">
          <CardContent className="p-4 text-center">
            <h3 className="text-sm font-semibold text-foreground">💰 Refer & Earn</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Share your referral code from your profile to earn bonus rewards when friends join!
            </p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => navigate('/student/profile')}>
              View Referral Code
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 18+ Warning Dialog */}
      <AlertDialog open={show18Warning} onOpenChange={setShow18Warning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-destructive" /> 18+ Content Warning
            </AlertDialogTitle>
            <AlertDialogDescription>
              This section is only for users aged 18 and above. These apps may involve risk.
              <span className="block mt-2 font-medium text-destructive">Too risky — play at your own risk!</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Go Back</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { setConfirmed18(true); setActiveTab('18+'); }}
            >
              I'm 18+, Continue
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <StudentBottomNav />
    </div>
  );
};

const AppCard = ({ app }: { app: EarnApp }) => (
  <Card className="overflow-hidden hover:shadow-md transition-shadow">
    <CardContent className="p-3 flex items-center gap-3">
      {/* App logo */}
      <div className="w-14 h-14 rounded-xl overflow-hidden shrink-0 bg-muted">
        {app.logo_url ? (
          <LazyImage src={app.logo_url} alt={app.name} className="w-14 h-14 rounded-xl" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-2xl font-bold text-muted-foreground">
            {app.name.charAt(0)}
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <h3 className="text-sm font-semibold text-foreground truncate">{app.name}</h3>
        <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{app.description || 'Install and earn rewards'}</p>
        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
          {app.tags?.map(tag => (
            <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 py-0">{tag}</Badge>
          ))}
        </div>
      </div>

      {/* Action */}
      {app.play_store_link && (
        <Button
          size="sm"
          variant="default"
          className="shrink-0 text-xs"
          onClick={() => window.open(app.play_store_link!, '_blank')}
        >
          <ExternalLink className="w-3 h-3 mr-1" /> Install
        </Button>
      )}
    </CardContent>
  </Card>
);

export default EarnMoney;

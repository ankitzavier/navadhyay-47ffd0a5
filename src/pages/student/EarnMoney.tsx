import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StudentBottomNav from '@/components/StudentBottomNav';
import { ArrowLeft, Server, ClipboardList, IndianRupee, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';

const EarnMoney = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [claiming, setClaiming] = useState<string | null>(null);

  const { data: tasks, isLoading } = useQuery({
    queryKey: ['micro-tasks'],
    queryFn: async () => {
      const { data } = await supabase.from('micro_tasks').select('*')
        .order('created_at', { ascending: false });
      return (data as any[]) || [];
    },
  });

  const claimTask = async (taskId: string) => {
    if (!user) return;
    setClaiming(taskId);
    const { error } = await supabase.from('micro_tasks')
      .update({ claimed_by: user.id, status: 'claimed' } as any)
      .eq('id', taskId)
      .eq('status', 'open');
    setClaiming(null);
    if (error) { toast.error(error.message); return; }
    toast.success('Task claimed! Complete it to earn your reward.');
    queryClient.invalidateQueries({ queryKey: ['micro-tasks'] });
  };

  const serverTasks = tasks?.filter((t: any) => t.type === 'server') || [];
  const regularTasks = tasks?.filter((t: any) => t.type === 'task') || [];

  const TaskCard = ({ task }: { task: any }) => {
    const isClaimed = task.status === 'claimed';
    const isClaimedByMe = task.claimed_by === user?.id;
    return (
      <Card className="border-0 shadow-sm">
        <CardContent className="p-4">
          <div className="flex items-start justify-between mb-2">
            <h3 className="font-semibold text-sm text-foreground">{task.title}</h3>
            <Badge className={`text-[10px] ${isClaimed ? 'bg-yellow-500/10 text-yellow-600' : 'bg-green-500/10 text-green-600'} border-0`}>
              {isClaimed ? (isClaimedByMe ? 'In Progress' : 'Taken') : 'Open'}
            </Badge>
          </div>
          {task.description && <p className="text-xs text-muted-foreground mb-3">{task.description}</p>}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 text-accent font-semibold text-sm">
              <IndianRupee className="w-3.5 h-3.5" />₹{task.reward}
            </div>
            {!isClaimed && (
              <Button size="sm" className="h-8 text-xs" onClick={() => claimTask(task.id)} disabled={claiming === task.id}>
                {claiming === task.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Claim Task'}
              </Button>
            )}
            {isClaimedByMe && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <CheckCircle2 className="w-3.5 h-3.5" /> You claimed this
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center gap-3 max-w-lg mx-auto">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <div>
            <h1 className="text-base font-bold text-foreground">Earn Money 💸</h1>
            <p className="text-[10px] text-muted-foreground">Complete tasks and earn rewards</p>
          </div>
        </div>
      </div>

      <div className="px-4 mt-4 max-w-lg mx-auto">
        <Tabs defaultValue="server" className="w-full">
          <TabsList className="w-full bg-muted/50 rounded-xl p-1">
            <TabsTrigger value="server" className="flex-1 rounded-lg text-xs gap-1.5 data-[state=active]:bg-background">
              <Server className="w-3.5 h-3.5" /> Server
            </TabsTrigger>
            <TabsTrigger value="tasks" className="flex-1 rounded-lg text-xs gap-1.5 data-[state=active]:bg-background">
              <ClipboardList className="w-3.5 h-3.5" /> Tasks
            </TabsTrigger>
          </TabsList>

          <TabsContent value="server" className="mt-4">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : serverTasks.length === 0 ? (
              <div className="text-center py-16">
                <Server className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">No server tasks available right now</p>
                <p className="text-xs text-muted-foreground mt-1">Check back soon for data entry tasks!</p>
              </div>
            ) : (
              <div className="space-y-3">{serverTasks.map((t: any) => <TaskCard key={t.id} task={t} />)}</div>
            )}
          </TabsContent>

          <TabsContent value="tasks" className="mt-4">
            {isLoading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
            ) : regularTasks.length === 0 ? (
              <div className="text-center py-16">
                <ClipboardList className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-muted-foreground text-sm">No tasks available right now</p>
                <p className="text-xs text-muted-foreground mt-1">Check back soon for surveys & reviews!</p>
              </div>
            ) : (
              <div className="space-y-3">{regularTasks.map((t: any) => <TaskCard key={t.id} task={t} />)}</div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <StudentBottomNav />
    </div>
  );
};

export default EarnMoney;

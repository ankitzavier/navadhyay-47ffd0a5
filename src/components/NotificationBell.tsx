import { useEffect, useId, useState, useMemo } from 'react';
import { Bell, ShoppingBag, Megaphone, Sparkles, Bell as BellIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { motion, AnimatePresence } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';

type FilterKey = 'all' | 'market' | 'admin' | 'feature' | 'system';

const FILTERS: { key: FilterKey; label: string; icon: typeof Bell }[] = [
  { key: 'all', label: 'All', icon: BellIcon },
  { key: 'market', label: 'Market', icon: ShoppingBag },
  { key: 'admin', label: 'By Admin', icon: Megaphone },
  { key: 'feature', label: 'New Feature', icon: Sparkles },
  { key: 'system', label: 'System', icon: BellIcon },
];

const typeIcon: Record<string, string> = {
  membership_approved: '✅',
  membership_rejected: '❌',
  billing_reminder: '💰',
  new_message: '💬',
  market: '🛍️',
  listing: '🛍️',
  admin: '📢',
  feature: '✨',
  info: 'ℹ️',
};

const categorize = (n: any): FilterKey => {
  const t = (n.type || '').toLowerCase();
  if (t.includes('market') || t.includes('listing') || t.includes('order')) return 'market';
  if (t.includes('admin') || t.includes('broadcast') || t.includes('announce')) return 'admin';
  if (t.includes('feature') || t.includes('update') || t.includes('release')) return 'feature';
  return 'system';
};

const NotificationBell = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const instanceId = useId().replace(/:/g, '-');
  const [filter, setFilter] = useState<FilterKey>('all');

  const { data: notifications } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false })
        .limit(50);
      return data || [];
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (!user?.id) return;
    const channelName = `notifications-bell-${user.id}-${instanceId}`;
    const existing = supabase.getChannels().find((c) => c.topic === `realtime:${channelName}`);
    if (existing) supabase.removeChannel(existing);
    const channel = supabase.channel(channelName);
    channel.on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${user.id}` }, () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
    });
    channel.subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, instanceId, queryClient]);

  const markReadMutation = useMutation({
    mutationFn: async (id: string) => { await supabase.from('notifications').update({ read: true }).eq('id', id); },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from('notifications').update({ read: true }).eq('user_id', user.id).eq('read', false);
    queryClient.invalidateQueries({ queryKey: ['notifications', user.id] });
  };

  const unreadCount = notifications?.filter((n: any) => !n.read).length || 0;

  const filtered = useMemo(() => {
    if (!notifications) return [];
    if (filter === 'all') return notifications;
    return notifications.filter((n: any) => categorize(n) === filter);
  }, [notifications, filter]);

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button className="relative p-2 rounded-xl hover:bg-muted transition-colors">
          <Bell className="w-5 h-5 text-foreground" />
          <AnimatePresence>
            {unreadCount > 0 && (
              <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                className="absolute -top-0.5 -right-0.5 w-5 h-5 bg-destructive text-destructive-foreground text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount > 9 ? '9+' : unreadCount}
              </motion.span>
            )}
          </AnimatePresence>
        </button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col">
        <SheetHeader className="px-4 py-3 border-b border-border shrink-0">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-base">Notifications</SheetTitle>
            {unreadCount > 0 && (
              <button onClick={markAllRead} className="text-xs text-accent font-medium">Mark all read</button>
            )}
          </div>
        </SheetHeader>

        {/* Category pills (chat-hub style) */}
        <div className="px-3 py-2.5 border-b border-border shrink-0 overflow-x-auto no-scrollbar">
          <div className="flex gap-2 w-max">
            {FILTERS.map(({ key, label, icon: Icon }) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  onClick={() => setFilter(key)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                    active ? 'bg-foreground text-background shadow-sm' : 'bg-muted/60 text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              <Bell className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              No notifications yet
            </div>
          ) : (
            <div className="divide-y divide-border">
              {filtered.map((n: any) => (
                <button key={n.id} onClick={() => !n.read && markReadMutation.mutate(n.id)}
                  className={`w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors flex gap-3 items-start ${!n.read ? 'bg-accent/5' : ''}`}>
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0 text-lg">
                    {typeIcon[n.type] || '🔔'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className={`text-sm truncate ${!n.read ? 'font-semibold text-foreground' : 'text-foreground/80'}`}>{n.title}</p>
                      <span className="text-[10px] text-muted-foreground shrink-0">
                        {n.created_at ? formatDistanceToNow(new Date(n.created_at), { addSuffix: false }) : ''}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{n.message}</p>
                  </div>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-accent shrink-0 mt-2" />}
                </button>
              ))}
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default NotificationBell;

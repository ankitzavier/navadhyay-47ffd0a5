import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Calendar, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import StudentBottomNav from '@/components/StudentBottomNav';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';

const MyLibrary = () => {
  const { user } = useAuth();
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data: memberships, isLoading } = useQuery({
    queryKey: ['my-memberships', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('student_memberships')
        .select('*, libraries(name, address, opening_time, closing_time)')
        .eq('student_user_id', user!.id)
        .order('created_at', { ascending: false });
      return data || [];
    },
    enabled: !!user,
  });

  const approved = memberships?.filter((m: any) => m.status === 'approved') || [];
  const pending = memberships?.filter((m: any) => m.status === 'pending') || [];

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-8 max-w-lg mx-auto">
        <h1 className="text-xl font-bold text-foreground mb-1">My Library</h1>
        <p className="text-sm text-muted-foreground mb-6">Your memberships & access codes</p>

        {isLoading ? (
          <div className="flex justify-center py-12"><div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin" /></div>
        ) : memberships?.length === 0 ? (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
            <BookOpen className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground mb-1">No memberships yet</p>
            <p className="text-xs text-muted-foreground">Browse and join a library from Discover</p>
          </motion.div>
        ) : (
          <>
            {approved.length > 0 && (
              <div className="space-y-4 mb-6">
                {approved.map((m: any, i: number) => (
                  <motion.div key={m.id} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                    <Card className="border-0 shadow-md overflow-hidden">
                      <div className="bg-gradient-to-r from-accent to-accent/80 p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-accent-foreground">
                            <BookOpen className="w-5 h-5" />
                            <span className="font-bold">{m.libraries?.name || 'Library'}</span>
                          </div>
                          <Badge className="bg-accent-foreground/20 text-accent-foreground border-0 text-[10px]">Active</Badge>
                        </div>
                      </div>
                      <CardContent className="p-4">
                        {/* Expandable QR section */}
                        <button onClick={() => setExpandedId(expandedId === m.id ? null : m.id)}
                          className="w-full flex items-center justify-between py-2 text-sm text-muted-foreground">
                          <span>Tap to {expandedId === m.id ? 'hide' : 'show'} QR code</span>
                          {expandedId === m.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>

                        <AnimatePresence>
                          {expandedId === m.id && (
                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden">
                              <div className="flex flex-col items-center py-4">
                                <div className="bg-background p-3 rounded-xl shadow-inner">
                                  <QRCodeSVG value={m.unique_code} size={140} />
                                </div>
                                <p className="text-sm font-mono text-muted-foreground mt-3 bg-muted px-3 py-1 rounded-lg">#{m.unique_code}</p>
                                <p className="text-[10px] text-muted-foreground mt-2">Show this QR code at the library entrance</p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <div className="p-3 rounded-xl bg-muted/50">
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1"><Calendar className="w-3 h-3" /> Start</div>
                            <p className="text-sm font-medium text-foreground">{m.start_date || '-'}</p>
                          </div>
                          <div className="p-3 rounded-xl bg-muted/50">
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1"><Clock className="w-3 h-3" /> Expires</div>
                            <p className="text-sm font-medium text-foreground">{m.end_date || '-'}</p>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            )}

            {pending.length > 0 && (
              <>
                <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Pending Approval</h2>
                <div className="space-y-3">
                  {pending.map((m: any) => (
                    <Card key={m.id} className="border-0 shadow-sm">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <BookOpen className="w-4 h-4 text-orange-500" />
                            <span className="font-medium text-foreground">{m.libraries?.name || 'Library'}</span>
                          </div>
                          <Badge variant="secondary" className="text-[10px]">⏳ Pending</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">Waiting for library admin approval</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default MyLibrary;

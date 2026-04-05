import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen, Building2, Home, User, GraduationCap, Plus, ShoppingBag } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import StudentBottomNav from '@/components/StudentBottomNav';
import NotificationBell from '@/components/NotificationBell';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const categories = [
  { icon: BookOpen, label: 'Libraries', color: 'bg-accent/10 text-accent', path: '/student/search?type=library' },
  { icon: Building2, label: 'Hostels', color: 'bg-green-500/10 text-green-600', path: '/student/search?type=hostel' },
  { icon: Home, label: 'PG / Rooms', color: 'bg-orange-500/10 text-orange-600', path: '/student/search?type=pg' },
  { icon: GraduationCap, label: 'Coaching', color: 'bg-blue-500/10 text-blue-600', path: '/student/search?type=coaching' },
];

const StudentHome = () => {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const { data: memberships } = useQuery({
    queryKey: ['my-memberships-home', user?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('student_memberships')
        .select('*, libraries(name, address)')
        .eq('student_user_id', user!.id)
        .eq('status', 'approved')
        .limit(3);
      return data || [];
    },
    enabled: !!user,
  });

  const handleSearch = () => {
    if (search.trim()) navigate(`/student/search?q=${encodeURIComponent(search)}`);
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Sticky Header */}
      <div className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border px-4 py-3">
        <div className="flex items-center justify-between max-w-lg mx-auto">
          <div>
            <p className="text-xs text-muted-foreground">Welcome back,</p>
            <h1 className="text-base font-bold text-foreground">{profile?.display_name || 'Student'} 👋</h1>
          </div>
          <div className="flex items-center gap-1">
            <NotificationBell />
            <button onClick={() => navigate('/student/profile')} className="p-2 rounded-xl hover:bg-muted transition-colors">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-8 h-8 rounded-full object-cover" />
              ) : (
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-accent" />
                </div>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Search */}
      <div className="px-4 mt-4 max-w-lg mx-auto">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search libraries, hostels, coaching..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pl-10 h-12 bg-muted/50 border-0 rounded-xl" />
        </div>
      </div>

      {/* Categories */}
      <div className="px-4 mt-6 max-w-lg mx-auto">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Browse</h2>
        <div className="grid grid-cols-4 gap-3">
          {categories.map(({ icon: Icon, label, color, path }, i) => (
            <motion.button key={label} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              onClick={() => navigate(path)} className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-card border border-border hover:shadow-md transition-all active:scale-95">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}><Icon className="w-5 h-5" /></div>
              <span className="text-[11px] font-medium text-foreground">{label}</span>
            </motion.button>
          ))}
        </div>
      </div>

      {/* Your Libraries */}
      {memberships && memberships.length > 0 && (
        <div className="px-4 mt-6 max-w-lg mx-auto">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Your Libraries</h2>
            <button onClick={() => navigate('/student/my-library')} className="text-xs text-accent font-medium">View All</button>
          </div>
          <div className="space-y-3">
            {memberships.map((m: any, i: number) => (
              <motion.div key={m.id} initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="border-0 shadow-sm cursor-pointer hover:shadow-md transition-shadow" onClick={() => navigate('/student/scanner')}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                          <BookOpen className="w-5 h-5 text-accent" />
                        </div>
                        <div>
                          <p className="font-semibold text-sm text-foreground">{m.libraries?.name}</p>
                          <p className="text-xs text-muted-foreground">{m.libraries?.address || 'Library'}</p>
                        </div>
                      </div>
                      <Badge className="bg-green-500/10 text-green-600 border-0 text-[10px]">Active</Badge>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Sell & Earn */}
      <div className="px-4 mt-6 max-w-lg mx-auto">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="p-5 rounded-2xl bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-500/20 cursor-pointer"
          onClick={() => navigate('/student/create-listing')}>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground mb-0.5">💰 Sell & Earn</h3>
              <p className="text-xs text-muted-foreground">Sell notes, books, or offer tuition services</p>
            </div>
          </div>
        </motion.div>
      </div>

      {/* FAB - Create Listing */}
      <button onClick={() => navigate('/student/create-listing')}
        className="fixed bottom-24 right-4 w-14 h-14 rounded-full bg-accent text-accent-foreground shadow-lg flex items-center justify-center hover:scale-105 transition-transform active:scale-95 z-20">
        <Plus className="w-6 h-6" />
      </button>

      <StudentBottomNav />
    </div>
  );
};

export default StudentHome;

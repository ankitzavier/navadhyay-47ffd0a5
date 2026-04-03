import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, BookOpen, Building2, Home } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/contexts/AuthContext';
import StudentBottomNav from '@/components/StudentBottomNav';

const categories = [
  { icon: BookOpen, label: 'Libraries', color: 'bg-blue-500/10 text-blue-600', path: '/student/search?type=library' },
  { icon: Building2, label: 'Hostels', color: 'bg-green-500/10 text-green-600', path: '/student/search?type=hostel' },
  { icon: Home, label: 'PG / Rooms', color: 'bg-orange-500/10 text-orange-600', path: '/student/search?type=pg' },
];

const StudentHome = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');

  const handleSearch = () => {
    if (search.trim()) {
      navigate(`/student/search?q=${encodeURIComponent(search)}`);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      {/* Header */}
      <div className="bg-primary px-4 pt-12 pb-8 rounded-b-3xl">
        <p className="text-primary-foreground/70 text-sm">Welcome back,</p>
        <h1 className="text-xl font-bold text-primary-foreground">
          {profile?.display_name || 'Student'} 👋
        </h1>

        {/* Search */}
        <div className="mt-5 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search libraries, hostels, PGs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            className="pl-10 h-12 bg-background border-0 rounded-xl"
          />
        </div>
      </div>

      {/* Categories */}
      <div className="px-4 mt-6">
        <h2 className="text-lg font-semibold text-foreground mb-4">Browse Categories</h2>
        <div className="grid grid-cols-3 gap-3">
          {categories.map(({ icon: Icon, label, color, path }) => (
            <button
              key={label}
              onClick={() => navigate(path)}
              className="flex flex-col items-center gap-2 p-5 rounded-2xl bg-card border border-border hover:shadow-md transition-shadow"
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
                <Icon className="w-6 h-6" />
              </div>
              <span className="text-sm font-medium text-foreground">{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Info */}
      <div className="px-4 mt-8">
        <div className="p-5 rounded-2xl bg-accent/5 border border-accent/20">
          <h3 className="font-semibold text-foreground mb-1">🎯 Find your perfect study spot</h3>
          <p className="text-sm text-muted-foreground">
            Browse nearby libraries with real-time seat availability, pricing, and reviews.
          </p>
        </div>
      </div>

      <StudentBottomNav />
    </div>
  );
};

export default StudentHome;

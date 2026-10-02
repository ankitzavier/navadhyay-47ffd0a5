import { ReactNode } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Home, ScanLine, BookOpen, MoreHorizontal, User, Plus, Coins, Trophy, UserPlus, Lightbulb, MessageSquare, Sparkles, Users, Moon, Sun, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useTheme } from "@/contexts/ThemeContext";
import HomeVectorScene, { type HomeScene } from './HomeVectorScene';

const homeScenes: Record<string, HomeScene> = { Home: 'home', Marketplace: 'search', Scanner: 'scanner', 'My Hub': 'hub', Chat: 'chat', More: 'more', Profile: 'profile' };

const navItems = [
  { icon: Home, label: "Home", path: "/student/home" },
  { icon: Sparkles, label: "Marketplace", path: "/student/explore" },
  { icon: ScanLine, label: "Scanner", path: "/student/scanner" },
  { icon: BookOpen, label: "My Hub", path: "/student/my-library" },
  { icon: MessageSquare, label: "Chat", path: "/student/chat-hub" },
  { icon: MoreHorizontal, label: "More", path: "/student/more" },
  { icon: User, label: "Profile", path: "/student/profile" },
];

const TIPS = [
  "💡 Daily 25-min focus blocks > 4-hour cramming",
  "📖 Teach what you learn — best retention trick",
  "🌙 7-8 hrs sleep = your memory's best friend",
  "💪 20 min walk before study boosts focus 20%",
  "📝 Summarize in your own words, don't highlight",
];

interface Props {
  children: ReactNode;
  /** Hide the left nav rail (e.g. when the page already has its own header context). */
  hideLeftRail?: boolean;
  /** Let the middle column use the full width (grids / feeds instead of a reading column). */
  wide?: boolean;
  homeDesign?: boolean;
}

const StudentDesktopShell = ({ children, hideLeftRail, wide, homeDesign = false }: Props) => {

  const navigate = useNavigate();
  const location = useLocation();
  const { profile, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isMobile = useIsMobile();
  const tip = TIPS[new Date().getDate() % TIPS.length];

  const isActive = (path: string) =>
    location.pathname === path ||
    (path !== "/student/home" && location.pathname.startsWith(path));

  // Mobile: render children once directly — page keeps its own header + bottom nav. No double-wrap.
  if (isMobile) return <>{children}</>;

  if (homeDesign) return (
    <div className="student-home-design min-h-screen bg-student-surface text-student-ink">
      <div className="mx-auto grid max-w-[1680px] grid-cols-[220px_minmax(0,1fr)] 2xl:grid-cols-[228px_minmax(0,1fr)_252px]">
        <aside className="sticky top-0 flex h-screen flex-col border-r border-student-rim bg-card px-3 py-7 xl:px-4">
          <div className="px-3 pb-8">
            <p className="student-heading text-xl font-bold text-student-ink">Navadhyay<span className="text-student-orange">.</span></p>
            <p className="mt-2 text-sm text-muted-foreground">Hi, {profile?.display_name?.split(' ')[0] || 'Student'}</p>
          </div>
          <nav aria-label="Student navigation" className="space-y-1">
            {navItems.map((item) => <Button key={item.path} variant="ghost" onClick={() => navigate(item.path)}
              className={`h-11 w-full justify-start gap-3 rounded-xl px-3 text-sm ${isActive(item.path) ? 'bg-student-blue font-semibold text-primary-foreground hover:bg-student-blue/90 hover:text-primary-foreground' : 'font-medium text-muted-foreground hover:bg-muted hover:text-student-ink'}`}>
               <HomeVectorScene kind={homeScenes[item.label]} className="h-6 w-6" />{item.label}
            </Button>)}
          </nav>
          <div className="mt-auto space-y-2 border-t border-student-rim pt-4">
            <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-student-ink" onClick={toggleTheme} aria-label={theme === 'dark' ? 'Turn off dark mode' : 'Turn on dark mode'}>
               <HomeVectorScene kind={theme === 'dark' ? 'sun' : 'moon'} className="h-6 w-6" />{theme === 'dark' ? 'Light mode' : 'Dark mode'}
            </Button>
             <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive" onClick={signOut}><HomeVectorScene kind="logout" className="h-6 w-6" />Log out</Button>
          </div>
            <Button className="mt-4 w-full gap-2 rounded-lg bg-student-blue text-primary-foreground hover:bg-student-blue/90" onClick={() => navigate('/student/create-listing')}>
             <HomeVectorScene kind="sell" className="h-6 w-6" />Create listing
          </Button>
        </aside>
        <main className="min-w-0">{children}</main>
        <aside className="sticky top-0 hidden h-screen overflow-y-auto border-l border-student-rim bg-card/50 px-4 py-8 2xl:block">
          <p className="mb-4 px-1 text-xs font-semibold uppercase text-muted-foreground">For you</p>
          <div className="space-y-1">
            {[
               { scene: 'tip' as HomeScene, title: 'Tip of the day', text: tip.replace(/^\p{Extended_Pictographic}\s*/u, ''), action: undefined },
               { scene: 'earn' as HomeScene, title: 'Earn money', text: 'Explore ways to earn online', action: '/student/earn' },
               { scene: 'ranking' as HomeScene, title: 'Leaderboard', text: 'Top study streaks this week', action: '/student/leaderboard' },
               { scene: 'invite' as HomeScene, title: 'Invite friends', text: 'Share Navadhyay with friends', action: '/student/invite' },
               { scene: 'community' as HomeScene, title: 'Community', text: 'Connect with other students', action: '/student/chat-hub?tab=community' },
             ].map(({ scene, title, text, action }) => action ?
              <Button key={title} variant="ghost" onClick={() => navigate(action)} className="h-auto w-full flex-col items-start whitespace-normal rounded-lg px-3 py-3 text-left hover:bg-muted">
                 <span className="flex items-center gap-2 text-sm font-semibold"><HomeVectorScene kind={scene} className={`h-7 w-7 ${title === 'Earn money' ? 'text-student-green' : title === 'Leaderboard' ? 'text-student-orange' : 'text-student-blue'}`} />{title}</span>
                <span className="mt-2 text-xs font-normal leading-relaxed text-muted-foreground">{text}</span>
              </Button> :
              <div key={title} className="mb-3 rounded-lg border border-student-rim bg-card px-3 py-4">
                 <p className="flex items-center gap-2 text-sm font-semibold"><HomeVectorScene kind={scene} className="h-7 w-7 text-student-green" />{title}</p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{text}</p>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-[1400px] mx-auto grid grid-cols-[240px_minmax(0,1fr)_300px] gap-6 px-6 py-6">
          {/* LEFT RAIL */}
          {!hideLeftRail && (
            <aside className="sticky top-6 self-start space-y-1">
              <div className="px-3 mb-4">
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  Navadhyay
                </p>
                <p className="text-[11px] text-muted-foreground mt-0.5">
                  Hi {profile?.display_name?.split(" ")[0] || "Student"} 👋
                </p>
              </div>
              {navItems.map((item) => {
                const active = isActive(item.path);
                return (
                  <button
                    key={item.path}
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                      active
                        ? "bg-accent/10 text-accent"
                        : "text-foreground hover:bg-muted"
                    }`}
                  >
                    <item.icon className="w-4 h-4" />
                    {item.label}
                  </button>
                );
              })}
              <div className="pt-3">
                <Button
                  className="w-full gap-2"
                  onClick={() => navigate("/student/create-listing")}
                >
                  <Plus className="w-4 h-4" /> Create listing
                </Button>
              </div>
            </aside>
          )}

          {/* MIDDLE */}
          <main className={`min-w-0 ${hideLeftRail ? "col-span-2" : ""}`}>
            <div className={wide ? "w-full" : "max-w-2xl mx-auto"}>{children}</div>
          </main>


          {/* RIGHT RAIL */}
          <aside className="sticky top-6 self-start space-y-3">
            <div className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-center gap-2 mb-2">
                <Lightbulb className="w-4 h-4 text-amber-500" />
                <p className="text-xs font-semibold text-foreground">
                  Tip of the day
                </p>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">{tip}</p>
            </div>

            <button
              onClick={() => navigate("/student/earn")}
              className="w-full text-left rounded-lg border border-border bg-card p-4 hover:bg-muted transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <Coins className="w-4 h-4 text-emerald-600" />
                <p className="text-xs font-semibold text-foreground">Earn money</p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Verified apps to make your first ₹ online
              </p>
            </button>

            <button
              onClick={() => navigate("/student/leaderboard")}
              className="w-full text-left rounded-lg border border-border bg-card p-4 hover:bg-muted transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <Trophy className="w-4 h-4 text-yellow-500" />
                <p className="text-xs font-semibold text-foreground">
                  Leaderboard
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Top study streaks this week
              </p>
            </button>

            <button
              onClick={() => navigate("/student/invite")}
              className="w-full text-left rounded-lg border border-border bg-card p-4 hover:bg-muted transition-colors"
            >
              <div className="flex items-center gap-2 mb-1">
                <UserPlus className="w-4 h-4 text-accent" />
                <p className="text-xs font-semibold text-foreground">
                  Invite friends
                </p>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Get badge upgrades for every signup
              </p>
            </button>

            <a
              href="https://www.reddit.com/search/?q=indian%20students%20study"
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-lg border border-border bg-card p-4 hover:bg-muted transition-colors"
            >
              <p className="text-xs font-semibold text-foreground mb-0.5">
                💬 Community
              </p>
              <p className="text-[11px] text-muted-foreground">
                Reddit · r/IndiaStudents
              </p>
            </a>
          </aside>
        </div>
      </div>
  );
};

export default StudentDesktopShell;

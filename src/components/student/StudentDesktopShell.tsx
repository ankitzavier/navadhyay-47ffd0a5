import { ReactNode } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { Home, Search, ScanLine, BookOpen, MoreHorizontal, User, Plus, Coins, Trophy, UserPlus, Lightbulb, MessageSquare, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";

const navItems = [
  { icon: Home, label: "Home", path: "/student/home" },
  { icon: Search, label: "Discover", path: "/student/search" },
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
}

const StudentDesktopShell = ({ children, hideLeftRail, wide }: Props) => {

  const navigate = useNavigate();
  const location = useLocation();
  const { profile } = useAuth();
  const isMobile = useIsMobile();
  const tip = TIPS[new Date().getDate() % TIPS.length];

  const isActive = (path: string) =>
    location.pathname === path ||
    (path !== "/student/home" && location.pathname.startsWith(path));

  // Mobile: render children once directly — page keeps its own header + bottom nav. No double-wrap.
  if (isMobile) return <>{children}</>;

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
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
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
            <div className="rounded-2xl border border-border bg-card p-4">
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
              className="w-full text-left rounded-2xl border border-border bg-card p-4 hover:bg-muted transition-colors"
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
              className="w-full text-left rounded-2xl border border-border bg-card p-4 hover:bg-muted transition-colors"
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
              className="w-full text-left rounded-2xl border border-border bg-card p-4 hover:bg-muted transition-colors"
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
              className="block rounded-2xl border border-border bg-card p-4 hover:bg-muted transition-colors"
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

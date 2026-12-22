import { useState } from 'react';
import { Link, useNavigate } from '@/lib/router-compat';
import { ArrowUpRight, ChevronDown, Moon, Sun } from 'lucide-react';
import brandLogo from '@/assets/navadhyay-logo.png';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useTheme } from '@/contexts/ThemeContext';
import LandingMenu from './LandingMenu';
import { landingNavigation, type LandingAudience, type LandingNavGroup } from './landingNavigation';

function DesktopNavGroup({ group }: { group: LandingNavGroup }) {
  const [open, setOpen] = useState(false);
  const item = group.items[0];

  if (group.direct) {
    return (
      <a href={item.to} className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground">
        {group.label}
      </a>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground data-[state=open]:bg-muted data-[state=open]:text-foreground"
          aria-label={`${group.label} menu`}
        >
          {group.label}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={10}
        collisionPadding={16}
        className="w-[min(38rem,calc(100vw-2rem))] rounded-2xl border-border/80 bg-popover/95 p-3 shadow-luxe backdrop-blur-xl"
      >
        <div className="grid gap-1 sm:grid-cols-2">
          {group.items.map(({ label, description, to, icon: Icon }) => {
            const content = (
              <>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">{label}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{description}</span>
                </span>
              </>
            );
            const className = 'flex items-start gap-3 rounded-xl p-3 text-left transition-colors hover:bg-muted focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

            return to.startsWith('#') ? (
              <a key={label} href={to} onClick={() => setOpen(false)} className={className}>{content}</a>
            ) : (
              <Link key={label} to={to} onClick={() => setOpen(false)} className={className}>{content}</Link>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export default function LandingHeader({ audience }: { audience: LandingAudience }) {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();
  const isStudent = audience === 'student';
  const homePath = isStudent ? '/' : '/business';
  const loginPath = isStudent ? '/auth?mode=login' : '/auth?role=admin&mode=login';
  const signupPath = isStudent ? '/auth?role=student&mode=signup' : '/auth?role=admin&mode=signup';
  const switchPath = isStudent ? '/business' : '/';

  return (
    <nav className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur-xl" aria-label={isStudent ? 'Student navigation' : 'Business navigation'}>
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <button onClick={() => navigate(homePath)} className="flex shrink-0 items-center gap-2.5" aria-label={isStudent ? 'Navadhyay home' : 'Navadhyay for Business home'}>
          <img src={brandLogo} alt="Navadhyay" className="h-8 w-8 rounded-lg" />
          <span className="text-lg font-semibold tracking-tight">Navadhyay</span>
          {!isStudent && <span className="hidden text-xs font-semibold text-accent sm:inline">for Business</span>}
        </button>

        <div className="hidden items-center gap-0.5 lg:flex">
          {landingNavigation[audience].map((group) => <DesktopNavGroup key={group.label} group={group} />)}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button variant="ghost" size="icon" onClick={toggleTheme} className="h-9 w-9 text-muted-foreground" aria-label="Toggle theme">
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="sm" onClick={() => navigate(loginPath)} className="hidden lg:inline-flex">Sign in</Button>
          <Button variant="ghost" size="sm" onClick={() => navigate(switchPath)} className="hidden gap-1.5 lg:inline-flex">
            {isStudent ? <><span className="hidden min-[1150px]:inline">For </span>Business</> : <><span className="hidden min-[1150px]:inline">Student </span>App</>}
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" className="rounded-full px-3 sm:px-4" onClick={() => navigate(signupPath)}>
            {isStudent ? <><span className="hidden min-[380px]:inline">Get started</span><span className="min-[380px]:hidden">Join</span></> : <><span className="hidden min-[1150px]:inline">Start free trial</span><span className="min-[1150px]:hidden">Free trial</span></>}
          </Button>
          <LandingMenu audience={audience} />
        </div>
      </div>
    </nav>
  );
}

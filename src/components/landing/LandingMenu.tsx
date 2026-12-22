import { Link } from '@/lib/router-compat';
import { ArrowUpRight, ChevronDown, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { landingNavigation, type LandingAudience } from './landingNavigation';

export default function LandingMenu({ audience }: { audience: LandingAudience }) {
  const isStudent = audience === 'student';
  const groups = landingNavigation[audience];
  const loginPath = isStudent ? '/auth?mode=login' : '/auth?role=admin&mode=login';
  const signupPath = isStudent ? '/auth?role=student&mode=signup' : '/auth?role=admin&mode=signup';

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 lg:hidden" aria-label="Open menu"><Menu className="h-5 w-5" /></Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[90vw] max-w-sm overflow-y-auto p-5">
        <SheetHeader className="pr-8 text-left">
          <SheetTitle>{isStudent ? 'Explore Navadhyay' : 'Navadhyay for Business'}</SheetTitle>
          <SheetDescription>{isStudent ? 'Places, books aur study tools—ek hi jagah.' : 'Listing, enquiries aur daily business tools.'}</SheetDescription>
        </SheetHeader>

        <nav className="mt-6 space-y-2" aria-label="Mobile navigation">
          {groups.map((group) => {
            if (group.direct) {
              const item = group.items[0];
              return (
                <SheetClose asChild key={group.label}>
                  <a href={item.to} className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3.5 font-semibold">
                    <item.icon className="h-5 w-5 text-accent" />{group.label}
                  </a>
                </SheetClose>
              );
            }

            return (
              <details key={group.label} className="group rounded-xl border border-border/70 bg-card/50 open:bg-card">
                <summary className="flex cursor-pointer list-none items-center justify-between rounded-xl px-4 py-3.5 text-sm font-semibold marker:hidden">
                  {group.label}
                  <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <div className="space-y-1 px-2 pb-2">
                  {group.items.map((item) => {
                    const content = <><item.icon className="h-4 w-4 shrink-0 text-accent" /><span>{item.label}</span></>;
                    const className = 'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground';
                    return (
                      <SheetClose asChild key={item.label}>
                        {item.to.startsWith('#')
                          ? <a href={item.to} className={className}>{content}</a>
                          : <Link to={item.to} className={className}>{content}</Link>}
                      </SheetClose>
                    );
                  })}
                </div>
              </details>
            );
          })}
        </nav>

        <div className="mt-6 grid grid-cols-2 gap-2 border-t border-border pt-5">
          <SheetClose asChild><Button asChild variant="outline"><Link to={loginPath}>Sign in</Link></Button></SheetClose>
          <SheetClose asChild><Button asChild><Link to={signupPath}>{isStudent ? 'Get started' : 'Free trial'}</Link></Button></SheetClose>
        </div>
        <SheetClose asChild>
          <Link to={isStudent ? '/admin' : '/'} className="mt-3 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">
            {isStudent ? 'For Business' : 'Student App'}<ArrowUpRight className="h-4 w-4" />
          </Link>
        </SheetClose>
      </SheetContent>
    </Sheet>
  );
}

import { ReactNode } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Compass, ArrowLeft } from 'lucide-react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { AdminSidebar } from '@/components/AdminSidebar';
import BottomNav from '@/components/BottomNav';
import { Button } from '@/components/ui/button';
import { useIsMobile } from '@/hooks/use-mobile';

interface AdminLayoutProps {
  children: ReactNode;
  title?: string;
}

const AdminLayout = ({ children, title }: AdminLayoutProps) => {
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const isMorePage = location.pathname === '/more';

  if (isMobile) {
    return (
      <div className="min-h-screen bg-background pb-20">
        {isMorePage && (
          <header className="sticky top-0 z-40 h-12 flex items-center px-2 bg-background/95 backdrop-blur-lg border-b border-border">
            <Button variant="ghost" size="icon" onClick={() => navigate(-1)} aria-label="Back">
              <ArrowLeft className="w-5 h-5" />
            </Button>
          </header>
        )}
        {children}
        {!isMorePage && <BottomNav />}
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AdminSidebar />
        <div className="flex-1 flex flex-col">
          <header className="h-14 flex items-center border-b border-border px-4 bg-card">
            <SidebarTrigger className="mr-3" />
            {title && <h1 className="text-lg font-semibold text-foreground">{title}</h1>}
            <div className="ml-auto flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/student/search')}
                title="Discover marketplace"
                aria-label="Discover marketplace"
              >
                <Compass className="w-5 h-5" />
              </Button>
            </div>
          </header>
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AdminLayout;

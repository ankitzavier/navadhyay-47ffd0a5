import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw, Home } from 'lucide-react';

interface Props { children: React.ReactNode }
interface State { error: Error | null }

/**
 * Per-route error boundary. A crash inside one lazy route no longer takes the
 * whole app down — the shell (nav, auth) stays mounted and the user can retry
 * or go home instead of getting a blank screen.
 */
class RouteErrorBoundary extends React.Component<Props, State> {
  override state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Route crashed:', error, info.componentStack);
  }

  private reset = () => this.setState({ error: null });

  override render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm text-center">
          <h1 className="text-lg font-bold text-foreground mb-1">Yeh page load nahi ho paya</h1>
          <p className="text-sm text-muted-foreground mb-5">
            {error.message || 'Kuch unexpected ho gaya. Dobara try karo.'}
          </p>
          <div className="flex gap-2 justify-center">
            <Button onClick={this.reset} className="gap-2">
              <RefreshCw className="w-4 h-4" /> Try again
            </Button>
            <Button variant="outline" onClick={() => { window.location.href = '/'; }} className="gap-2">
              <Home className="w-4 h-4" /> Home
            </Button>
          </div>
        </div>
      </div>
    );
  }
}

export default RouteErrorBoundary;

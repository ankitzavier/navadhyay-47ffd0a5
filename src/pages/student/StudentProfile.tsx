import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LogOut, User } from 'lucide-react';
import StudentBottomNav from '@/components/StudentBottomNav';

const StudentProfile = () => {
  const { profile, user, signOut } = useAuth();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-8">
        <h1 className="text-xl font-bold text-foreground mb-6">Profile</h1>

        <Card className="border-0 shadow-md">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4 mb-6">
              {profile?.avatar_url ? (
                <img src={profile.avatar_url} alt="" className="w-16 h-16 rounded-full" />
              ) : (
                <div className="w-16 h-16 rounded-full bg-accent/10 flex items-center justify-center">
                  <User className="w-7 h-7 text-accent" />
                </div>
              )}
              <div>
                <h2 className="text-lg font-semibold text-foreground">
                  {profile?.display_name || 'Student'}
                </h2>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground">Account Type</p>
                <p className="font-medium text-foreground">Student</p>
              </div>
              <div className="p-4 rounded-xl bg-muted/50">
                <p className="text-xs text-muted-foreground">Member Since</p>
                <p className="font-medium text-foreground">
                  {user?.created_at ? new Date(user.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '-'}
                </p>
              </div>
            </div>

            <Button
              variant="destructive"
              className="w-full mt-6"
              onClick={signOut}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </CardContent>
        </Card>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default StudentProfile;

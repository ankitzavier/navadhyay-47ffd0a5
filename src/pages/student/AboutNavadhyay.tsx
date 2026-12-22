import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, BookOpen, Users, MapPin, Coins, Heart, HelpCircle, ChevronRight, Shield } from 'lucide-react';
import { useNavigate, Link } from '@/lib/router-compat';
import StudentBottomNav from '@/components/StudentBottomNav';
import { motion } from 'framer-motion';

const AboutNavadhyay = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="px-4 pt-6 max-w-lg mx-auto">
        <div className="flex items-center gap-3 mb-6">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}><ArrowLeft className="w-5 h-5" /></Button>
          <h1 className="text-xl font-bold text-foreground">About Navadhyay</h1>
        </div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="border-0 shadow-md mb-6">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center mx-auto mb-4 shadow-lg">
                <BookOpen className="w-8 h-8 text-primary-foreground" />
              </div>
              <h2 className="text-xl font-bold text-foreground mb-2">Navadhyay</h2>
              <p className="text-sm text-muted-foreground">Your campus life, simplified</p>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="border-0 shadow-xs mb-4">
            <CardContent className="p-5">
              <p className="text-sm text-foreground leading-relaxed">
                Navadhyay is built for students, by students. We believe every student deserves easy access to study spaces, affordable accommodation, quality notes, and earning opportunities — all in one place.
              </p>
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                Our mission is to connect students with their local ecosystem — libraries, hostels, PGs, coaching centers, and fellow students — making campus life simpler and more productive.
              </p>
            </CardContent>
          </Card>
        </motion.div>

        <div className="space-y-3">
          {[
            { icon: MapPin, color: 'text-accent', title: 'Discover Locally', desc: 'Find libraries, hostels, PGs & coaching centers near you' },
            { icon: Users, color: 'text-blue-600', title: 'Student Community', desc: 'Connect with peers, share notes, find study partners' },
            { icon: Coins, color: 'text-green-600', title: 'Earn & Save', desc: 'Discover earning apps, sell notes, offer tuition services' },
            { icon: Heart, color: 'text-pink-600', title: 'Built with Love', desc: 'Made in India 🇮🇳 for students across the country' },
          ].map((item, i) => (
            <motion.div key={item.title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
              <Card className="border-0 shadow-xs">
                <CardContent className="p-4 flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center shrink-0">
                    <item.icon className={`w-5 h-5 ${item.color}`} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-foreground">{item.title}</p>
                    <p className="text-xs text-muted-foreground">{item.desc}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Quick links */}
        <div className="space-y-2 mt-6">
          <Link to="/student/faq">
            <Card className="border-0 shadow-xs hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center"><HelpCircle className="w-5 h-5 text-accent" /></div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">FAQ</p>
                  <p className="text-xs text-muted-foreground">Common questions answered</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
          <Link to="/student/privacy">
            <Card className="border-0 shadow-xs hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center"><Shield className="w-5 h-5 text-purple-600" /></div>
                <div className="flex-1">
                  <p className="text-sm font-semibold text-foreground">Privacy & Terms</p>
                  <p className="text-xs text-muted-foreground">How we protect your data</p>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </CardContent>
            </Card>
          </Link>
        </div>

        <p className="text-xs text-muted-foreground text-center mt-6">Version 1.0 • Made with ❤️ in India</p>
      </div>
      <StudentBottomNav />
    </div>
  );
};

export default AboutNavadhyay;

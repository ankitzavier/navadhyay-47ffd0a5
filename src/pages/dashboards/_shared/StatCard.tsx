import { Card, CardContent } from '@/components/ui/card';
import { motion } from 'framer-motion';
import { ComponentType, ReactNode } from 'react';

interface Props {
  vector: ComponentType<{ size?: number; className?: string }>;
  value: ReactNode;
  label: string;
  tint?: string; // tailwind text-* class for color, plus bg-* /10
  delay?: number;
}

const StatCard = ({ vector: Vec, value, label, tint = 'text-accent bg-accent/10', delay = 0 }: Props) => (
  <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4 md:p-5">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-3 ${tint}`}>
          <Vec size={26} />
        </div>
        <p className="text-2xl md:text-3xl font-bold text-foreground leading-tight">{value}</p>
        <p className="text-xs text-muted-foreground mt-1">{label}</p>
      </CardContent>
    </Card>
  </motion.div>
);

export default StatCard;

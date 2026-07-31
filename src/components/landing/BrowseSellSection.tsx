import { motion } from 'framer-motion';
import { ArrowRight, ShoppingBag, Tag } from 'lucide-react';
import referAsset from '@/assets/refer-friends.png.asset.json';

type Props = { onBrowse: () => void; onSell: () => void };

const BrowseSellSection = ({ onBrowse, onSell }: Props) => (
  <section id="browse-sell" className="px-6 md:px-10 py-14">
    <div className="max-w-[1400px] mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
        className="relative overflow-hidden rounded-3xl border border-border bg-card shadow-luxe"
      >
        {/* soft illustration background */}
        <img
          src={referAsset.url}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="pointer-events-none absolute right-0 bottom-0 h-[85%] w-auto object-contain opacity-15 sm:opacity-25"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-card via-card/90 to-card/40" />

        <div className="relative p-6 sm:p-10 max-w-2xl">
          <div className="text-[10px] uppercase tracking-[0.3em] text-accent">Marketplace</div>
          <h2 className="font-display mt-3 text-3xl sm:text-4xl leading-tight">
            Browse karo, Sell karo
          </h2>
          <p className="mt-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
            Purani books, notes, cycle, furniture — sab kuch apne pincode ke students ke saath.
            Kharido sasta, becho aasaan.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-3">
            <button
              onClick={onBrowse}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full bg-gradient-indigo text-accent-foreground font-semibold text-sm shadow-soft hover:opacity-90 transition-opacity"
            >
              <ShoppingBag className="w-4 h-4" /> Browse Marketplace
            </button>
            <button
              onClick={onSell}
              className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-full border border-border bg-background font-semibold text-sm hover:border-foreground/40 transition-colors"
            >
              <Tag className="w-4 h-4" /> Sell / List karo <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  </section>
);

export default BrowseSellSection;

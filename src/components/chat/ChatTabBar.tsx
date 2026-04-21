import { LucideIcon } from 'lucide-react';

export interface ChatTab<T extends string = string> {
  key: T;
  icon: LucideIcon;
  label: string;
  badge?: number;
}

interface ChatTabBarProps<T extends string = string> {
  tabs: ChatTab<T>[];
  active: T;
  onChange: (key: T) => void;
}

/**
 * Shared 4-tab strip used by both StudentChatHub and AdminChat
 * so student & admin chat experiences stay in lock-step.
 */
const ChatTabBar = <T extends string>({ tabs, active, onChange }: ChatTabBarProps<T>) => {
  return (
    <div className="sticky top-[57px] z-20 bg-background border-b border-border">
      <div className="flex max-w-2xl mx-auto">
        {tabs.map(({ key, icon: Icon, label, badge }) => (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`relative flex-1 flex items-center justify-center gap-1.5 py-3 text-xs font-medium transition-all border-b-2 ${
              active === key
                ? 'border-accent text-accent'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon className="w-4 h-4" />
            {label}
            {badge && badge > 0 ? (
              <span className="ml-1 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold">
                {badge > 99 ? '99+' : badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  );
};

export default ChatTabBar;

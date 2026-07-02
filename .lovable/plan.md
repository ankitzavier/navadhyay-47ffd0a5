# Navadhyay — Minimal Redesign Plan (Soft Navy)

You picked **whole-app minimal redesign** with the **Soft Navy** direction. That's a big surface — I'll ship it in focused phases so nothing regresses. Each phase is one turn, and you approve before I move on.

## Design language (locked across all phases)

- **Palette**: White `#FFFFFF` surface · Navy ink `#0A0A1A` text · Hairline border `#E4E4F0` · Indigo accent `#4F46E5` · Muted `#6B7280`
- **Radius**: `rounded-2xl` cards, `rounded-xl` inputs, `rounded-full` pills
- **Depth**: 1px hairline border + `shadow-sm` only (no heavy shadows, no gradients on cards)
- **Type**: Existing brand fonts kept. Headings tightened (`tracking-tight`, `font-semibold`), body `text-[15px] leading-relaxed`
- **Motion**: Kept minimal — 150ms ease-out, no bouncy springs on chrome
- **Rule**: no gradient card backgrounds, no glassmorphism on content cards, no purple. Indigo used only as accent (buttons, active state, focus rings)

I'll update **`src/index.css` tokens** so every component using semantic tokens (`bg-card`, `border-border`, `text-foreground`, `bg-primary`) inherits the new look automatically — no per-component rewrite where tokens are already used.

## Phase 1 — Notes card + tokens (this turn)

1. Rewrite Notes editor block as a **clean bordered card**:
   - Single white card, hairline border, `rounded-2xl`, `shadow-sm`
   - Title input (large, borderless, placeholder "Untitled note")
   - Body textarea (borderless, auto-grow, monospace-friendly line-height)
   - **Dedicated upload strip** below body: three flat pill buttons (📷 Image · 📎 File · 🔗 Link) + attachment thumbnails row underneath
   - Footer row: priority chip · tag chip · Save button (indigo)
   - Fully responsive: full-width on mobile, `max-w-2xl` centered on desktop, 16px padding mobile / 24px desktop
2. Notes **list cards** simplified: white, hairline border, no gradient, small colored dot for priority
3. Filter chips + search: flat, hairline, indigo when active
4. Stats strip: kept but flattened (no gradient background, hairline border)
5. Update `src/index.css` semantic tokens to Soft Navy so the ripple starts across the app

## Phase 2 — Global chrome (next turn)

Bottom nav, headers, bells, FABs → hairline + flat. Remove ambient gradients from page backgrounds. Landing hero simplified.

## Phase 3 — Student home & discovery

StudentHome sections (Browse, Libraries, Streak, Study, Earning) reflattened. Explore cards + Marketplace cards → same bordered-card system.

## Phase 4 — Admin / Master Admin

Dashboards, Master Admin tabs, moderation cards → same system. Sidebar cleanup.

## Phase 5 — Auth, onboarding, misc pages

Login, RoleSelection, Onboarding, Settings, More.

## What I will NOT touch

- Any business logic, DB, RLS, functions, backend
- Feature behavior (attendance, timer math, chat, payments)
- Brand colors and fonts you already approved for print
- Files marked auto-gen

## Kickoff

Starting Phase 1 immediately after you approve. If you want a different order (e.g. start with Student Home instead of Notes), tell me before approval.
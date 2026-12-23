# components/ui

## Overview

The shadcn/ui parts the screens use (design: Simpler screens, UX13), copied into the repository
and styled by `src/ui/theme.css`. Two folders up, `src/lib/utils.ts` holds `cn(...classes)`, which
joins class names and lets a later Tailwind class win.

## Interface

- `alert.tsx`: `Alert`, `AlertTitle`, `AlertDescription`.
- `badge.tsx`: `Badge`, `badgeVariants`.
- `button.tsx`: `Button`, `buttonVariants`.
- `card.tsx`: `Card` and its header, title, description, action, content and footer.
- `slider.tsx`: `Slider` (Radix).
- `tabs.tsx`: `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent` (Radix).

## Invariants

- No plan data and no store: these take props only.

## Side Effects

- None.

## Verification

- Run: `npm run typecheck && npm run lint && npm test`

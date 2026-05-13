# Design Brief

## Direction

CreditShop — Premium fintech e-commerce platform for credit profile management with refined trust and efficiency.

## Tone

Refined, trustworthy, modern fintech aesthetic inspired by Stripe and Linear — deep teal primary with clean surfaces, spacious layout, minimal ornamentation, and deliberate information hierarchy.

## Differentiation

Deep teal/cyan primary color reinforces financial trust and tech credibility; generously spaced card grid with single-font typography hierarchy (GeneralSans display + DM Sans body) creates premium SaaS clarity.

## Color Palette

| Token      | OKLCH           | Role                              |
|------------|-----------------|-----------------------------------|
| background | 0.98 0.003 260  | Page background (light mode)      |
| foreground | 0.15 0.01 260   | Body text (light mode)            |
| card       | 1.0 0.0 0       | Card surfaces (white)             |
| primary    | 0.48 0.18 190   | Teal CTA, active states, headers  |
| secondary  | 0.93 0.015 260  | Section dividers, subtle accents  |
| muted      | 0.93 0.015 260  | Disabled text, secondary labels   |
| accent     | 0.48 0.18 190   | Sparingly for highlights          |
| destructive| 0.55 0.22 25    | Error states, delete actions      |
| border     | 0.88 0.01 260   | 1px dividers, subtle lines        |

## Typography

- Display: GeneralSans — hero headlines, section titles, navigation
- Body: DM Sans — body text, labels, descriptions
- Mono: GeistMono — amounts, codes, technical fields
- Scale: h1 (3xl font-display), h2 (2xl font-display), h3 (lg font-body font-semibold), body (base font-body), caption (sm font-body text-muted-foreground)

## Elevation & Depth

Minimal shadow hierarchy: cards use `shadow-xs` (1px shadow) for subtle lift; interactive elements elevate on hover with `shadow-md`. Dark mode maintains same shadow approach but with darker background reference.

## Structural Zones

| Zone    | Background       | Border          | Notes                           |
|---------|------------------|-----------------|---------------------------------|
| Header  | bg-card border-b | border-border   | White card with subtle line     |
| Hero    | bg-background    | —               | Spacious section with padding   |
| Content | bg-card          | border-border   | Card grid, alternating sections |
| Sidebar | bg-secondary/20  | border-border   | Muted background for secondary  |
| Footer  | bg-muted/10      | border-t        | Lightest background with top line |

## Spacing & Rhythm

Section gaps 3rem–4rem; card padding 1.5rem; content grid gap 1rem; micro-spacing uses Tailwind's 4px base (gap-2=0.5rem, gap-4=1rem).

## Component Patterns

- Buttons: rounded-md (6px), bg-primary text-primary-foreground, hover:shadow-md; secondary buttons use bg-secondary text-secondary-foreground
- Cards: rounded-lg (10px), bg-card border border-border, shadow-xs
- Badges: rounded-full, bg-primary/10 text-primary, text-xs font-mono
- Inputs: rounded-md, bg-input border-input, focus:ring focus:ring-ring

## Motion

- Entrance: Fade + slide-up 300ms cubic-bezier(0.4, 0, 0.2, 1) for cards on page load
- Hover: Button background + shadow 150ms ease-out; text elements use subtle color shift 200ms
- Decorative: None; motion serves function only (feedback, state change)

## Constraints

- No gradients on large surfaces; solid colors only
- No rounded-full except badges and avatars
- Teal accent used only for primary actions, focus states, active navigation
- All text meets AA+ contrast in light and dark modes
- Maximum section width 1200px (container-lg)

## Signature Detail

Deep teal primary paired with generous whitespace and refined typography creates a premium fintech presence — every surface intentionally chosen rather than defaulted.

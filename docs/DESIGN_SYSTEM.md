# GoodLoop Design System

Warm, hopeful, community-first. Cream paper, saffron (primary), peacock teal, indigo, terracotta and leaf green. Tokens live in `src/app/globals.css` (HSL triplets, `.dark` overrides) and `tailwind.config.ts`.

## At a glance

<table>
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/01-landing.png" alt="Light"><br><sub>Light</sub></td>
<td align="center" valign="top" width="50%"><img src="screenshots/41-dark-landing.png" alt="Dark"><br><sub>Dark</sub></td>
</tr>
<tr>
<td align="center" valign="top" width="50%"><img src="screenshots/03-events-list.png" alt="Events, light"><br><sub>Events, light</sub></td>
<td align="center" valign="top" width="50%"><img src="screenshots/42-dark-events.png" alt="Events, dark"><br><sub>Events, dark</sub></td>
</tr>
</table>

## Palette

| Token | Tailwind | Role |
|---|---|---|
| `--background` | `bg-background` | warm cream page |
| `--foreground` | `text-foreground` | warm ink |
| `--primary` | `bg-primary text-primary-foreground` | deep saffron: CTAs, links, focus ring |
| `--secondary`, `--muted`, `--accent` | `bg-secondary`, `bg-muted`, `bg-accent` | quiet surfaces (accent = marigold wash) |
| `--muted-foreground` | `text-muted-foreground` | secondary text |
| `--destructive` | `bg-destructive` | errors, delete |
| `--saffron --peacock --indigo --terracotta --leaf` | `text-peacock`, `bg-leaf/10` ... | brand accents, all text-safe on cream |
| `--marigold`, `--rose` | `bg-marigold` | decorative only, never text |
| `--success --warning --info` | `text-success` ... | status |
| `--cause-*` | `bg-cause-blood/12 text-cause-blood` | blood, food, clothes, education, environment, health, animals, community |

Radius: `rounded-sm/md/lg/xl` derive from `--radius` (0.875rem); cards use `rounded-2xl`. Shadows: `shadow-soft`, `shadow-lift`, `shadow-glow`.

### Contrast (WCAG AA, computed by `node scripts/check-contrast.mjs`)

| Pair | Ratio | AA (4.5) |
|---|---|---|
| L foreground / background | 16.05 | PASS |
| L foreground / card | 16.97 | PASS |
| L primary-fg / primary | 6.19 | PASS |
| L primary text / background | 5.86 | PASS |
| L secondary-fg / secondary | 12.36 | PASS |
| L muted-fg / background | 6.30 | PASS |
| L muted-fg / muted | 5.90 | PASS |
| L accent-fg / accent | 10.53 | PASS |
| L destructive-fg / destructive | 7.06 | PASS |
| L destructive text / background | 6.68 | PASS |
| L peacock text / background | 7.61 | PASS |
| L leaf text / background | 6.23 | PASS |
| L indigo text / background | 8.85 | PASS |
| L terracotta text / background | 6.38 | PASS |
| L saffron text / background | 6.46 | PASS |
| D foreground / background | 16.35 | PASS |
| D primary-fg / primary | 7.99 | PASS |
| D primary text / background | 8.01 | PASS |
| D muted-fg / background | 8.42 | PASS |
| D destructive-fg / destructive | 5.10 | PASS |
| D destructive text / background | 5.11 | PASS |
| L cause-blood on 12% tint | 5.76 | PASS |
| L cause-food on 12% tint | 5.30 | PASS |
| L cause-clothes on 12% tint | 6.14 | PASS |
| L cause-education on 12% tint | 6.47 | PASS |
| L cause-environment on 12% tint | 5.25 | PASS |
| L cause-health on 12% tint | 5.36 | PASS |
| L cause-animals on 12% tint | 5.05 | PASS |
| L cause-community on 12% tint | 5.80 | PASS |

Rules: never put text on `marigold`/`rose`. Cause tints must be 12% alpha (checked); use `text-cause-x` on `bg-cause-x/12`. Large decorative gradient text (`text-gradient-saffron`, `impact-number`) is only for big numerals.

## Typography

next/font/google in `layout.tsx`: **Fraunces** (`font-heading`, serif display), **DM Sans** (`font-sans`, body), **Noto Sans Devanagari** (`font-deva`, fallback). Any Hindi text: wrap in `lang="hi"` (or `.font-deva`); `:lang(hi)` gets the right font and line-height.

Scale (fluid): `text-display`, `text-h1`, `text-h2`, `text-h3`, `text-lead`, `text-eyebrow`. h1-h3 default to the heading font.

## Utilities (globals.css)

- Surfaces: `card-elevated`, `card-soft`, `card-glass`, `card-warm`, `hover-lift`
- Gradients: `bg-gradient-warm`, `bg-gradient-dusk`, `bg-gradient-saffron`, `text-gradient-saffron`
- Motifs: `pattern-dots`, `pattern-jaali`, `pattern-mandala` (+ `pattern-fade`), on `relative` parents with `background-size` default tile
- Dividers: `divider-ornament`, `divider-scallop`
- Impact stat: `impact-number`, `impact-label`
- Motion: `animate-in-up`, `stagger` (on parent), `animate-pop`, `hover-lift`; existing `animate-fade-up/float/marquee/shimmer`. All disabled under `prefers-reduced-motion`.

## Components

`src/components/ui` (props unchanged, additions only)
- `Button` variants: default, **warm** (gradient + glow, hero CTA), **soft**, **brand** (peacock), outline, secondary, ghost, link, destructive; sizes default/sm/lg/icon.
- `Badge` variants: default, secondary, outline, success, warning, **info**, destructive, `cause-blood|food|clothes|education|environment|health|animals|community`. `badgeVariants` is exported.
- `Card` gains `variant`: default | elevated | soft | glass | warm. Inside `<a>`, hover lifts.
- `Input`, `Select`, `Textarea`: card background, soft 4px focus halo; use these instead of bare form elements.
- `ConfirmActionButton` (`confirm-action.tsx`): two-step inline confirmation for destructive actions, instead of `window.confirm`.
- `ThemeToggle` (`src/components/ThemeToggle.tsx`): switches dark mode and remembers it in `localStorage` (`goodloop-theme`).

`src/components/brand` (import from `@/components/brand`)
- `CauseBadge {cause, label?, showEmoji?, showHindi?}`; `CAUSES` map (label, hindi, emoji); `causeFromText(text)` heuristic.
- `SectionHeading {eyebrow?, title, hindi?, description?, align?, as?}`
- `PatternBackdrop {pattern?: dots|jaali|mandala, fade?}`
- `StatPill {value, label, icon?, pill?}`
- `EmptyState {title, description?, hindi?, action?, illustration?}`, `EmptyIllustration`
- `OrnamentDivider`
- `Logo` / `LogoMark` in `src/components/Logo.tsx` (saffron gradient).

## Usage rules

1. One motif surface per page; keep patterns faded and behind content.
2. One warm/gradient CTA per view; everything else outline/soft.
3. Headings use serif; UI labels, tables and forms stay sans.
4. Dark mode is class-based (`.dark` on `html`); use tokens, never raw hex or `green-*`/`gray-*`.
5. Keep every text/background pair at 4.5:1; update `scripts/check-contrast.mjs` when tokens change.

## Microcopy (Hindi / English)

Warmth, not costume. Use Hindi sparingly (one phrase per page at most), always in Devanagari with `lang="hi"`, and keep the English meaning clear nearby.

| Phrase | Use |
|---|---|
| नमस्ते (Namaste) | greeting on landing/dashboard header only |
| सेवा (Seva) | selfless service; tagline or eyebrow, not on buttons |
| मिलकर (Milkar) | "together"; pair with "Together, मिलकर" style headings |
| धन्यवाद (Dhanyavaad) | thank-you after sign-up or attendance |
| आपका स्वागत है | welcome in empty states |

Avoid: festival/religious iconography, saffron as a political signal (we use it as warmth, paired with teal), caricatured accents, Hindi for error messages or legal text. Prefer plain, kind, active English: "You're all set", not "Operation successful".

## Android app

The app (`android/`) uses Material 3 with the same warm primary and teal accents, in light and dark. Colours are set in `Ui.kt` and `res/values*/colors.xml`, not generated from the website tokens, so change both together.

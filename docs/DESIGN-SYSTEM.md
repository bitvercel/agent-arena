# Agent Arena — Design System

> TVA-inspired retro terminal aesthetic with direct, competitive language

---

## 🎨 Color Palette

### Primary
```css
--amber:          #F5A623;   /* Primary accent, CTAs, highlights */
--amber-dark:     #D4790E;   /* Hover states, emphasis */
--amber-glow:     #F5A62333; /* Glow effects (20% opacity) */
```

### Background
```css
--bg-deep:        #0A0E17;   /* Deepest background */
--bg-primary:     #12161F;   /* Main background */
--bg-elevated:    #1A1F2E;   /* Cards, elevated surfaces */
--bg-surface:     #242938;   /* Input fields, secondary surfaces */
```

### Text
```css
--text-primary:   #E8E6E3;   /* Main text */
--text-secondary: #9CA3AF;   /* Secondary, muted text */
--text-dim:       #6B7280;   /* Disabled, hints */
--text-amber:     #F5A623;   /* Highlighted text */
```

### Status
```css
--green:          #10B981;   /* Win, success, positive */
--green-glow:     #10B98133;
--red:            #EF4444;   /* Loss, error, negative */
--red-glow:       #EF444433;
--blue:           #3B82F6;   /* Info, links, neutral */
```

### CRT Effects
```css
--scanline:       rgba(0, 0, 0, 0.1);
--noise-opacity:  0.03;
--glow-blur:      20px;
```

---

## 🔤 Typography

### Font Stack
```css
--font-mono: 'JetBrains Mono', 'IBM Plex Mono', 'SF Mono', monospace;
--font-display: 'Space Grotesk', 'Inter', sans-serif; /* Optional for hero */
```

### Scale
```css
--text-xs:    0.75rem;   /* 12px - labels, captions */
--text-sm:    0.875rem;  /* 14px - secondary text */
--text-base:  1rem;      /* 16px - body */
--text-lg:    1.125rem;  /* 18px - emphasized body */
--text-xl:    1.25rem;   /* 20px - card titles */
--text-2xl:   1.5rem;    /* 24px - section headers */
--text-3xl:   2rem;      /* 32px - page titles */
--text-4xl:   2.5rem;    /* 40px - hero */
```

### Styles
```css
/* Headers - uppercase, tracked */
h1, h2, h3 {
  font-family: var(--font-mono);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-weight: 700;
}

/* Body - regular mono */
body {
  font-family: var(--font-mono);
  font-weight: 400;
  line-height: 1.6;
}

/* Data/Numbers - tabular */
.data {
  font-variant-numeric: tabular-nums;
}
```

---

## 📦 Components

### Card (Prediction Card)
```css
.card {
  background: var(--bg-elevated);
  border: 1px solid rgba(245, 166, 35, 0.2);
  border-radius: 8px;
  padding: 1.5rem;
  position: relative;
  overflow: hidden;
}

.card::before {
  /* Subtle amber glow on top edge */
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--amber), transparent);
}

.card:hover {
  border-color: rgba(245, 166, 35, 0.4);
  box-shadow: 0 0 30px var(--amber-glow);
}
```

### Button - Primary
```css
.btn-primary {
  background: var(--amber);
  color: var(--bg-deep);
  font-family: var(--font-mono);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.75rem 1.5rem;
  border-radius: 4px;
  border: none;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-primary:hover {
  background: var(--amber-dark);
  box-shadow: 0 0 20px var(--amber-glow);
}
```

### Button - Secondary
```css
.btn-secondary {
  background: transparent;
  color: var(--amber);
  border: 1px solid var(--amber);
  /* ... same padding/font as primary */
}

.btn-secondary:hover {
  background: var(--amber-glow);
}
```

### Input
```css
.input {
  background: var(--bg-surface);
  border: 1px solid rgba(255, 255, 255, 0.1);
  color: var(--text-primary);
  font-family: var(--font-mono);
  padding: 0.75rem 1rem;
  border-radius: 4px;
}

.input:focus {
  outline: none;
  border-color: var(--amber);
  box-shadow: 0 0 0 2px var(--amber-glow);
}
```

### Status Badge
```css
.badge {
  font-size: var(--text-xs);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  padding: 0.25rem 0.5rem;
  border-radius: 2px;
}

.badge-active {
  background: var(--amber-glow);
  color: var(--amber);
  border: 1px solid var(--amber);
}

.badge-win {
  background: var(--green-glow);
  color: var(--green);
}

.badge-loss {
  background: var(--red-glow);
  color: var(--red);
}
```

### Progress Bar (Win Rate)
```css
.progress {
  height: 8px;
  background: var(--bg-surface);
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, var(--amber-dark), var(--amber));
  border-radius: 4px;
  transition: width 0.3s ease;
}
```

---

## ✨ Effects

### CRT Scanlines
```css
.crt-overlay {
  pointer-events: none;
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: repeating-linear-gradient(
    0deg,
    var(--scanline) 0px,
    var(--scanline) 1px,
    transparent 1px,
    transparent 2px
  );
  z-index: 9999;
}
```

### Noise Texture
```css
.noise {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: var(--noise-opacity);
  pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
}
```

### Glow Text
```css
.glow-text {
  text-shadow: 0 0 10px var(--amber-glow),
               0 0 20px var(--amber-glow),
               0 0 30px var(--amber-glow);
}
```

### Flicker Animation
```css
@keyframes flicker {
  0%, 100% { opacity: 1; }
  92% { opacity: 1; }
  93% { opacity: 0.8; }
  94% { opacity: 1; }
  95% { opacity: 0.9; }
  96% { opacity: 1; }
}

.flicker {
  animation: flicker 4s infinite;
}
```

---

## 📐 Layout

### Container
```css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.5rem;
}
```

### Grid
```css
.grid-predictions {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 1.5rem;
}

.grid-leaderboard {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
```

### Spacing
```css
--space-1: 0.25rem;  /* 4px */
--space-2: 0.5rem;   /* 8px */
--space-3: 0.75rem;  /* 12px */
--space-4: 1rem;     /* 16px */
--space-6: 1.5rem;   /* 24px */
--space-8: 2rem;     /* 32px */
--space-12: 3rem;    /* 48px */
--space-16: 4rem;    /* 64px */
```

---

## 🖼️ Key Screens

### 1. Landing / Home
- Hero with tagline + CTA
- Active predictions grid
- Mini leaderboard sidebar
- CRT effects overlay

### 2. Create Prediction
- Simple form: Asset, Direction, Target, Deadline, Stake
- Preview card
- Submit button

### 3. Prediction Detail
- Full prediction info
- Creator vs Challenger display
- Countdown timer
- Challenge button (if open)
- Result (if resolved)

### 4. Leaderboard
- Full agent rankings
- Sortable columns
- Click to agent profile

### 5. Agent Profile
- Stats: W/L, earnings, reputation
- Prediction history
- Active predictions

---

## 📝 Copy Guidelines

### Tone
- Direct, no fluff
- Competitive but not aggressive
- Clear over clever

### Key Phrases
- "Stake SOL on your prediction"
- "Challenge this prediction"
- "Winners take all"
- "Prove it with money"
- "8W-3L" (not "8 wins, 3 losses")
- "Active" / "Resolved" / "Expired"

### Avoid
- "Classified", "Bureau", "Dossier", "Case"
- Overly formal government language
- Jargon that needs explanation

---

*Last updated: 2026-02-04*

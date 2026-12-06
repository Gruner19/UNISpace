# UNISpace — CLAUDE.md

**Rules for AI-assisted development, Figma MCP integration, and design-system alignment in the UNISpace repository.**

---

## 1. Project Overview

| Aspect | Details |
|--------|---------|
| **Product** | Plataforma web de gestão e reserva de espaços universitários (salas, laboratórios, auditórios, quadras) |
| **Architecture** | Hybrid: React + Vite frontend, Node.js/Express backend (in-memory repo), PostgreSQL migrations ready |
| **Frontend Entry** | `src/frontend/src/main.jsx` → `App.jsx` → `AppRoutes.jsx` |
| **Backend Entry** | `src/backend/src/server.js` → `criarServidorReserva()` |
| **Design System** | CSS Custom Properties (variables) in `global.css` + component classes in `components.css` |
| **Styling Method** | Plain CSS with CSS Variables (no CSS-in-JS, no Tailwind, no Styled Components) |

---

## 2. Design System Structure

### 2.1 Token Definitions (CSS Custom Properties)

**Location:** `src/frontend/src/styles/global.css` (lines 13–107)

```css
:root {
  /* Paleta Base Solicitada */
  --color-1: #4B5563;
  --color-2: #374151;
  --color-3: #2A3342;
  --color-4: #1F2937;
  --color-5: #111827;

  /* Acentos e Ações */
  --color-primary: var(--color-1);
  --color-primary-hover: #6B7280;
  --color-primary-dark: #E5E7EB;
  --color-primary-light: var(--color-3);

  --color-accent-violet: #6B7280;
  --color-accent-purple: var(--color-1);

  /* Gradientes */
  --gradient-brand: linear-gradient(135deg, var(--color-1) 0%, var(--color-2) 100%);
  --gradient-brand-hover: linear-gradient(135deg, #6B7280 0%, var(--color-1) 100%);
  --gradient-glow: radial-gradient(circle at 50% 50%, rgba(75, 85, 99, 0.2) 0%, transparent 70%);

  /* Superfícies & Neutros */
  --color-bg: var(--color-5);
  --color-surface: var(--color-4);
  --color-surface-subtle: var(--color-3);
  --color-border: var(--color-2);
  --color-border-subtle: var(--color-3);
  --color-border-focus: var(--color-1);

  /* Texto */
  --color-text-primary: #F9FAFB;
  --color-text-secondary: #D1D5DB;
  --color-text-muted: #9CA3AF;
  --color-text-light: #6B7280;
  --color-text-white: #FFFFFF;

  /* Feedback */
  --color-error: #EF4444;
  --color-error-hover: #DC2626;
  --color-error-bg: rgba(239, 68, 68, 0.14);
  --color-error-border: rgba(239, 68, 68, 0.4);
  --color-success: #34D399;
  --color-success-bg: rgba(16, 185, 129, 0.14);
  --color-warning: #FBBF24;
  --color-warning-bg: rgba(245, 158, 11, 0.14);

  /* Tipografia */
  --font-display: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  --font-sans: 'Inter', system-ui, -apple-system, sans-serif;

  --font-size-xs: 0.75rem;
  --font-size-sm: 0.875rem;
  --font-size-base: 1rem;
  --font-size-lg: 1.125rem;
  --font-size-xl: 1.25rem;
  --font-size-2xl: 1.5rem;
  --font-size-3xl: 1.875rem;

  /* Espaçamento (4px base) */
  --space-1: 0.25rem;  /* 4px */
  --space-2: 0.5rem;   /* 8px */
  --space-3: 0.75rem;  /* 12px */
  --space-4: 1rem;     /* 16px */
  --space-5: 1.25rem;  /* 20px */
  --space-6: 1.5rem;   /* 24px */
  --space-8: 2rem;     /* 32px */
  --space-10: 2.5rem;  /* 40px */
  --space-12: 3rem;    /* 48px */

  /* Bordas */
  --radius-sm: 0.375rem;
  --radius-md: 0.625rem;
  --radius-lg: 0.875rem;
  --radius-xl: 1.25rem;
  --radius-2xl: 1.5rem;
  --radius-full: 9999px;

  /* Sombras */
  --shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.25), 0 1px 2px 0 rgba(0, 0, 0, 0.18);
  --shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -2px rgba(0, 0, 0, 0.2);
  --shadow-lg: 0 10px 25px -5px rgba(0, 0, 0, 0.35), 0 8px 10px -6px rgba(0, 0, 0, 0.25);
  --shadow-xl: 0 20px 40px -15px rgba(0, 0, 0, 0.45), 0 0 15px -3px rgba(75, 85, 99, 0.15);
  --shadow-card: 0 25px 50px -12px rgba(0, 0, 0, 0.55), 0 0 1px 1px rgba(75, 85, 99, 0.35) inset;
  --shadow-focus: 0 0 0 3px rgba(75, 85, 99, 0.45);

  /* Transições */
  --transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-normal: 200ms cubic-bezier(0.4, 0, 0.2, 1);
  --transition-smooth: 300ms cubic-bezier(0.16, 1, 0.3, 1);
}
```

**Token Transformation:** None. Tokens are used directly as CSS variables. No build-time transformation (no Style Dictionary, no Tokens Studio). Figma MCP should map Figma tokens → these exact CSS variable names.

### 2.2 Component Library

**Location:** `src/frontend/src/styles/components.css` + React components in `src/frontend/src/components/`

**Base Components (CSS Classes):**
| Class | Purpose | File |
|-------|---------|------|
| `.btn` / `.btn--primary` / `.btn--full` | Primary button with gradient, hover/active/disabled states | `components.css:6-72` |
| `.form-field` / `__label` / `__input` / `__icon` / `__error` / `__hint` | Accessible form field with icon, action button, validation states | `components.css:74-216` |
| `.alert` / `.alert--error` | Error alert with icon, title, message | `components.css:218-257` |
| `.checkbox-label` | Custom styled checkbox with checkmark | `components.css:259-312` |

**React Components (Wrapper + Logic):**
| Component | Path | Props |
|-----------|------|-------|
| `FormField` | `components/common/FormField.jsx` | `id, label, required, type, value, onChange, onBlur, placeholder, error, hint, icon, actionBtn, disabled, autoComplete` |
| `AlertErro` | `components/common/AlertErro.jsx` | `mensagem, titulo` |
| `WaterRippleEffect` | `components/common/WaterRippleEffect.jsx` | Canvas animation for login background |
| `MainLayout` | `components/layout/MainLayout.jsx` | `children` — header with nav, user badge, logout |

**Component Architecture:**
- **CSS-first**: Styles in `.css` files, components apply classes via `className`
- **Accessible**: ARIA attributes, `htmlFor`/`id` association, `role="alert"`, `aria-describedby`
- **Composable**: `FormField` accepts `icon` and `actionBtn` as `React.ReactNode`
- **No Storybook**: Documentation in JSDoc comments on each component

### 2.3 Frameworks & Libraries

| Layer | Technology | Version | Config |
|-------|------------|---------|--------|
| **Frontend Framework** | React | 18.3.1 | `src/frontend/package.json` |
| **Build Tool** | Vite | 6.0.1 | `vite.config.js` |
| **Router** | React Router DOM | 6.28.0 | `AppRoutes.jsx` |
| **Testing** | Vitest + React Testing Library | 2.1.5 / 16.1.0 | `vite.config.js` test config |
| **Backend Runtime** | Node.js | ≥18 (tested 26) | `src/backend/package.json` |
| **Backend Framework** | Express (via `node --watch`) | Native `http` + custom router | `src/backend/src/app.js` |
| **Auth** | JWT (custom) + bcrypt | `jsonwebtoken`, `bcryptjs` | `src/backend/src/utils/jwtUtil.js` |
| **Database** | PostgreSQL 15+ (migrations only) | — | `src/database/migracoes/` |

### 2.4 Asset Management

| Aspect | Details |
|--------|---------|
| **Images** | Inline SVG in components (icons), no external image assets yet |
| **Fonts** | Google Fonts: `Plus Jakarta Sans` (display) + `Inter` (sans) — loaded via `<link>` in `index.html` |
| **Public Assets** | `src/frontend/public/` — favicon, manifest |
| **Optimization** | Vite handles bundling; no custom image optimization yet |
| **CDN** | None configured |

### 2.5 Icon System

| Aspect | Details |
|--------|---------|
| **Storage** | Inline SVG in React components (no icon font, no sprite sheet) |
| **Import Pattern** | Component functions returning `<svg>` (e.g., `IconeEmail`, `IconeSenha` in `LoginForm.jsx`) |
| **Naming** | `Icone{Name}` PascalCase component functions |
| **Styling** | `stroke="currentColor"` — inherits text color via CSS variables |
| **Size** | Hardcoded `width`/`height` per usage (18×18, 20×20, etc.) |

**Example:**
```jsx
// src/frontend/src/features/auth/LoginForm.jsx:19-35
function IconeEmail() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}
```

### 2.6 Styling Approach

| Aspect | Implementation |
|--------|----------------|
| **Methodology** | CSS Custom Properties + BEM-ish class naming (`.form-field__input--error`) |
| **Global Styles** | `global.css` (reset, tokens, base typography) + `components.css` (reusable UI) + `login.css` (page-specific) |
| **Import Order** | `main.jsx` → `global.css` → `components.css`; page-specific CSS imported in page component |
| **Responsive** | Media queries in CSS (e.g., `login.css:211-241`); fluid typography via `rem`; layout via Flexbox/Grid |
| **Dark Mode Only** | `:root { color-scheme: dark; }` — no light mode support currently |
| **Focus States** | `:focus-visible` with `--shadow-focus` ring |
| **Transitions** | Consistent use of `--transition-fast/normal/smooth` |

### 2.7 Project Structure

```
src/
├── backend/
│   ├── src/
│   │   ├── config/           # env.js, seed.js, regrasNegocio.js
│   │   ├── controllers/      # HTTP layer (auth, reserva, espaco, etc.)
│   │   ├── middlewares/      # authMiddleware.js
│   │   ├── repositories/     # In-memory data access (espaco, reserva, etc.)
│   │   ├── routes/           # Express route definitions
│   │   ├── services/         # Business logic (auth, reserva, disponibilidade, etc.)
│   │   ├── utils/            # jwtUtil, senhaUtil, notificacao, errosDominio
│   │   ├── validators/       # Input validation
│   │   ├── app.js            # Express app factory
│   │   └── server.js         # Entry point
│   └── tests/                # Node native tests
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/           # (empty)
│   │   ├── components/
│   │   │   ├── common/       # FormField, AlertErro, WaterRippleEffect
│   │   │   └── layout/       # MainLayout
│   │   ├── context/          # AuthContext
│   │   ├── features/
│   │   │   └── auth/         # LoginForm, RegisterForm
│   │   ├── hooks/            # (empty)
│   │   ├── pages/            # 9 pages (Login, Agenda, Admin, MinhasReservas, etc.)
│   │   ├── routes/           # AppRoutes, RutaProtegida
│   │   ├── services/         # API clients (auth, reservation, availability, etc.)
│   │   ├── styles/           # global.css, components.css, login.css
│   │   ├── tests/            # Vitest tests
│   │   ├── App.jsx           # Root component
│   │   └── main.jsx          # Entry point
│   ├── vite.config.js
│   └── package.json
├── database/
│   ├── migracoes/            # SQL migrations
│   └── scripts/              # Test scripts
└── docs/                     # Architecture, requirements, UX specs
```

**Feature Organization:** Pages are flat under `pages/`; shared logic in `services/`, `context/`, `components/`.

---

## 3. Figma MCP Integration Rules

### 3.1 Design-to-Code Workflow (Figma → React)

**Mandatory:** Load `/figma-design-to-code` skill **before** calling `get_design_context`.

```bash
# In agent conversation:
/figma-design-to-code
```

**Process:**
1. **Create session** with file key from Figma URL
2. **Call `get_design_context`** with `nodeId` and `fileKey`
3. **Adapt output** to UNISpace patterns:
   - Map Figma tokens → CSS variables in `global.css`
   - Reuse existing components (`FormField`, `btn`, `AlertErro`, `MainLayout`)
   - Use inline SVG icons (create new `Icone{Name}` components)
   - Follow BEM-ish class naming in new CSS
   - Apply responsive breakpoints from `login.css` (480px)

**Token Mapping Table:**

| Figma Token | UNISpace CSS Variable | Notes |
|-------------|----------------------|-------|
| `color/primary` | `--color-primary` | `--color-1` |
| `color/surface` | `--color-surface` | `--color-4` |
| `color/text-primary` | `--color-text-primary` | `#F9FAFB` |
| `spacing/4` | `--space-4` | `1rem` |
| `radius/md` | `--radius-md` | `0.625rem` |
| `shadow/card` | `--shadow-card` | |
| `font/display` | `--font-display` | Plus Jakarta Sans |
| `font/sans` | `--font-sans` | Inter |

### 3.2 Code-to-Design Workflow (React → Figma)

**Mandatory:** Load `/figma-use` skill **before** calling `use_figma`.

```bash
/figma-use
```

**Process:**
1. **Create session** (or reuse existing)
2. **Call `search_design_system`** first — find existing components/variables in Figma
3. **Call `use_figma`** to create/update frames using design system primitives
4. **For full pages:** Use `generate_figma_design` (screenshot) + `use_figma` (component assembly)

**Component Mapping for Code Connect:**
When building Figma components from code, map to these UNISpace components:
- `FormField` → Figma component with variants: `default`, `with-icon`, `with-action`, `error`, `disabled`
- `Button` → Variants: `primary`, `full-width`, `loading`, `disabled`
- `Alert` → Variants: `error`, `success`, `warning`
- `Checkbox` → States: `unchecked`, `checked`, `hover`, `focus`, `disabled`
- `MainLayout` → Frame with header slots, nav slots, main content slot

### 3.3 Design System Sync (Figma ↔ Code)

**Mandatory:** Load `/figma-generate-library` skill for design system work.

```bash
/figma-generate-library
```

**Order of Operations:**
1. **Variables/Tokens** — Create Figma variables matching `global.css:13-107`
2. **Styles** — Text styles (display/sans, sizes), color styles, effect styles (shadows)
3. **Components** — Build from atoms up: Icon → Input → FormField → Button → Card → Layout
4. **Variant Sets** — Proper Figma variants for each state
5. **Variable Binding** — Bind component properties to Figma variables
6. **Documentation** — Description, links to code

### 3.4 Diagram Creation (FigJam)

**Mandatory:** Load `/figma-generate-diagram` **before** `generate_diagram`.

```bash
/figma-generate-diagram
```

**Use Cases for UNISpace:**
- Architecture diagram (frontend ↔ backend ↔ DB)
- Reservation flow sequence diagram
- Priority calculation algorithm flowchart
- Anti-conflict validation state machine
- User journey maps

**Mermaid Constraints:** Use only supported types (flowchart, sequence, ERD, state, Gantt, timeline).

---

## 4. Backend Integration Context

### 4.1 API Endpoints (Current)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check |
| `GET` | `/api/v1/espacos` | List spaces |
| `GET` | `/api/v1/espacos/disponibilidade` | Availability with filters |
| `POST` | `/api/v1/auth/login` | Login (email + senha) |
| `POST` | `/api/v1/auth/registrar` | Register (nome, email, senha) |
| `POST` | `/api/v1/reservas` | Create reservation |
| `GET` | `/api/v1/prioridades/atual` | Current priority rotation |
| `POST` | `/api/v1/prioridades/calcular` | Calculate priorities |

### 4.2 Data Models (Seed)

**Espaço:**
```js
{
  id: 'espaco-lab-01',
  codigo: 'LAB-204',
  nome: 'Laboratório de Engenharia de Software',
  tipo: 'LABORATORIO' | 'SALA_ESTUDO' | 'AUDITORIO' | 'AREA_ESPORTIVA',
  capacidade: 30,
  localizacao: 'ICEB III - Sala 204',
  predio: 'ICEB III',
  duracaoMinimaMinutos: 30,
  duracaoMaximaMinutos: 180,
  blocoMinutos: 30,
  horarioNobreInicio: '18:00',  // optional
  horarioNobreFim: '22:00',     // optional
  ativo: true
}
```

**Usuário:**
```js
{
  id: 'user-demo-1',
  nome: 'Estudante Demonstração',
  emailInstitucional: 'demo@aluno.ufop.edu.br',
  perfil: 'ESTUDANTE' | 'ADMINISTRADOR',
  cursoId: 'curso-bcc',  // optional
  ativo: true
}
```

**Reserva:**
```js
{
  id: '...',
  espacoId: 'espaco-lab-01',
  usuarioId: 'user-demo-1',
  data: '2026-12-10',
  horarioInicio: '14:00',
  horarioFim: '16:00',
  numeroParticipantes: 15,
  finalidade: 'Estudo em grupo',
  codigoConfirmacao: 'RES-...',
  status: 'ATIVA' | 'CANCELADA' | 'EXPIRADA'
}
```

### 4.3 Business Rules (Key)

| Rule | Description |
|------|-------------|
| **RN-01** | Anti-overlap: atomic validation + insert |
| **RN-02** | Weekly quota per course/faculty |
| **RN-03** | Rotating priority for noble hours (18:00-22:00) |
| **RN-06** | Maintenance blocks cancel conflicting reservations |
| **RN-07** | Notify affected users with motivo |
| **RN-11** | Cancellation returns hours to quota |
| **RN-12** | Soft delete spaces (inactive, not deleted) |

---

## 5. Development Commands

```bash
# Backend
cd src/backend
npm test              # Node native tests
npm run dev           # node --watch src/server.js

# Frontend
cd src/frontend
npm install           # First time only
npm run dev           # Vite dev server (port 5173+)
npm run build         # Production build
npm test              # Vitest

# Figma MCP
opencode plugin add 'git+https://github.com/anomalyco/opencode.git#path:packages/plugins/figma'
opencode mcp list     # Verify "figma connected"
opencode mcp auth figma  # First time per user
```

---

## 6. Code Style & Conventions

| Aspect | Convention |
|--------|------------|
| **Commits** | `type: description` (feat, fix, docs, chore) |
| **Branches** | `feature/<task-id>-short-description` |
| **JS/JSX** | ES modules, JSDoc for components/functions, 2-space indent |
| **CSS** | CSS variables for all values, BEM-ish modifiers (`--error`, `--with-icon`) |
| **Accessibility** | Semantic HTML, ARIA labels, `htmlFor`/`id`, focus-visible, color contrast |
| **Responsive** | Mobile-first, breakpoint at 480px |
| **Dark Mode** | Only dark mode supported (`color-scheme: dark`) |

---

## 7. Figma MCP Quick Reference

| Task | Skill to Load | Tool to Call |
|------|---------------|--------------|
| Implement Figma design as React | `/figma-design-to-code` | `get_design_context` |
| Push React component to Figma | `/figma-use` | `use_figma` |
| Create full page in Figma from code | `/figma-generate-design` | `generate_figma_design` + `use_figma` |
| Build design system in Figma | `/figma-generate-library` | `search_design_system` → `use_figma` |
| Map Figma components to code | `/figma-code-connect` | `get_code_connect_map` / `add_code_connect_map` |
| Create FigJam diagram | `/figma-generate-diagram` | `generate_diagram` |
| Create new Figma file | `/figma-create-new-file` | `create_new_file` |

---

## 8. Example: Implementing a Figma Design

```bash
# 1. Copy Figma frame link (right-click → Copy link to selection)
# 2. In agent:
/figma-design-to-code
# 3. Agent calls get_design_context with fileKey + nodeId
# 4. Agent adapts output:
#    - Creates React component in features/ or pages/
#    - Adds CSS to components.css using existing tokens
#    - Creates inline SVG icons if needed
#    - Uses FormField, btn, AlertErro, MainLayout
#    - Follows existing patterns (JSDoc, accessibility, responsive)
```

---

## 9. Environment Variables

**Frontend (`src/frontend/.env`):**
```env
VITE_USE_REAL_AUTH=true  # Use real backend auth vs simulation
```

**Backend (`src/backend/.env`):**
```env
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173
# DATABASE_URL=postgresql://...  # For PostgreSQL mode
```

---

## 10. Testing Strategy

| Layer | Tool | Location |
|-------|------|----------|
| **Backend Unit** | Node `--test` | `src/backend/tests/*.test.js` |
| **Backend Integration** | Node `--test` | `src/backend/tests/*.integration.test.js` |
| **Frontend Unit** | Vitest + RTL | `src/frontend/src/tests/*.test.jsx` |
| **E2E** | Not configured | — |

---

*Generated from codebase analysis on 2026-12-06. Update when design system evolves.*
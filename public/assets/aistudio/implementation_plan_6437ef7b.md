# AstroPI — 20-Feature Parity Roadmap (6-Session Pure Hindi Milestone Plan)

This plan brings full feature parity with *सूर्य पंचांग* across all 20 identified missing and partial capabilities, organized into **6 independent, token-efficient implementation sessions**. Every newly built interface, chart, modal, voice prompt, and export will be delivered in **pure Devanagari Hindi** using AstroPI's existing **Swarna Patra (Light)** and **Sandhya Deep (Dark)** visual system, with **local-first storage + Firestore Cloud Sync**.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> The following decisions were confirmed during clarification and govern all 6 sessions. Review the session boundaries and confirm before starting **Session 1**.

- **Confirmed — Pure Hindi UI Across All New Features (Highest Precedence)**: All newly added screens, headings, navigation controls, labels, chart legends, tooltips, notifications, share cards, and PDF exports will be authored exclusively in natural Devanagari Hindi (e.g., *पंचांग मिलान*, *अष्टकवर्ग विश्लेषण*, *दृष्टि चक्र*, *उपाय डैशबोर्ड*). English translation support is intentionally deferred until requested later, while text strings remain cleanly structured for future localization.
- **Confirmed — Full 20-Feature Scope Across 6 Independent Sessions**: All 20 missing/partial capabilities are grouped into 6 self-contained milestones so each session can be executed independently in a fresh conversation with minimal token overhead and a clean, working build after every session.
- **Confirmed — AstroPI Visual Theme Preservation**: Every new module adopts AstroPI's existing **Swarna Patra (Light)** and **Sandhya Deep (Dark)** color tokens, typography scale, and calm editorial density rather than introducing a second visual style.
- **Confirmed — Local-First + Cloud Sync Persistence**: All new user data (saved partners, completed remedies, pinned dasha remedies, widget visibility, homepage layouts, Ashtakavarga check-ins, and alert preferences) writes instantaneously to browser storage and synchronizes automatically with the user's authenticated Firestore account.
- **Default Technical Choice — Server-Side Voice Synthesis (TTS)**: Guided Dasha Meditation audio and Acharya Q&A voice readout will route through AstroPI's existing server-side Gemini TTS proxy (using the Flash Lite TTS model in natural Hindi) with an automatic offline fallback notice so no API keys ever reach the client.

---

## 1. Overview & Core Concept

### What It Does
Upgrades AstroPI from a core Panchang, Kundali, and Bhakti application into a complete classical Vedic astrology, relationship compatibility, timing, and remedial workspace matching every capability of *सूर्य पंचांग*—all experienced seamlessly in Hindi.

### Target Audience / Persona
Hindi-speaking Vedic astrology enthusiasts, families matching horoscopes (*कुंडली व पंचांग मिलान*), daily Panchang & Muhurat planners, and practitioners tracking transits (*गोचर*), planetary periods (*दशा*), Ashtakavarga strength, and personalized remedies (*उपाय*) across mobile and desktop devices.

### Key Value & 6-Session Milestone Breakdown
Breaking the 20 features into **6 cohesive, independently shippable sessions** prevents context bloat, keeps every session focused on one domain area, and ensures the app compiles and runs cleanly at the end of each milestone:

| Session | Milestone Focus | Features Covered (All 20) | Persistence & Sync Impact |
| :--- | :--- | :--- | :--- |
| **Session 1** | **नेविगेशन, स्थान व वैश्विक उपकरण** *(Navigation, Location & Global Utilities)* | **#13** URL Deep-Linking & `?date=` Sync<br>**#15** Global Vedic Glossary Modal + Section Jump<br>**#16** India/Global-NRI City Filters, GPS & Custom Time Override<br>**#14** Visual Share Card Studio (`त्योहार` & `गुण मिलान` Templates) | Local location/time preferences; zero Firestore schema changes needed |
| **Session 2** | **पंचांग, गोचर व मुहूर्त बुद्धिमत्ता** *(Panchang, Gochar & Muhurat Intelligence)* | **#10** Gochar Rashi Impact Card (*कंटक शनि*, *साढ़े साती*, *तत्व सामंजस्य*)<br>**#11** Monthly Muhurat Quick Search + Interactive Solar Dial Time Scrubber<br>**#12** Monthly Lunar Phase Calendar Filter Bar (*पूर्णिमा*, *अमावस्या*, *एकादशी*, *प्रदोष*) | Reads active profile Moon/Lagna sign; local filter state |
| **Session 3** | **कुंडली दृश्य चार्ट, दृष्टि चक्र व अष्टकवर्ग** *(Visual Charts, Drishti Wheel & Ashtakavarga)* | **#4** Ashtakavarga 12-House Benchmark Report + Recharts + Check-ins<br>**#5** Interactive SVG Aspect Wheel (*दृष्टि चक्र*), 360° Sky Tab & *ग्रह युद्ध* Analyzer<br>**#3** Reusable 5-Tab Vedic Section Deep Analysis Panel | Local Ashtakavarga check-ins (wired to Cloud Sync in Session 6) |
| **Session 4** | **दशा दृश्य, ध्वनि साधना, उपाय व जन्म पत्रिका** *(Dasha Visuals, Audio, Remedies & Patrika)* | **#6** Vimshottari 3-Level Visual Charts, Alignment Card, Guided Meditation TTS & Pinned Remedies<br>**#7** Janam Patrika Multi-Page Preview & PDF Export Modal<br>**#8** Persistent Remedies Dashboard & Classical *पितृ दोष* Category Filters<br>**#9** Acharya Q&A Voice Readout (Hindi TTS) | Uses **already-provisioned** Firestore preference fields (`completedRemedyIds`, `pinnedDashaKeys`) |
| **Session 5** | **युगल सामंजस्य व उन्नत गुण मिलान सूट** *(Couple Compatibility & Enhanced Guna Milan)* | **#1** Panchang Compatibility (*युगल दैनिक कार्य मार्गदर्शिका*)<br>**#2** Enhanced Guna Milan Suite (Saved Partners, Recent Comparisons, SVG Avatars, Shadbala Dominance, 4 Pillars, Couple Guidance, PDF & Share Card handoff) | Uses **already-provisioned** Firestore `partners` collection (`person1`, `person2`, `saved`) |
| **Session 6** | **सेटिंग्स, विश्लेषण, सूचनाएं व क्लाउड सिंक सुदृढ़ीकरण** *(Settings, Analytics, Alerts & Cloud Sync)* | **#17** Kundali Dashboard Widget Visibility Controls<br>**#18** Usage & Token Analytics Recharts Dashboard (API vs Offline Cache)<br>**#19** Homepage Builder Drag-and-Drop Reordering & Category Filters<br>**#20** In-App Notification Toast Banner, Recent Logs & Gochar/Dasha Test Alerts | Extends Firestore schema & security rules for new preference fields, validates rules, and deploys live |

> [!NOTE]
> **How to Run Each Session**: After approving this plan, start any session by prompting **"Session 1 शुरू करें"** (or *"Implement Session 1"*). Each session reuses AstroPI's existing classical calculation engines where already present, avoiding redundant logic and keeping token usage low.

---

## 2. User Experience & Visual Design

### Key User Flows (End-to-End Across Sessions)

1. **Daily Panchang & Muhurat Exploration (Sessions 1 & 2)**
   - Opening a shared URL (e.g., `/panchang?date=2026-10-20`) immediately resolves to that workspace and date without losing state on refresh.
   - Tapping the Location & Time selector lets users switch between **भारत (India)** and **प्रवासी / विश्व (Global/NRI)** cities, detect current coordinates via **GPS (मेरा स्थान)**, or apply a **कस्टम समय** override.
   - Inside Panchang, users glance at the **गोचर राशि प्रभाव कार्ड** (showing personal *साढ़े साती* / *कंटक शनि* and element resonance), scrub through the 24-hour **सूर्य चक्र (Solar Dial)** to inspect exact Rahukaal/Abhijit/Choghadiya windows, filter the monthly calendar by lunar phases (*पूर्णिमा*, *अमावस्या*, *एकादशी*), or jump straight into a **त्योहार शेयर कार्ड** export.

2. **Deep Kundali Visual & Remedial Analysis (Sessions 3 & 4)**
   - Within the Kundali workspace, users inspect the 12-house **अष्टकवर्ग बार चार्ट** against the classical 28-bindu benchmark, rotate/hover the **दृष्टि चक्र (SVG Aspect Wheel)** to highlight active planetary aspects and *ग्रह युद्ध* degree battles, and expand any section's **5-टैब गहन विश्लेषण** (*अवलोकन*, *योग*, *दोष*, *गोचर प्रभाव*, *उपाय*).
   - Switching to Dasha displays proportional Mahadasha/Antardasha/Pratyantardasha bars, a **दशा सामंजस्य कार्ड**, one-tap **निर्देशित दशा ध्यान (Hindi TTS Audio)**, and pinned remedies.
   - From the persistent **उपाय डैशबोर्ड**, users track completed remedies with instant progress bars, filter *पितृ दोष* remedies by classical categories, listen to **आचार्य उत्तर (TTS)** aloud, or preview and export a multi-page **जन्म पत्रिका PDF**.

3. **Couple Compatibility & Partner Management (Session 5)**
   - Users open **युगल सामंजस्य** to toggle between daily **पंचांग मिलान** (best shared activities for today based on both partners' Moon signs and Panchang) and full **गुण मिलान**.
   - A **सहेजे गए साथी (Saved Partners)** directory with unique geometric Vedic SVG avatars lets users swap Person 1 / Person 2 in one tap, compare **षड्बल व अष्टकवर्ग प्रभुत्व**, inspect the **4 आधार स्तंभ** (*संवाद*, *भावनात्मक तालमेल*, *परिवार*, *दीर्घकालिक स्थिरता*), export a Couple PDF, or launch the prefilled **गुण मिलान शेयर कार्ड**.

4. **Personalization, Glossary & System Insights (Sessions 1 & 6)**
   - From anywhere in the app, tapping the **वैदिक शब्दकोश (Glossary)** opens a searchable Hindi encyclopedia with instant section jumps into the live feature.
   - In Settings, users drag-and-drop homepage blocks, filter blocks by category, toggle individual Kundali dashboard widgets on/off, inspect **उपयोग एवं टोकन विश्लेषण** (API vs offline calculations), and test live Gochar/Dasha in-app toast banners.

### Visual Identity & Theme

- **Aesthetic Direction**: **Modern Classical Manuscript & Precision Observatory** — calm, sacred parchment warmth paired with high-precision astrological charts, zero visual clutter, and clear scannable hierarchy in Devanagari script.
- **Color Palette & Mood** *(Strict adherence to existing AstroPI tokens)*:
  - **Swarna Patra (Light Mode)**:
    - Primary Canvas: `--color-light-background` (`#FEF9F1` warm parchment)
    - Elevated Cards / Surfaces: `--color-light-surface-container-low` (`#F8F3EB`)
    - Primary Action & Sacred Accent: `--color-light-primary` (`#6E091C` Crimson Sindoor)
    - Secondary Highlight & Astrological Gold: `--color-light-secondary` (`#855400` Warm Gold)
    - Auspicious / Shubh / Positive State: `--color-light-tertiary` (`#003E32` Deep Vedic Emerald)
    - Primary Ink & Hairline Borders: `--color-light-on-surface` (`#1D1C17`) and `--color-light-outline-variant` (`#DEBFBF`)
  - **Sandhya Deep (Dark Mode)**:
    - Primary Canvas: `--color-dark-background` (`#14130F` deep charcoal-umber)
    - Elevated Cards / Surfaces: `--color-dark-surface-container-low` (`#1D1C17`)
    - Primary Accent: `--color-dark-primary` (`#FFB3B4` soft sindoor rose)
    - Secondary Gold Accent: `--color-dark-secondary` (`#FEB95F` luminous amber)
    - Auspicious / Positive Accent: `--color-dark-tertiary` (`#8ED4BF` muted emerald-mint)
    - Primary Ink & Hairline Borders: `--color-dark-on-surface` (`#E7E2DA`) and `--color-dark-outline-variant` (`#574142`)
- **Typography & Hierarchy**:
  - **Display & Section Headings**: *Playfair* serif fallback paired with crisp Devanagari rendering for ceremonial warmth without sacrificing readability.
  - **UI Labels, Body Copy & Devanagari Narrative**: *Poppins* with generous line-height (`leading-relaxed`) to prevent Devanagari matra/shironrekha clipping.
  - **Numerical Telemetry**: *Source Code Pro* with tabular numerals (`tabular-nums`) for all planetary longitudes (`23° 14'`), Ashtakavarga bindus (`28/36`), Guna scores, Muhurat clock windows, and token usage counts.
- **Component Styling & Anti-Clutter Rules**:
  - **Zero-Pill Metadata Discipline**: Inline metadata (nakshatra, rashi, transit dates, status tags, category labels) renders as clean unboxed typographic text separated by middots (`·`) or subtle hairline dividers—reserving bordered chips strictly for interactive filter toggles or action buttons.
  - **Single-Elevation Card Rhythm**: Consistent flat surface cards with `1px` outline borders (`border-[var(--color-light-outline-variant)]` / dark pair) instead of heavy drop shadows or thick left accent strips.
  - **Clean Single-Line Controls**: Navigation tabs, filter buttons, and action triggers enforce `whitespace-nowrap shrink-0` so Hindi button labels never awkwardly wrap across two lines.
  - **Strict Dual-Theme Parity**: Every new chart tooltip, SVG stroke, modal backdrop, toast banner, and print/share preview explicitly defines both Swarna Patra light and Sandhya Deep dark styles.

### Interactive Feedback & Motion
- **Micro-Interactions**: Smooth SVG hover highlights on the *दृष्टि चक्र* (dimming unrelated aspect chords while illuminating the hovered planet's rays), responsive pointer scrubbing on the 24-hour *सूर्य चक्र* dial, and tactile drag previews in the Homepage Builder.
- **Loading, Empty & Error States (Pure Hindi)**:
  - *Audio / TTS Loading*: Subtle pulsing waveform state (*"ध्वनि तैयार की जा रही है..."*) with instant pause/stop and clear fallback message if audio synthesis fails.
  - *Empty States*: Helpful Devanagari guidance with primary CTAs (e.g., *"अभी कोई साथी सहेजा नहीं गया है — पहला साथी जोड़ें"*, *"कोई सहेजा गया उपाय नहीं — कुंडली से उपाय पिन करें"*).
  - *Location / GPS Errors*: Graceful inline Hindi alerts for denied browser geolocation permissions with one-tap return to manual city search.
  - *Completion Toasts*: Top-anchored non-intrusive Hindi notification banner with dismiss and *"हालिया सूचनाएं"* drawer log.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Pure Devanagari Hindi First, Localization-Ready Later**
  - *Chosen Approach*: Author all new UI text, chart labels, glossary entries, TTS prompts, and share/PDF outputs directly in crisp, natural Devanagari Hindi, keeping copy cleanly separated from computation logic.
  - *Why*: Matches the user's explicit instruction (*"MAKE ALL IN HINDI LANGUAGE. i will ask to add english language lateron"*), eliminates bilingual string bloat during these 6 sessions, and cuts token usage significantly.
  - *Alternatives Considered*: Building bilingual dictionaries upfront—rejected because it doubles UI copy effort before English is requested.

- **Decision 2 — Reuse Existing Classical Calculation Engines First**
  - *Chosen Approach*: Wire AstroPI's already-built classical astrology modules (routing parser, Panchang compatibility engine, partner avatar SVG generator, deep analysis datasets, Shadbala/Graha Yuddha engine, Ashtakavarga, Vimshottari, Pitra Dosh, remedies, Patrika exporter, visual share card engine, usage tracker, and notification engine) directly into polished Hindi UI components rather than rewriting math from scratch.
  - *Why*: Saves thousands of tokens across sessions, preserves verified Vedic ephemeris accuracy, and keeps each session focused on UX polish and wiring.
  - *Alternatives Considered*: Rebuilding fresh calculation modules—rejected due to redundant code and divergence risk.

- **Decision 3 — Local-First Persistence + Existing Firestore Cloud Sync**
  - *Chosen Approach*: Read and write user state instantaneously in browser `localStorage` for zero-latency offline responsiveness, then asynchronously mirror changes to the user's authenticated Firestore subcollections (`partners`, `settings/preferences`). Sessions 4 and 5 leverage Firestore fields that are **already provisioned and permitted** by current security rules; Session 6 performs a single consolidated Firestore schema + security rules update and deployment for the newly added preferences.
  - *Why*: Delivers instant UI responsiveness, offline resilience, and minimizes risky mid-roadmap database rule churn by batching schema extensions cleanly in Session 6.
  - *Alternatives Considered*: Online-only Firestore reads (sluggish when switching tabs offline) or updating Firestore rules in every single session (unnecessary deployment overhead).

- **Decision 4 — Native SVG & Existing Charting Stack (Zero New Packages)**
  - *Chosen Approach*: Build the *दृष्टि चक्र* (Aspect Wheel), 24-hour *सूर्य चक्र* (Solar Dial), and partner avatars using crisp, theme-aware inline SVG, and build Ashtakavarga 12-house benchmarks, 3-level Vimshottari charts, and Usage/Token Analytics using AstroPI's already-installed Recharts library.
  - *Why*: Zero new dependency bloat, immediate dark/light theme synchronization via CSS variables, and smooth interactive hover/touch handling.
  - *Alternatives Considered*: Installing heavy third-party charting or drag-and-drop libraries—unnecessary when native pointer/HTML5 drag-and-drop and Recharts + SVG already handle every requirement cleanly.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                     URL Router & Global Shell (Session 1)                  │
│   Path + ?date= Sync  ·  Location/GPS/Time Bar  ·  Notification Banner     │
│   Global Modals: [वैदिक शब्दकोश Glossary]  [शेयर कार्ड स्टूडियो Studio]      │
└───────────────────┬────────────────────────────────────┬───────────────────┘
                    │                                    │
        ┌───────────▼───────────┐            ┌───────────▼───────────┐
        │   Workspaces Layer    │            │   Persistence Layer   │
        │                       │            │                       │
        │ ┌───────────────────┐ │            │  Local-First Store    │
        │ │ Panchang (Sess 2) │ │            │  (localStorage cache) │
        │ │ · गोचर राशि कार्ड  │ │            └───────────┬───────────┘
        │ │ · सूर्य चक्र Dial  │ │                        │ Auto-Sync
        │ │ · मुहूर्त खोज     │ │                        ▼
        │ │ · चंद्र कला फ़िल्टर│ │            ┌───────────────────────┐
        │ └───────────────────┘ │            │  Firestore Cloud Sync │
        │ ┌───────────────────┐ │            │  /users/{uid}/        │
        │ │ Kundali (Sess 3&4)│ │            │   ├─ profiles         │
        │ │ · अष्टकवर्ग चार्ट  │ │            │   ├─ partners (S5)    │
        │ │ · दृष्टि चक्र SVG │ │            │   └─ settings/        │
        │ │ · 5-टैब विश्लेषण  │ │            │       preferences     │
        │ │ · दशा चार्ट + TTS │ │            │       (S4 & S6 rules) │
        │ │ · उपाय डैशबोर्ड   │ │            └───────────────────────┘
        │ │ · जन्म पत्रिका PDF│ │
        │ └───────────────────┘ │            ┌───────────────────────┐
        │ ┌───────────────────┐ │            │ Express Backend Proxy │
        │ │ Couple (Sess 5)   │ │───────────►│  /api/* Gemini Routes │
        │ │ · पंचांग मिलान    │ │  TTS Audio │  · Flash Lite TTS     │
        │ │ · उन्नत गुण मिलान │ │  & Q&A     │  · Acharya AI Chat    │
        │ │ · सहेजे गए साथी   │ │            └───────────────────────┘
        │ └───────────────────┘ │
        │ ┌───────────────────┐ │
        │ │ Settings (Sess 6) │ │
        │ │ · विजेट नियंत्रण   │ │
        │ │ · उपयोग विश्लेषण   │ │
        │ │ · होमपेज बिल्डर  │ │
        │ │ · सूचना टेस्ट लॉग │ │
        │ └───────────────────┘ │
        └───────────────────────┘
```

### Data Model & State

- **Navigation & Global Context State (Session 1)**
  - Active route slug, `?date=YYYY-MM-DD` synchronized with browser history (`pushState` / `popstate`), selected location record (`India` vs `Global/NRI`, coordinates, timezone), optional custom time override (`HH:mm`), active Glossary modal query + deep-jump target, and Share Card Studio template payload (`festival` | `guna-milan` | existing templates).
- **Astrological Computed State (Sessions 2, 3, 4 & 5)**
  - Derived purely client-side from active profile birth details + selected date/location: Gochar transit impact (Sade Sati / Kantaka Shani / element resonance), 24-hour Solar Dial muhurat slices, lunar phase markers, 12-house Sarvashtakavarga & Bhinnashtakavarga bindu tables, 360° planetary longitudes + aspects + *ग्रह युद्ध* pairs, 5-tab classical deep analysis blocks, 3-level Vimshottari timeline intervals, Couple Daily Panchang Compatibility matrix, and Enhanced Ashtakoota + Shadbala Dominance comparison.
- **Persistent User State (Local-First + Firestore Cloud Sync)**
  - *Already Provisioned in Firestore (Ready in Sessions 4 & 5)*:
    - **Saved Partners** (`/users/{uid}/partners/{partnerId}`): Person 1, Person 2, and saved partner profiles with birth date/time/place, SVG avatar seed, and recent comparison history.
    - **Remedy Progress & Pinned Dasha Remedies** (`/users/{uid}/settings/preferences`): `completedRemedyIds` and `pinnedDashaKeys`.
  - *Extended & Deployed in Session 6*:
    - **Preferences Extensions** (`/users/{uid}/settings/preferences`): Kundali widget visibility map (`dashboardWidgets`), homepage custom block order, Ashtakavarga transit check-in marks (`ashtakavargaCheckins`), saved couple guidance notes (`coupleGuidanceNotes`), active compatibility mode (`compatMode`), and recent notification log preferences.
    - **Usage & Token Analytics** (Local telemetry log): Tracks offline calculation counts vs server-side Gemini API calls & estimated token usage for visual charting.

### Interactive Component & State Mapping

| Session | Component / View | User Interaction | State Mutation & Handler Behavior |
| :--- | :--- | :--- | :--- |
| **S1** | URL Router & Date Sync | Navigate workspace tabs or change date | Updates browser URL path + `?date=` query without page reload; `popstate` restores exact tab and date |
| **S1** | Location & Time Picker | Toggle `भारत / विश्व`, tap `मेरा स्थान (GPS)`, or set custom time | Filters 119+ cities cleanly; requests Geolocation API with Hindi error recovery; recalculates Panchang/Muhurat with custom clock |
| **S1** | Vedic Glossary Modal | Search Hindi terms or click *"यहाँ देखें"* jump button | Live-filters terms by category, closes modal, switches target workspace/subtab, and scrolls into view |
| **S1** | Visual Share Card Studio | Choose `त्योहार` or `गुण मिलान` template & export | Renders live Hindi canvas preview (1080px crisp export) and triggers image download or Web Share |
| **S2** | Gochar Rashi Impact Card | View daily Panchang with active Kundali profile | Evaluates Saturn/Jupiter/Rahu-Ketu transit house from Moon sign; shows fallback prompt to add profile if absent |
| **S2** | Solar Dial & Muhurat Search | Scrub 24-hr SVG dial or type Muhurat keyword | Live-updates highlighted time window, Choghadiya/Rahu Kaal status, and jumps to matching monthly auspicious dates |
| **S2** | Lunar Phase Calendar Filter | Tap `सभी`, `पूर्णिमा`, `अमावस्या`, `एकादशी`, `प्रदोष` | Highlights matching tithi cells across the monthly grid and updates summary count |
| **S3** | Ashtakavarga Report | Switch Sarvashtakavarga / planet tabs or mark check-in | Updates Recharts 12-house bar chart vs 28-bindu benchmark line; persists house transit check-in locally |
| **S3** | Drishti Wheel & Sky Tab | Hover/tap planet node on SVG wheel or toggle `360° आकाश` | Highlights exact Vedic aspects (7th + special Mars/Jupiter/Saturn drishtis) and flags `<1°` *ग्रह युद्ध* pairs |
| **S3** | 5-Tab Deep Analysis Panel | Switch among 5 classical insight tabs | Dynamically renders structured Hindi insights (*अवलोकन*, *योग*, *दोष*, *गोचर*, *उपाय*) with copy/pin hooks |
| **S4** | Dasha Charts, Meditation & Pins | Click Mahadasha bar, play Guided Meditation, or pin remedy | Drills into Antardasha/Pratyantardasha bars; streams Hindi TTS via server proxy; toggles `pinnedDashaKeys` (synced) |
| **S4** | Janam Patrika Preview Modal | Select sections, preview pages, click `PDF डाउनलोड करें` | Builds multi-page Hindi print/PDF layout with cover, lagna chart, dasha, yogas, and remedies |
| **S4** | Remedies Dashboard & Pitra Dosh | Check off remedy or filter Pitra Dosh classical categories | Updates completion meter + `completedRemedyIds` (synced); filters remedies by *श्राद्ध*, *दान*, *मंत्र*, *तीर्थ* |
| **S4** | Acharya Q&A Voice Readout | Tap *"सुनें"* speaker icon on any Acharya answer | Calls server-side Gemini Hindi TTS route with play/pause/stop state and graceful offline fallback |
| **S5** | Couple Panchang & Guna Milan | Swap partners, add/delete Saved Partner, inspect 4 Pillars, export | Saves partner to `localStorage` + Firestore `partners` collection; renders deterministic SVG avatars, Shadbala dominance bars, PDF export, and Share Card launch |
| **S6** | Widget Controls & Homepage Builder | Toggle Kundali cards, filter blocks, drag-and-drop reorder | Immediately hides/shows widgets in Kundali workspace and reorders Home Dashboard blocks; persists + syncs |
| **S6** | Usage Analytics & Alert Tester | View Recharts breakdown or fire Gochar/Dasha test alert | Plots offline vs API calls & tokens; displays live Hindi top toast banner and appends entry to recent logs drawer |

### Key Sequences & Integrations

1. **Server-Side Hindi TTS Audio Flow (Session 4)**:
   - User taps *"ध्यान सुनें"* (Guided Dasha Meditation) or *"उत्तर सुनें"* (Acharya Q&A) → Client sends sanitized Hindi script to Express `/api/*` TTS endpoint → Server calls `@google/genai` with the Gemini Flash Lite TTS model → Returns audio buffer → Client plays with pause/stop and progress indicator (if offline or rate-limited, gracefully notifies in Hindi without crashing).
2. **Firestore Security Rules & Sync Lifecycle (Session 6)**:
   - When Session 6 introduces new synced fields on `/users/{uid}/settings/preferences`, the session will update the Firestore blueprint, update `firestore.rules` with strict owner-only access and type/size bounds, run security rules validation, and deploy rules via the Firebase deployment action before finishing verification.

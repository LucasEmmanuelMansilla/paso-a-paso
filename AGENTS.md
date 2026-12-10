# AGENTS.md

This file provides guidance to AI coding agents working in this repository.
All paths in this document are relative to the repository root.

## Required reading

Before planning, reviewing, or modifying this project, read
[docs/GENERIC_RULES.md](docs/GENERIC_RULES.md) in full and apply it alongside
this file. The link is an explicit reading requirement; do not assume your
tool automatically imports linked Markdown files.

GENERIC_RULES.md contains reusable working rules. This file adds the project's
React Native and Android conventions and its spec-driven workflow. For
repository conventions, project-specific rules refine the generic defaults.
Neither file overrides the user's explicit instructions or the agent's
higher-priority instructions. If documents conflict in a way that affects
behavior or scope, clarify the conflict before implementing the affected part.

## Project

**Paso a Paso** ("Paso" in code and stores): movement in exchange for screen
time. The user picks apps to limit; Paso blocks them and unlocks them only with
minutes earned from real physical activity measured by the phone's step sensor.

- React Native 0.87 + TypeScript (strict), React 19. Node 22.13+.
- **Android is the product.** iOS counts steps (Core Motion) but cannot block
  other apps without the Family Controls entitlement; it answers
  `supported: false` and must never fake a block. See `docs/PLATAFORMA.md`.
- Android application id and namespace: `com.saludapp` (historical name, keep
  it). Display name on the phone: "Paso a Paso". Public name (Play Store
  listing, web, ads): "Paso a Paso - Limita tu Scroll"; use it in titles,
  branding, first mentions, and every "search for us" call to action. Current
  version lives in
  `android/app/build.gradle` (`versionCode`, `versionName`) and `package.json`.
- Works offline and without accounts. Network use is limited to Google Play
  Billing (Paso Plus, `docs/PLAY-BILLING.md`), the opt-in pause assistant
  (`docs/features/agent`), and usage analytics with Google Analytics for
  Firebase (Android only, on by default, can be turned off in Ajustes → Datos
  de uso; `docs/features/analitica-uso`). Analytics never receives package
  names, chat text, steps, minutes, or the advertising ID, and the lock screen
  generates no analytics.
- UI copy, product docs, and feature documents are in Spanish, addressing the
  user as "tú". Code identifiers, comments, and commit messages are in English.
- Visual identity: "Esfera" (graphite and stone neutrals, a single amber
  accent, Archivo typography).

## Commands

Run JS commands from the repository root and Gradle from `android/`.

```bash
npm install
npm test                  # Jest: domain, application, i18n, screens
npm run typecheck         # tsc --noEmit
npm run lint              # ESLint (@react-native config) + Prettier rules
npm start                 # Metro
npm run android           # Build, install and launch on a device

# Run one test file or test name
npx jest src/domain/__tests__/creditLedger.test.ts
npx jest -t "descuenta el saldo"

# Native Android (from android/)
./gradlew assembleDebug
./gradlew :app:lintDebug
./gradlew bundleRelease   # Needs android/keystore.properties (never commit it)
```

On Windows, if CMake/Ninja fails because of long paths, set
`GRADLE_USER_HOME` to a short path before building (see `README.md`).

For code changes, run `npm test`, `npm run typecheck`, and `npm run lint`
before reporting completion. If the change touches `android/` (Kotlin,
manifest, resources, Gradle), also run `./gradlew assembleDebug` from
`android/`. Blocking, step counting, overlays, alarms, boot, and billing need a
**physical Android device**: the emulator almost never exposes
`TYPE_STEP_COUNTER`, and accessibility and overlay behavior varies by
manufacturer (Samsung in particular). When acceptance criteria depend on that,
list the manual device checks and report them as pending if they were not run.
For documentation-only changes, verify content and references without
requiring a build. Report any checks that could not run and the reason.

There is no ktlint/detekt or extra quality tool. Use the existing ESLint,
Prettier, TypeScript, and Jest configuration; do not introduce new tools as an
unrelated change.

## Spec-driven workflow

### Reference documents

Each template carries its own instructions for the agent, its section
structure, and its identifier scheme. Read the template in full and follow it;
this file does not restate its content and must not contradict it.

- `docs/SPEC_TEMPLATE.md`: copy to the feature's `SPEC.md` when creating or
  updating a specification. It owns the spec's sections, its `RF-` requirement
  and `CA-` acceptance-criteria identifiers, and its approval states.
- `docs/PLAN_TEMPLATE.md`: copy to the feature's `PLAN.md` once the
  specification is approved. It owns the plan's sections and approval states.
  Reference requirements and criteria by their spec identifiers.
- `docs/MOBILE_GUIDELINES.md`: consult when writing or reviewing requirements,
  acceptance criteria, the technical plan, and mobile validation. It includes a
  section with Paso a Paso's own considerations (sensor, accessibility service,
  overlay, alarms, Play policies). Apply only relevant items; clarify undefined
  product behavior instead of inventing it.
- `docs/PROMPTS.md`: ready-to-use prompts for each stage of the workflow.

Project knowledge that specs and plans must respect:

- `docs/PLATAFORMA.md`: what public Android and iOS APIs allow, and the
  evasion vectors Paso does and does not mitigate.
- `docs/DECISIONES-PUBLICACION-ANDROID.md`: Google Play policy decisions
  (AccessibilityService, permissions, Data safety, disclosures). Any change to
  permissions, the accessibility service, overlays, foreground work, or data
  collection must stay consistent with it, and the spec must say what changes
  in Play Console declarations.
- `docs/PLAY-BILLING.md`: Paso Plus products and billing behavior.

Preserve each template's structure and its embedded comments in the copy. Do
not rewrite the shared templates for an individual feature.

### Feature documents

Keep each feature's documents together:

- `docs/features/<feature-name>/SPEC.md`
- `docs/features/<feature-name>/PLAN.md`
- `docs/features/<feature-name>/TASKS.md`

Use kebab-case for `<feature-name>`. Use an existing feature directory when
continuing its work.

### Sequence

Each stage is gated by the previous document's state. A document is only
`Aprobada`/`Aprobado` when the user says so: a complete document is not an
approved one, and the agent never changes that state on its own.

1. **Specification:** complete `SPEC.md` from `docs/SPEC_TEMPLATE.md`,
   collaboratively and section by section, following the template's own
   instructions. Do not start the plan until the user approves the spec.
2. **Plan:** write `PLAN.md` from `docs/PLAN_TEMPLATE.md` for the approved
   specification, following the template's own instructions. Additionally,
   record whether subagents are needed and their bounded responsibilities; do
   not assume delegation is required or available. Do not start tasks until
   the user approves the plan.
3. **Tasks:** derive `TASKS.md` from the approved plan. There is no shared
   template for it, so this file defines it: small, ordered, verifiable
   checkboxes, each with an identifier, objective, scope, dependencies, the
   spec criteria it resolves, and its validation method. Keep tasks concise
   enough to execute and detailed enough to determine when they are done.
   Suggested shape:

   ```markdown
   - [ ] **T-01 · CA-01, CA-02:** Objective in one line.
     - Scope: files or layers touched.
     - Depends on: — / T-00.
     - Validation: test file or command, or manual device steps.
     - Result: (filled in during implementation: evidence or blocker)
   ```

4. **Implementation:** execute the tasks within the agreed scope, preserving
   the architecture below. Authorization to implement must be explicit; it is
   not implied by the documents' state. Update task status as work progresses.
5. **Validation:** verify acceptance criteria with appropriate evidence and
   record the result in `TASKS.md`, including outstanding device checks.

Do not treat a filled template as resolution of unanswered questions. Ask
about missing product decisions that affect behavior; resolve routine technical
details from the code and established conventions. Do not ask for renewed
permission for steps the user has already authorized.

If implementation reveals a requirement gap or contradiction, clarify the
affected behavior and update the relevant documents before continuing that
part. Keep the specification, plan, tasks, and resulting behavior consistent.

## Architecture

Layered architecture; dependencies point inward toward `domain`:

```
screens, components, lock          (UI)
  -> hooks                         (screen view models)
    -> stores                      (Zustand state, persisted)
    -> application                 (use cases, runtime orchestration)
      -> domain                    (pure business rules)
      -> infrastructure            (MMKV, native bridges, providers)
        -> android/ (Kotlin), ios/ (Swift)
```

| Path | Responsibility |
| --- | --- |
| `src/domain/*.ts` | Pure TypeScript rules: credit ledger, conversion, priority allocation, schedules, unlock sessions, lock policy, entitlements and feature gates, setup gate, activity validation (anti-fraud). Types in `models.ts`, defaults in `defaults.ts`. No React, React Native, or I/O imports. |
| `src/domain/clock.ts` | `Clock` abstraction (wall time + elapsed time). Domain code receives a clock; tests use `MutableClock`. |
| `src/application/*.ts` | Use cases that combine domain rules with stores and infrastructure (`startUnlock`, `spendMinutes`, `syncActivity`, `billing`) and app runtime (`runtime.ts`: bootstrap, refresh, native policy sync). |
| `src/stores/*Store.ts` | One Zustand store per concern. State loads with `loadJson(storageKeys.x, DEFAULT)` and every mutation persists with `persistJson`. |
| `src/infrastructure/persistence.ts` | Key-value abstraction (`KeyValueStore`), `storageKeys`, JSON load/persist. MMKV is wired in `mmkvBootstrap.ts`; tests use the in-memory store. |
| `src/domain/analyticsEvents.ts`, `src/application/analytics.ts`, `src/infrastructure/analytics/` | Usage analytics: closed event catalog with enumerated parameters (no free text), `track()` that sends, queues while the lock screen is shown, or drops when the switch is off, and the only module that imports Firebase. Add events to the catalog; never call the SDK directly. |
| `src/infrastructure/native/*.ts` | Typed wrappers over `NativeModules` (`PasoClock`, `PasoActivity`, `PasoAppBlock`, `PasoSchedule`, `PasoBilling`). The only place that touches native modules. |
| `src/infrastructure/activity/` | `ActivityProvider` per platform (Android sensor, iOS Core Motion). Health Connect/HealthKit would plug in here without touching the domain. |
| `src/hooks/use*.ts` | Screen-level view models that read stores and call application functions. |
| `src/screens/`, `src/screens/setup/` | Screens and onboarding steps. Pure display logic sits in testable siblings (`*Copy.ts`, `*Draft.ts`, `*List.ts`). |
| `src/components/` | Reusable UI; primitives (`Screen`, `Muted`, buttons, fields) in `ui.tsx`, icons in `icons.tsx`. |
| `src/navigation/RootNavigator.tsx` | React Navigation: native stack (`RootStackParamList`) over bottom tabs, gated by `useSetupGate`. |
| `src/i18n/` | `t(key, vars)` / `useT()` with `{var}` interpolation. Only locale: `locales/es.ts`. |
| `src/theme.ts` | Esfera palette (light/dark from the system), `fonts`, spacing; `useTheme()` returns `{ c, dark }`. |
| `android/app/src/main/java/com/saludapp/` | Native Android: `activity/` (step sensor), `blocking/` (AccessibilityService, overlay, `LockActivity`, `PolicyStore`), `schedule/` (exact alarms), `boot/`, `billing/`, `clock/`, `ui/` (native lock UI, `PasoTheme.kt`). Modules are registered in `PasoPackage.kt`. |
| `ios/Paso/` | Swift bridge (`PasoNativeModules.swift/.m`). |
| `web/` | Static landing and privacy policy (no build). Published via `vercel.json` / `wrangler.toml`. |
| `store/` | Play Store listing, graphics, and R8 `mapping-<version>.txt` per release. |

### Layer rules

- `domain` is pure and deterministic: no React, React Native, stores, native
  modules, or `Date.now()`. Time comes from a `Clock`.
- Business rules live in `domain`, not in screens, hooks, or Kotlin. When the
  native side must enforce a rule while JS is not running (lock policy,
  schedules), JS computes it and syncs a serialized policy to native; native
  applies it and fails safe if the policy is missing or corrupt.
- Screens and components never call `NativeModules` or MMKV directly; they go
  through hooks, stores, and application functions.
- Keep one source of truth per kind of state (sensor counter, daily activity,
  credit ledger, lock policy), as recorded in
  `docs/DECISIONES-PUBLICACION-ANDROID.md`.

### State and persistence

- Use Zustand for app state and the existing `persistence.ts` helpers for
  storage. Add new keys to `storageKeys`; do not create parallel storage.
- Persisted data must survive app updates: when a stored shape changes, load
  old data safely (defaults or migration) and cover it with a test.

### Native code (Android)

- Kotlin under `com.saludapp`; expose new methods through the existing
  `Paso*Module` classes and type them in `src/infrastructure/native/modules.ts`.
- Unlock sessions and pauses use `SystemClock.elapsedRealtime()`, never the
  wall clock, so changing the system time cannot extend them.
- Do not add permissions, a foreground service, `isAccessibilityTool="true"`,
  `canRetrieveWindowContent="true"`, `QUERY_ALL_PACKAGES`, Device Owner, or
  private APIs without an approved spec that covers the Play policy impact.
- Native UI (lock overlay, `LockActivity`) must match the JS palette through
  `ui/PasoTheme.kt`.

### UI, copy, and theming

- All user-facing text goes through `t()`/`useT()` with keys in
  `src/i18n/locales/es.ts`; no hardcoded strings in components.
- Use `useTheme()` colors, `fonts`, and spacing from `src/theme.ts`; no
  hardcoded hex values in screens. Add reusable values to the theme.
- Define loading, empty, error, and permission-missing states where the spec
  requires them. Respect safe areas and dynamic text size.

### Errors and async

- Handle expected native failures (permission denied, sensor unavailable,
  billing unavailable) and reflect them in state; do not swallow errors
  silently or fake success.
- Keep heavy work off the JS thread's critical paths; avoid polling loops when
  a native event or alarm exists.

### Tests

- Jest tests live next to the code in `__tests__/` folders
  (`src/<layer>/__tests__/*.test.ts`) plus `__tests__/App.test.tsx`.
- Test domain and application logic with `MutableClock` and the in-memory
  store. Native modules and libraries are mocked in `jest.setup.js`.
- Test names describe behavior and are written in Spanish, matching existing
  tests.

### Releases

- Bump `versionCode` and `versionName` in `android/app/build.gradle` and
  `version` in `package.json` together.
- After `bundleRelease`, keep R8's mapping file as `store/mapping-<version>.txt`.
- Never commit `android/keystore.properties`, keystores other than the debug
  one, or `.env`.

## Completion report

Summarize the implemented behavior, the affected feature documents, and the
validation results. Link acceptance criteria to evidence in `TASKS.md`.
Clearly identify anything incomplete or unverified (especially physical-device
checks); do not present a test name, an unexecuted command, or "should work"
as proof of success.

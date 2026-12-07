# Rollcall design system

Rollcall is a working tool (Impeccable's "Operate" mode): HR staff, accounts and heads of department use it every day,
so clarity and speed come first. The look follows Apple's apps: a translucent sidebar, a large page title that moves
into the top bar as you scroll, soft white cards on a cool grey ground, sheets that slide in from the right.
All tokens live at the top of `src/styles.css`.

## Colour
- Text: `--fg` (primary), `--fg-2` (secondary), `--fg-3` (tertiary, captions). `--fg-3` is #6a6a6f light / #98989d dark,
  which keeps 4.5:1 contrast on every surface. Don't lighten it.
- Accent `--accent` for fills (primary buttons, the selected nav item). For **text** on a tinted accent background, use
  `--accent-ink`. Plain `--accent` text on `--accent-soft` fails contrast.
- State pairs: `.bg-g / .bg-o / .bg-r / .bg-p / .bg-t / .bg-b / .bg-n` set background and text together. Use them for pills
  and badges instead of new colours.
- Avatars are `hsl(<hue from name> 45% 32%)`, dark enough for white initials.
- Dark mode redefines every token under `prefers-color-scheme: dark` and `[data-theme="dark"]`. Never hard-code a colour in
  a view.

## Type
- System font stack (SF Pro on Apple devices). Body 14px. Large titles 30px/700 with -0.022em tracking.
- Nothing functional below 11px. Table headers 12px.
- Headings go h1 (page) → h2 (card or section). Don't skip levels.
- Paragraphs use `text-wrap: pretty`, headings `balance`. Join "number + word" pairs with `&nbsp;` where a break would
  strand one word.

## Motion
From Emil Kowalski's rules: motion has to earn its place, and anything people do dozens of times a day stays quiet.
- Curves: `--ease-out` cubic-bezier(0.23, 1, 0.32, 1) for UI; `--ease-drawer` cubic-bezier(0.32, 0.72, 0, 1) for sheets
  and the mobile sidebar. No ease-in.
- Durations: button press 60–140ms, small state changes ≤220ms, sheets open in 360ms and close in 240ms (exits are
  faster than entrances).
- A screen's content rises in once (280ms, a 30–100ms stagger) **only when you change screens**. A re-render after a save
  doesn't animate.
- List transitions name exact properties, never `transition: all`.
- Hover styles sit inside `@media (hover: hover) and (pointer: fine)` so phones don't keep rows highlighted.
- Reduced motion: no movement. Content and toasts cross-fade, and the sheet fades instead of sliding.
- Reduced transparency: the sidebar, top bar and sign-in card become solid. Increased contrast: borders replace shadows.

## Chrome
- The top bar is see-through at the top of a page. Its divider appears only once content scrolls under it.
- Pages with a large title hide the bar's small title until the large one scrolls away (desktop).
- Wide tables fade at whichever edge has more to show. The first column stays fixed.
- Browser surfaces follow the palette: text selection, caret, `accent-color`, thin scrollbars, placeholder colour.

## Effects
- Animated gradients (ShaderGradient) only on the sign-in screen and the dashboard welcome band. The band renders the
  gradient at a 2.2:1 ratio and crops it, so the 3D plane never shows its edge.
- The liquid-glass card and liquid-metal logo appear on sign-in only. Glass is a specific effect, not decoration.
  Don't add it elsewhere.

## Checks before shipping UI
```bash
.claude/skills/impeccable/scripts/impeccable detect "file://$PWD/dist/index.html#<view>" --viewport 1280x800
.claude/skills/impeccable/scripts/impeccable detect "file://$PWD/dist/index.html#<view>" --viewport 390x844
npm run test:smoke
```
Known, intentional detector notes: cards inside the Staff App phone preview (it is a device mock-up), and wide tables
that scroll sideways on phones.

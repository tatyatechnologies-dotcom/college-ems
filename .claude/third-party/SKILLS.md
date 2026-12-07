# Claude Code skills in this repo

`.claude/skills/` holds skills that Claude Code loads when working on Rollcall.

| Source | Licence | Commit | What's installed |
| --- | --- | --- | --- |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT (`emilkowalski-skills.LICENSE`) | f2a50de | All 21: animate, animate-expo, animation-performance, animation-vocabulary, apple-design, ask-emil, ask-sonner, break-ui, choreograph, emil-design-eng, find-animation-opportunities, fix-layout-shift, gestures, improve-animations, learn-taste, mobile-native, pick-ui-library, prototype, remove-animations, review-animations, write-swift |
| [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0 (`impeccable.LICENSE`, `impeccable.NOTICE.md`) | d94baf8 | `impeccable` skill (v4.13.1) and its 5 review agents in `.claude/agents/` |
| [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill) | MIT (`taste-skill.LICENSE`) | 952435f | `design-taste-frontend` (tasteskill 2.5.1). Built for marketing and company websites; use it for a Rollcall landing page, not the app screens |
| [affaan-m/ECC](https://github.com/affaan-m/ECC/tree/main/skills) | MIT (`ECC.LICENSE`) | 4adeee6 | 14 of 328, picked for this codebase: accessibility, api-design, backend-patterns, browser-qa, database-migrations, design-system, e2e-testing, error-handling, frontend-a11y, liquid-glass-design, make-interfaces-feel-better, security-scan, verification-loop, web-perimeter-owasp-2025-audit |

ECC's other skills are for stacks Rollcall doesn't use (Django, Rails, Kotlin, Flutter and so on), so they aren't copied. Skills from either set can be added later by copying a folder from the source repo into `.claude/skills/`.

Try them in Claude Code with `/impeccable audit`, `/impeccable polish`, `/apple-design`, `/review-animations`, `/break-ui`, `/accessibility` or `/security-scan`.

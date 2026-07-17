# Vibe Deck

A lightweight, **local, Git-backed slide editor** for the Vibe Coding workshop.

The deck it opens with *is* the workshop — and this app is the product you build
during it. There are no accounts, no cloud, no database. **Git is the
collaboration layer.**

---

## Quick start

One documented command:

```bash
npm install && npm run dev
```

Then open the URL Vite prints (default: <http://localhost:5173>). The complete
17-slide workshop deck loads automatically.

> Requires Node 18+.

---

## What you can do

- **Slides** — view thumbnails, select, move with arrow keys, add, duplicate,
  delete, and drag to reorder.
- **Text** — double-click to edit content, drag to move, resize the bounding
  box, duplicate, delete. Formatting is limited to design-system **styles**
  (Display, Heading, Subheading, Body, Caption, Label, Code, Quote) — you pick a
  style, not arbitrary fonts/sizes/colours.
- **Images** — insert from the project or upload one, replace, drag, resize
  (aspect ratio locked by default), switch between **cover** and **contain**,
  duplicate, delete.
- **Present** — press **Present** (or `F` / `P`) for fullscreen 16:9, navigate
  with arrow keys / space, exit with `Esc`.
- **Save** — press **Save** (or `Cmd/Ctrl+S`) to write changed slides back to
  files in the repo.

### Keyboard shortcuts

| Action | Shortcut |
| --- | --- |
| Save changed slides | `Cmd/Ctrl + S` |
| Undo / Redo | `Cmd/Ctrl + Z` / `Cmd/Ctrl + Shift + Z` |
| Duplicate selected element | `Cmd/Ctrl + D` |
| Delete selected element | `Backspace` / `Delete` |
| Nudge selected element | Arrow keys (`Shift` = 10px) |
| Change slide (nothing selected) | Arrow keys |
| Present | `F` / `P` |
| Exit editing / deselect | `Esc` |

---

## How the deck is stored

The presentation is plain files in the repository — **one file per slide**, which
is the single most important decision for clean collaboration:

```
src/presentation/
├── manifest.json        # deck title + slide order
├── theme.ts             # the constrained design system (tokens & text styles)
├── assets/              # images (svg/png/jpg/…)
└── slides/
    ├── 01-opening.json
    ├── 02-vibe-coding.json
    └── …                # one JSON file per slide
```

- `manifest.json` controls **order**. Reordering slides in the editor only
  changes this file.
- Each slide file holds only that slide's content, so two people editing
  **different** slides never touch the same file.

### Saving = writing files

A normal browser page can't rewrite repository files, so the Vite dev server
exposes a tiny local API (`src/server/saveSlide.ts`). Pressing **Save**:

```
edit slide → editor state → POST /api/slides/:id → local API writes the file → git sees the change
```

The app **never** commits or pushes for you. That stays manual and visible — it's
the point of the workshop.

---

## The Git collaboration workflow

Instead of a real-time multiplayer editor, everyone collaborates through Git.
Work on a **scoped branch** — one slide or one feature at a time. This mirrors
the workshop lesson: give the AI a small ticket, not the whole app.

```bash
# 1. Clone the repo
git clone <repo-url>
cd vibeslides

# 2. Create a scoped branch
git checkout -b slide/design-tokens
#   or: feature/resize-images
#   or: fix/presentation-keyboard-navigation

# 3. Run the editor
npm install && npm run dev

# 4. Edit one or more slides, then press Save in the editor

# 5. Review your changes — you should see individual slide files change
git status
git diff

# 6. Commit and push the branch
git add src/presentation/
git commit -m "Rework the design-tokens slide"
git push -u origin slide/design-tokens

# 7. Open a pull request, get it reviewed, and merge

# 8. Pull the updated deck to see everyone's changes
git checkout main
git pull
```

### Suggested branch model

```
main
├── slide/design-systems
├── slide/mcp
├── slide/prototyping
└── feature/image-resizing
```

One branch per feature or slide group keeps pull requests small and reviewable,
and the commit history becomes a record of the design and implementation process.

---

## Tech stack

React · TypeScript · Vite · Tailwind CSS · Zustand · react-rnd · dnd-kit.

Vite (not Next.js) because this only runs locally, needs no server rendering,
stays small, and is easy for workshop participants to set up.

### Project structure

```
src/
├── components/     # EditorCanvas, SlideElement, TextElement, ImageElement,
│                   # SlideNavigator, Inspector, Toolbar, PresentationMode
├── editor/         # store.ts (Zustand), history.ts (undo/redo), selection.ts, api.ts
├── presentation/   # manifest.json, theme.ts, slides/, assets/, loader
├── server/         # saveSlide.ts (local file-writing API, a Vite plugin)
└── App.tsx
```

---

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the editor with the local save API |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | Type-check only |

> The save API only runs under `npm run dev`. A production build is a read-only
> viewer of whatever is committed.

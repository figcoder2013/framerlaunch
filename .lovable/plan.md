

## Plan: Add CreatorAboutMe section to Creator page

### Changes (2 files)

**1. New file: `src/components/creator/CreatorAboutMe.tsx`**
- Create the component with 4 fact cards (7+, 30+, 3, 100%), two bio paragraphs, and centered kicker/H2
- Uses existing wiz tokens and fl- CSS classes

**2. Update: `src/pages/CreatorPage.tsx`**
- Import `CreatorAboutMe`
- Remove `CreatorFigCoder` import (no longer used)
- Reorder sections: Hero → AboutMe → Perspective → BusinessModel → Focus → NextStep → Footer

No other files modified.


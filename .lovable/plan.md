

## Add PDF download to "Free Resume" CTA

### Overview
Copy the uploaded PDF into the project's `public/` folder and update the "Free Resume" button's `href` to point to it.

### Steps

1. **Copy PDF to project**: Copy `user-uploads://Menadzerski_Ugovor.pdf` → `public/Menadzerski_Ugovor.pdf`

2. **Update `src/components/creator/CreatorHero.tsx` (line ~120)**:
   - Change `href="/cv-placeholder.pdf"` to `href="/Menadzerski_Ugovor.pdf"`
   - The `download` attribute is already present, so clicking will trigger a download automatically

One file copy + one line change.




## Zamjena PDF fajla za "Free Resume" CTA

### Promjene

1. **Kopirati** `user-uploads://Zeljko_Djurdjevic.pdf` → `public/Zeljko_Djurdjevic.pdf`

2. **`src/components/creator/CreatorHero.tsx` (linija ~120)** — zamijeniti:
   ```
   href="/Menadzerski_Ugovor.pdf"
   ```
   sa:
   ```
   href="/Zeljko_Djurdjevic.pdf"
   ```

3. **Opcionalno**: obrisati stari `public/Menadzerski_Ugovor.pdf` ako više nije potreban

Dvije promjene, nula rizika.


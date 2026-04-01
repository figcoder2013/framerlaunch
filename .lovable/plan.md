

## Fix: "Free Resume" CTA downloaduje pogrešan fajl

### Problem
Na liniji 109 u `CreatorHero.tsx`, `href` je `/cv-placeholder.pdf` — taj fajl ne postoji u `public/`. Browser dobija 404 HTML odgovor i downloaduje ga kao `.txt`. Stvarni PDF je `public/Menadzerski_Ugovor.pdf`.

### Promjena

**Fajl: `src/components/creator/CreatorHero.tsx` (linija 109)**

Zamijeniti:
```
href="/cv-placeholder.pdf"
```
sa:
```
href="/Menadzerski_Ugovor.pdf"
```

Jedna linija, nula rizika.


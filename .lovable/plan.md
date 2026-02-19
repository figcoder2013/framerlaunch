
## Ukloni animiranu pozadinu, zamijeni sa crnom bojom

### Sta se mijenja

Samo **jedan file**: `src/components/HeroSection.tsx`

#### 1. Ukloni `<HeroBackground />` komponentu i njen import

Linija 2 (`import HeroBackground from "./HeroBackground"`) i linija 7 (`<HeroBackground />`) se brisu.

#### 2. Dodaj crnu pozadinu direktno na `<section>`

Dodat `bg-black` na postojeci `className` u `<section>` tagu.

### Prije / Poslije

Prije:
```
<section className="relative overflow-hidden min-h-screen ...">
  <HeroBackground />
  <div className="relative z-10">
```

Poslije:
```
<section className="relative overflow-hidden min-h-screen bg-black ...">
  <div className="relative z-10">
```

### Sta se NE mijenja

- `HeroBackground.tsx` fajl ostaje u projektu (ne brise se)
- Sav sadrzaj Hero sekcije (h1, h2, forma, paragraph) -- netaknuto
- Sve ostale komponente i stranice -- netaknuto
- Nikakva logika, routing, edge funkcije -- netaknuto

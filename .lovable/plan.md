

## "Built with" alati — vertikalni layout na tabletu

### Problem
Na tablet veličini (768px–1023px), Figma i Lovable.dev sa logom su u jednom redu horizontalno. Korisnik želi da budu jedno ispod drugog samo na tabletu — desktop i mobile ostaju nepromijenjeni.

### Promjena

**Fajl: `src/pages/WeddiSnapPage.tsx` (linija 155)**

Zamijeniti:
```tsx
<div className="mt-1.5 flex items-center gap-2">
```
sa:
```tsx
<div className="mt-1.5 flex items-center gap-2 md:flex-col md:items-start md:gap-1.5 lg:flex-row lg:items-center lg:gap-2">
```

I sakriti vertikalni separator na tabletu (linija 160):
```tsx
<span className="inline-block w-px h-3 flex-shrink-0 md:hidden lg:inline-block" style={{ background: "var(--wiz-divider)" }} />
```

- `md:flex-col` — na tabletu (≥768px) stavlja elemente vertikalno
- `lg:flex-row` — na desktopu (≥1024px) vraća ih horizontalno
- Separator se skriva na tabletu jer nema smisla između vertikalnih elemenata

Jedna promjena, dva reda.


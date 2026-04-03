
## CustomTools feature lista — mobile promjene

### Promjene (samo mobile, desktop/tablet ostaju isti)

**Fajl: `src/components/CustomTools.tsx`**

**1. Poravnanje div-a sa tekstom iznad (linija 98)**

Dodati `self-start md:self-auto` na container div — na mobileu se poravnava lijevo sa tekstom, na md+ ostaje kao sad.

**2. Sakriti tačke-separatore na mobileu (linija 107)**

Dodati `hidden md:inline` na separator span sa `·` — tačke se vide samo na tabletu i desktopu.

### Kod

Linija 98:
```tsx
<div className="mt-8 flex-nowrap gap-x-2 md:gap-x-4 text-left flex-col flex items-start justify-center self-start md:self-auto">
```

Linija 107:
```tsx
{index < features.length - 1 && <span className="hidden md:inline" style={{ color: "hsl(var(--primary))", opacity: 0.7 }}>·</span>}
```

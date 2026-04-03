

## Poravnanje H2 teksta lijevo samo na mobileu

### Promjena

**Fajl: `src/components/CustomTools.tsx` (linija 85)**

Dodati `text-left md:text-center` na `<h2>` element:

```tsx
<h2
  className="text-left md:text-center text-4xl md:text-5xl lg:text-[56px] font-semibold tracking-[-0.03em] leading-[1.1]"
  style={h2Style}
>
```

Trenutno H2 nema eksplicitnu text-align klasu, ali je centriran jer je roditelj `flex flex-col items-center`. Dodavanje `text-left` na mobileu će poravnati tekst lijevo unutar svog bloka, dok `md:text-center` zadržava centriranje na tabletu i desktopu.


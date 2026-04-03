

## Promjene na "Creator of FigCoder" sekciji — mobile responsive

### Promjene u `src/components/CustomTools.tsx`

**1. Features tekst — kickerStyle umjesto featureColor**
- Na features span-ovima primijeniti `kickerStyle` umjesto `{ color: featureColor }` — isti gradient kao "Creator of FigCoder" kicker.

**2. Features layout — vertikalno na mobileu**
- Kontejner (linija 98): dodati `flex-col items-start md:flex-row md:items-center md:flex-nowrap` umjesto `flex-nowrap items-center justify-center`
- Na mobileu: kolona, lijevo poravnanje. Na tabletu/desktopu: red, centrirano.

**3. Features div širina — ista kao H2 na mobileu**
- Dodati `w-full md:w-auto` na features kontejner, tako da na mobileu zauzima punu širinu roditelja (isto kao H2).

**4. Tačkice (separator) — sakriti na mobileu**
- Na span separator (linija 107): dodati `className="hidden md:inline"` da se `·` ne vidi na mobileu.

**5. Paragraf tekst — lijevo poravnanje na mobileu**
- Na `<p>` (linija 91): dodati `text-left md:text-center`.

### Kod

```tsx
{/* Features kontejner */}
<div className="mt-8 flex flex-col items-start gap-y-1 md:flex-row md:flex-nowrap md:items-center md:justify-center md:gap-x-4 w-full md:w-auto">
  {features.map((feature, index) => (
    <div key={feature} className="flex items-center gap-2 md:gap-4">
      <span
        className="text-[13px] md:text-[15px] leading-[24px] font-medium whitespace-nowrap"
        style={kickerStyle}
      >
        {feature}
      </span>
      {index < features.length - 1 && (
        <span className="hidden md:inline" style={{ color: "hsl(var(--primary))", opacity: 0.7 }}>·</span>
      )}
    </div>
  ))}
</div>

{/* Paragraf */}
<p className="mt-6 text-left md:text-center text-[16px] md:text-[17px] leading-[28px] max-w-[580px]" style={{ color: pColor }}>
```

5 promjena, jedan fajl.


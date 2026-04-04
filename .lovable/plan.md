

## Fix: Email link pozicija u Contact sekcijama

### Problem
Link `hello@figcoder.com` je postavljen kao sibling `<ul>` elementa unutar grid-a, što ga čini trećom grid kolonom i pomjera formu ispod. Treba biti unutar istog div-a kao `<ul>`, ispod liste.

### Promjene u 2 fajla

**1. `src/components/ContactSection.tsx` (linije 143-160)**
- Umotati `<ul>` i `<a>` u zajednički `<div>` tako da ostanu u istoj grid ćeliji:

```tsx
<div>
  <ul className="flex flex-col gap-4 pt-2">
    {infoPoints.map(...)}
  </ul>
  <a href="mailto:hello@figcoder.com" className="mt-4 inline-block text-[15px] leading-[24px] font-medium underline" style={{ color: "hsl(var(--primary))" }}>
    hello@figcoder.com
  </a>
</div>
```

**2. `src/components/ai-tools/AIToolsContact.tsx` (linije 137-154)**
- Ista promjena — umotati `<ul>` i `<a>` u `<div>`.


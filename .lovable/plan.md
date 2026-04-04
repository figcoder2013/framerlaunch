

## Dodavanje email linka u Contact sekcije

### Promjene u 2 fajla

**1. `src/components/ContactSection.tsx`**
- Ispod `<ul>` sa 3 info pointa dodati `mailto:` link:
```tsx
<a href="mailto:hello@figcoder.com" className="mt-4 inline-block text-[15px] leading-[24px] font-medium underline" style={{ color: "hsl(var(--primary))" }}>
  hello@figcoder.com
</a>
```

**2. `src/components/ai-tools/AIToolsContact.tsx`**
- Isti link na istom mjestu (ispod `<ul>` sa info pointima).

`mailto:` link automatski otvara default email klijent korisnika sa popunjenim "To" poljem (hello@figcoder.com).


## Dodavanje mailto linka u Contact sekcije

### Cilj
Dodati funkcionalan `mailto:hello@figcoder.com` link ispod liste info pointova u lijevom div-u za obje Contact sekcije na projektu.

### Promjene

**1. `src/components/ContactSection.tsx`**
- Nakon zatvarajućeg `</ul>` taga (linija 157) dodati `mailto:` link:
```tsx
<a
  href="mailto:hello@figcoder.com"
  className="mt-4 inline-block text-[15px] leading-[24px] font-medium underline"
  style={{ color: "hsl(var(--primary))" }}
>
  hello@figcoder.com
</a>
```

**2. `src/components/ai-tools/AIToolsContact.tsx`**
- Na istom mjestu — nakon `</ul>` (linija 151) — dodati identičan mailto link s istim stilom.

### Stil
- Primarna plava boja (`hsl(var(--primary))`)
- Podvučen (`underline`)
- `mt-4` za razmak od liste
- Veličina teksta usklađena s info pointovima (`text-[15px] leading-[24px]`)

### Funkcionalnost
- `mailto:` protokol automatski otvara default email klijent korisnika
- "To" polje je već popunjeno s `hello@figcoder.com`
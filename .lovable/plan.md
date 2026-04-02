

## Fix: "Contact Us" CTA scroll na Contact sekciju

### Problem
Tri kartice u Services sekciji imaju CTA "Contact Us" koji scrolluje do `#hero-form` — elementa u Hero sekciji. Treba scrollovati do Contact sekcije (`#contact`).

### Promjena

**Fajl: `src/components/Services.tsx` (linija 69-71)**

Zamijeniti:
```js
const scrollToForm = () => {
  const element = document.getElementById("hero-form");
  element?.scrollIntoView({ behavior: "smooth" });
};
```
sa:
```js
const scrollToContact = () => {
  const element = document.getElementById("contact");
  element?.scrollIntoView({ behavior: "smooth" });
};
```

I ažurirati `onClick={scrollToForm}` → `onClick={scrollToContact}` na tri primarne kartice (linija ~160).

AI Custom Tools kartica ostaje nepromijenjena.


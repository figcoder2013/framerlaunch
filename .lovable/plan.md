

## Dodavanje mailto linka u Footer

### Promjena u `src/components/Footer.tsx`

Ispod `div`-a sa social ikonama (linija ~93), dodati mailto link:

```tsx
<a
  href="mailto:hello@figcoder.com"
  className="mt-4 inline-block text-[14px] font-medium"
  style={{ color: "hsl(var(--primary))" }}
>
  hello@figcoder.com
</a>
```

Jedna promjena, jedan fajl.

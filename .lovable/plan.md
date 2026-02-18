
## Sakrij "Go to Form" dugme na mobilnom

### Promjena

**File: `src/components/FloatingButton.tsx`** -- jedna linija

Dodati `hidden md:block` na `className` dugmeta:

- `hidden` -- sakriva element na svim veličinama (default: mobile)
- `md:block` -- prikazuje ga od 768px naviše (tablet + desktop)

### Prije / Poslije

Trenutno:
```
className="fixed bottom-6 right-6 z-40 px-6 py-3 rounded-full ..."
```

Novo:
```
className="hidden md:block fixed bottom-6 right-6 z-40 px-6 py-3 rounded-full ..."
```

### Rezultat

| Ekran | Vidljivost |
|---|---|
| Mobile (< 768px) | Sakriven |
| Tablet (≥ 768px) | Vidljiv |
| Desktop (≥ 1024px) | Vidljiv |

Nema promjena u logici, samo vizuelno skrivanje putem Tailwind breakpoint klase.

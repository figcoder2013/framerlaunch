

## Brisanje favicon.ico i korištenje favicon.svg

### Problem
U `public/` folderu postoje oba fajla — `favicon.ico` i `favicon.svg`. Browseri automatski traže `/favicon.ico`, što znači da će `.ico` uvijek imati prioritet nad `.svg`.

### Promjene

1. **Obrisati** `public/favicon.ico`

2. **Ažurirati `index.html`** — zamijeniti postojeći `<link rel="icon">` koji referencira `.ico`:
   ```html
   <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
   ```

Nula rizika — `favicon.svg` već postoji u projektu.


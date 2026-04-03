

## Poravnanje teksta lijevo samo na mobileu

### Problem
Linija 391 ima konfliktirajuće klase: `text-center` i `text-left` obje na base nivou. Treba očistiti i pravilno postaviti responsive klase.

### Promjena

**Fajl: `src/pages/WeddiSnapPage.tsx` (linija 391)**

Zamijeniti:
```
text-center text-[16px] md:text-[17px] leading-[28px] text-left md:text-center
```
sa:
```
text-left md:text-center text-[16px] md:text-[17px] leading-[28px]
```

Uklanja dupli `text-center` na base nivou. Rezultat: `text-left` na mobileu, `md:text-center` na tabletu i desktopu.


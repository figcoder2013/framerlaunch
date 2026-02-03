

## Ažuriranje Hardkodiranih URL-ova

### Pregled
Potrebno je ažurirati 2 Edge funkcije koje imaju hardkodirane reference na stari domen `framerlaunch.lovable.app`. Ove vrijednosti služe kao fallback u slučaju da environment varijable nisu postavljene.

---

### Promjene

#### 1. verify-email/index.ts
**Lokacija:** Linija 61  
**Trenutno:**
```typescript
const FALLBACK_URL = "https://framerlaunch.lovable.app";
```
**Novo:**
```typescript
const FALLBACK_URL = "https://www.framerlaunch.com";
```

#### 2. notify-contact/index.ts  
**Lokacija:** Linija 103  
**Trenutno:**
```typescript
const planLink = `https://framerlaunch.lovable.app/plan?lead=${contact.lead_id}`;
```
**Novo:**
```typescript
const planLink = `https://www.framerlaunch.com/plan?lead=${contact.lead_id}`;
```

---

### Šta je već dobro konfigurisano

- **FRONTEND_URL i APP_URL secrets** - Već si ih ažurirao na `https://www.framerlaunch.com`
- **DNS zapisi** - A record za `www` postavljen na `185.158.133.1`
- **Email adrese** - `hello@framerlaunch.com` je već ispravan
- **Frontend routing** - Koristi relativne putanje, automatski radi na bilo kojem domenu

---

### Tehnički detalji

Obje Edge funkcije koriste environment varijable kao primarni izvor URL-a:
- `verify-email` koristi `FRONTEND_URL` → fallback na `APP_URL` → fallback na hardkodiranu vrijednost
- `notify-contact` ima hardkodiran link za admin notifikacije

Ažuriranje ovih fallback vrijednosti osigurava da čak i ako dođe do problema sa secrets, redirecti će raditi ispravno.

---

### Nakon implementacije

1. Edge funkcije će se automatski deploy-ati
2. Preporučujem testiranje email verifikacije end-to-end:
   - Popuni wizard formu
   - Unesi email na /preview stranici
   - Provjeri da verifikacioni link vodi na www.framerlaunch.com


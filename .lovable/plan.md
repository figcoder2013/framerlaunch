
## Kreiranje Privacy Policy i Terms of Use Stranica

### Pregled
Kreirat ću dvije nove pravne stranice za FramerLaunch sa odgovarajućim sadržajem prilagođenim vašem poslovanju. Stranice će imati konzistentan dizajn sa ostatkom sajta i biti dostupne putem Footer linkova.

---

### Novi fajlovi

#### 1. src/pages/PrivacyPolicy.tsx
Nova stranica sa Privacy Policy sadržajem koji pokriva:
- Koje podatke prikupljamo (ime, email, poslovne informacije iz wizard forme)
- Kako koristimo podatke (generisanje web plana, email komunikacija)
- Čuvanje podataka i sigurnost
- Prava korisnika (GDPR usklađenost)
- Kontakt informacije (hello@framerlaunch.com)

#### 2. src/pages/TermsOfUse.tsx
Nova stranica sa Terms of Use sadržajem koji pokriva:
- Opis usluge (besplatni web plan)
- Prihvatljivo korištenje
- Intelektualna svojina
- Ograničenje odgovornosti
- Izmjene uslova
- Kontakt informacije

---

### Izmjene postojećih fajlova

#### 3. src/App.tsx
Dodavanje novih ruta:
```typescript
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfUse from "./pages/TermsOfUse";

// Nove rute:
<Route path="/privacy-policy" element={<PrivacyPolicy />} />
<Route path="/terms-of-use" element={<TermsOfUse />} />
```

#### 4. src/components/Footer.tsx
Ažuriranje legalLinks array-a sa stvarnim putanjama i korištenje React Router Link komponente:
```typescript
import { Link } from "react-router-dom";

const legalLinks = [
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Terms of Use", href: "/terms-of-use" },
];
```
- Uklanjam Refund Policy i Cookie Policy jer trenutno nisu potrebni
- Zamjena `<a>` taga sa React Router `<Link>` komponentom za pravilnu navigaciju

---

### Dizajn stranica

Obje stranice će imati:
- Navbar na vrhu (konzistentnost sa ostatkom sajta)
- Footer na dnu
- Čist, čitljiv layout sa:
  - Naslov stranice
  - Datum posljednjeg ažuriranja
  - Sekcije sa podnaslovima
  - Kontakt email na kraju
- Responsive dizajn (mobile-friendly)

---

### Sadržaj Privacy Policy

1. **Uvod** - Ko smo mi, šta radimo
2. **Podaci koje prikupljamo** - Ime, email, ime kompanije, industrija, ciljevi web stranice
3. **Kako koristimo podatke** - Generisanje personalizovanog web plana, email komunikacija
4. **Čuvanje podataka** - Podaci se čuvaju sigurno, pristup samo ovlaštenim osobama
5. **Vaša prava** - Pristup, ispravka, brisanje podataka (GDPR)
6. **Cookies i localStorage** - Trenutno koristimo samo localStorage za sesiju
7. **Kontakt** - hello@framerlaunch.com

---

### Sadržaj Terms of Use

1. **Prihvatanje uslova** - Korištenjem sajta prihvatate uslove
2. **Opis usluge** - Besplatni alat za generisanje web plana
3. **Korištenje usluge** - Prihvatljivo korištenje, zabrane
4. **Intelektualna svojina** - FramerLaunch brend, generisani planovi
5. **Ograničenje odgovornosti** - Usluga "as is", bez garancija
6. **Izmjene** - Pravo na izmjenu uslova
7. **Kontakt** - hello@framerlaunch.com

---

### Tehnički detalji

- Stranice koriste iste UI komponente (Navbar, Footer)
- Tailwind CSS za stilizaciju (konzistentno sa projektom)
- React Router za navigaciju (bez page reload-a)
- Scroll to top pri učitavanju stranice

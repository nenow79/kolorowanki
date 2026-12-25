# Plamka

Lokalny prototyp gry po numerach. Testowany z Node.js 24 i npm na Linuksie.

## Pierwsze uruchomienie

W katalogu projektu utwórz plik `.env` według `.env.example`. Wpisz własne hasło w cudzysłowie w polu `ADMIN_PASSWORD` (minimum 12 znaków). Przy starcie serwer zapisuje skrót Argon2id w SQLite. Po zmianie hasła uruchom serwer ponownie. Zmienna ustawiona w środowisku systemowym ma pierwszeństwo przed plikiem. Po usunięciu zmiennej obowiązuje ostatnie hasło zapisane w bazie.

```bash
npm ci
npm run build
npm start
```

Otwórz [panel](http://127.0.0.1:3000/admin). Wybierz obraz, tryb, limit 32 albo 64 i wielkość pola. Kliknij „Generuj”, sprawdź wynik w „Zagraj próbnie” i wybierz „Publikuj”. Gra w [galerii](http://127.0.0.1:3000) automatycznie zapisuje postęp w IndexedDB. Używaj tego samego adresu i profilu przeglądarki.

## Próbki

`npm run samples` buduje interfejs i odtwarza siedem lokalnych prób z katalogu Samples. Otwórz plik porownanie/index.html w przeglądarce. Gry próbne działają bez serwera i bez zapisu. Limity oznaczają maksymalną liczbę kolorów. Scalanie usuwa część odcieni. Przy limicie 64 na zdjęciu plenerowym warto spróbować średnich pól.

## Testy

- `npm test` sprawdza regiony i mapy dla obu limitów. Potrzebny jest Samples/anime.webp.
- `npx playwright install chromium` instaluje przeglądarkę do testów. Można też wskazać istniejący plik wykonywalny zmienną CHROME.
- `npm run smoke` po zbudowaniu interfejsu uruchamia test w osobnej bazie, na porcie 3118. Opcja DEMO=1 dodaje test po wygenerowaniu próbek.

## Ograniczenia

Lokalny serwer nasłuchuje na 127.0.0.1 i porcie 3000. Podczas pracy używaj jednego procesu serwera na katalog danych. Zmiany interfejsu wymagają npm run build. Prywatne pliki, wersje, bufor filtra i baza SQLite znajdują się w data/. Kopiuj ten katalog przy zatrzymanym serwerze. Nie udostępniaj publicznie data/, Samples/ ani porownanie/. Prototyp nie ma automatycznej retencji danych i kopii zapasowych. Wdrożenie publiczne wymaga jeszcze m.in. HTTPS, ustawienia HTTPS=1 dla ciasteczka i testów na urządzeniach mobilnych.

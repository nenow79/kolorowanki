# Kolorowanki po numerach

Wersja 1.1 · zakres pierwszego wydania · aplikacja internetowa na komputer i telefon · interfejs polski

Administrator tworzy kolorowankę ze zdjęcia lub gotowej ilustracji, sprawdza wynik i publikuje planszę. Gracz odtwarza zatwierdzoną ilustrację pole po polu, korzystając z ponumerowanej palety.

## Uzgodniony zakres

- Gracz wypełnia nieregularne pola biegnące wzdłuż konturów ilustracji. Każde pole wymaga osobnego kliknięcia lub dotknięcia.
- Pierwsza wersja używa lokalnego filtra malarskiego na serwerze aplikacji. Zdjęcia nie trafiają do zewnętrznej usługi AI.
- Administrator reguluje parametry i ponownie generuje planszę. Ręczna edycja pojedynczych pól pozostaje poza pierwszą wersją.
- Galeria jest publiczna. Tylko administrator loguje się do panelu.

## Od obrazu do publikacji

1. **Wgranie obrazu.** Administrator tworzy szkic, nadaje tytuł i wybiera statyczny obraz JPEG, PNG lub WebP. Aplikacja uwzględnia orientację obrazu i zachowuje proporcje. Jeśli nie potrafi odczytać pliku, podaje przyczynę i pozwala wybrać inny. Dla pliku wieloklatkowego wyświetla „Wybierz pojedynczą klatkę i zapisz ją jako JPEG, PNG lub WebP”.
2. **Wybór trybu.** W domyślnym trybie „Zdjęcie” filtr upraszcza faktury, zachowując główne kształty i krawędzie. Administrator porównuje wynik ze źródłem i reguluje siłę efektu. W trybie „Ilustracja” aplikacja pomija filtr malarski i ukrywa regulację jego siły. Oba tryby obsługują wszystkie trzy formaty. Zmiana trybu nie wymaga ponownego przesłania pliku.
3. **Paleta.** Administrator wybiera limit 32 lub 64 kolorów. Generator grupuje podobne odcienie malowanej ilustracji i przypisuje każdemu fragmentowi jeden kolor z wynikowej palety.
4. **Pola.** Każdy połączony obszar jednego koloru tworzy osobne pole. Fragmenty stykające się wyłącznie narożnikami są osobne. Ustawienie minimalnej wielkości pola pozwala ograniczyć drobne detale. Generator scala zbyt małe fragmenty z sąsiadem o najbardziej zbliżonym kolorze i ponownie wyznacza pola.
5. **Numeracja.** Każdy wykorzystany kolor otrzymuje jeden kolejny numer od 1. Dwa rozdzielone niebieskie fragmenty nieba mają ten sam numer i różne identyfikatory pól. Numer umieszczamy wewnątrz pola, również dla kształtów wklęsłych i pól z otworami.
6. **Kontrola.** Administrator widzi liczbę pól i kolorów, gotowy obraz po ograniczeniu palety oraz interaktywną planszę z numerami. Może próbnie kolorować, zmienić ustawienia i powtórzyć generowanie. Próba nie zapisuje postępu gracza. Zmiana palety nie wymaga ponownego tworzenia malowanej ilustracji.
7. **Publikacja.** Dopiero zatwierdzenie udostępnia planszę graczom. Szkic, zdjęcie źródłowe i wersje robocze pozostają prywatne. Administrator może wycofać publikację. Błąd generowania pozwala ponowić próbę i pozostawia poprzednią publikację bez zmian.

### Warunki publikacji

Każdy punkt obrazu należy do jednego pola, a każde pole ma unikalny identyfikator, poprawny numer z palety i miejsce na etykietę. Gra i podgląd korzystają z tej samej mapy pól. Jeśli pozostają pola niemożliwe do oznaczenia lub wybrania, aplikacja blokuje publikację i sugeruje zwiększenie minimalnej wielkości pola.

## Galeria

Duży podgląd pokazuje kontury i pola wypełnione przez gracza w tej przeglądarce. Obok tytułu znajduje się mały kolorowy wzór. Po ukończeniu duży podgląd przedstawia gotowy obraz i zastępuje wzór. Karta pokazuje liczbę kolorów i postęp. Zależnie od stanu przycisk pozwala rozpocząć grę, kontynuować ją lub obejrzeć ukończony obraz.

## Kolorowanie

1. Po otwarciu nowej kolorowanki gracz widzi jasne pola z cienkimi konturami i numerami oraz paletę z próbkami kolorów. Na każdej próbce widnieje numer czytelny na jej tle.
2. Kliknięcie lub dotknięcie próbki wybiera jeden kolor. Aktywna próbka ma wyraźną ramkę. Wszystkie niewypełnione pola z tym numerem zyskują delikatne kreskowanie. Numery pozostają czytelne.
3. Zmiana koloru przenosi podświetlenie. Sam wybór próbki nie wypełnia pól.
4. Kliknięcie wewnątrz pasującego pola wypełnia tylko to pole. Jego numer i kreskowanie znikają. Pozostałe pola o tym samym numerze nadal czekają na wypełnienie.
5. Kliknięcie bez wybranego koloru, w pole z innym numerem, w gotowe pole lub poza rysunkiem nie zmienia postępu. Gra nie nalicza kar.
6. Po wypełnieniu ostatniego pola danego koloru próbka otrzymuje znacznik ukończenia. Gracz sam wybiera kolejny kolor.
7. Licznik pokazuje liczbę wypełnionych pól i liczbę wszystkich pól. Po ukończeniu gracz widzi gotową ilustrację bez numerów i pomocniczych konturów oraz komunikat o ukończeniu.

### Obsługa małych pól

- Na komputerze gracz przybliża obraz kółkiem myszy, a na telefonie gestem dwóch palców. Dostępne są też przyciski powiększenia, pomniejszenia i dopasowania obrazu do ekranu.
- Przeciąganie przesuwa powiększony obraz. Zakończenie przesuwania lub powiększania nie wypełnia pola.
- Jeśli numer nie mieści się w polu, pojawia się po wystarczającym powiększeniu. Kreskowanie działa również przy ukrytym numerze. Przy maksymalnym powiększeniu każde pole musi być czytelne i możliwe do trafienia.

## Zapis postępu

- Po każdym poprawnym ruchu aplikacja automatycznie zapisuje w przeglądarce identyfikator kolorowanki, wersję planszy i identyfikatory wypełnionych pól. Stan ukończenia i liczniki wynikają z tego zapisu.
- Po odświeżeniu lub ponownym otwarciu w tym samym profilu przeglądarki pod tym samym adresem witryny gracz odzyskuje postęp, również dla ukończonego obrazka.
- Postęp jest wspólny dla osób korzystających z tego samego profilu przeglądarki. Nie synchronizuje się między urządzeniami. Wyczyszczenie danych witryny usuwa zapis.
- Jeśli przeglądarka odmawia zapisu, gra pozwala kontynuować i wyświetla ostrzeżenie „Nie można zapisać postępu. Po zamknięciu strony możesz utracić zmiany”.
- Zmiana tytułu nie wpływa na zapis. Zmiana geometrii pól lub przypisania kolorów tworzy nową wersję planszy. Aplikacja nie przenosi do niej starych ruchów i informuje gracza o zmianie wersji przed rozpoczęciem od nowa.

## Scenariusze odbioru pierwszej wersji

Do testu gry służy plansza z pięcioma polami. Pola A, B i C mają numer 1, pola D i E mają numer 2. Pole C jest małe.

| Próba | Oczekiwany wynik |
| --- | --- |
| Wybierz 1, następnie 2 | Najpierw wyróżnione są A, B i C, potem wyłącznie D i E. Licznik pozostaje na 0/5. |
| Z aktywną 2 kliknij A, następnie dwukrotnie D | Tylko D ma kolor. Licznik pokazuje 1/5. Tylko E jest wyróżnione. |
| Odśwież stronę, wybierz 2 i wypełnij E | D zachowało kolor. Próbka 2 jest ukończona, licznik pokazuje 2/5. |
| Wybierz 1, powiększ i przesuń obraz nad C | Licznik nadal pokazuje 2/5. Numer w C jest czytelny. |
| Wypełnij C, A i B, zamknij stronę i otwórz ponownie | Widać ukończony obraz i wynik 5/5. Kolory odpowiadają zatwierdzonemu podglądowi. |
| Otwórz inną planszę lub użyj czystego profilu przeglądarki | Nowa gra zaczyna się od 0 wypełnionych pól. |
| Zablokuj zapis danych witryny i wypełnij pole | Pole otrzymuje kolor i pojawia się ostrzeżenie o braku zapisu. |
| Wygeneruj planszę ze zdjęcia z drobnymi szczegółami | Liczba kolorów mieści się w limicie. Każdy kolor ma jeden numer. Wszystkie pola można wybrać w podglądzie lub publikacja jest zablokowana. |
| Otwórz szkic jako gość, następnie opublikuj go jako administrator | Gość uzyskuje dostęp do planszy dopiero po publikacji. Zdjęcie źródłowe pozostaje prywatne. |
| Wygeneruj nową wersję opublikowanej planszy i przerwij generowanie przez awarię procesu | Gracze wciąż widzą poprzednią planszę. Panel umożliwia wznowienie pracy. |
| Zmień tytuł, a następnie opublikuj zmieniony układ pól | Po zmianie tytułu postęp zostaje zachowany. Po zmianie układu gracz widzi komunikat i rozpoczyna nową wersję od zera. |
| Wycofaj publikację | Karta znika z galerii. Nowe żądania o planszę i jej pliki zwracają 404. Dane już pobrane mogą pozostać na urządzeniu gracza. |

## Ekrany i stany aplikacji

- **Galeria `/`** pokazuje ostatnio opublikowane plansze jako pierwsze. Przy braku publikacji wyświetla „Nie ma jeszcze kolorowanek”. Błąd pobierania ma osobny komunikat i przycisk „Spróbuj ponownie”.
- **Gra `/gra/:id`** zawiera powrót do galerii, tytuł, postęp, planszę, sterowanie skalą i paletę. Na telefonie paleta przewija się poziomo pod planszą, na szerokim ekranie znajduje się obok niej. Zmiana orientacji zachowuje stan. Niedostępna plansza oferuje powrót do galerii.
- **Sterowanie** korzysta z opisanych przycisków z widocznym fokusem i obszarem dotyku co najmniej 44 × 44 px CSS. Paleta informuje również o liczbie pozostałych pól danego koloru. Numer, obramowanie i znacznik ukończenia pozwalają grać bez rozróżniania odcieni.
- **Panel `/admin`** po zalogowaniu pokazuje listę prac, daty zmian, stan publikacji i stan ostatniej próby generowania. Administrator może otworzyć szkic, zmienić tytuł, utworzyć kolejną wersję, opublikować ją, wycofać publikację i wylogować się.
- **Edytor `/admin/:id`** zachowuje źródło i ostatnie ustawienia po odświeżeniu. Pokazuje etap pracy i ewentualny błąd. Zmiana parametrów oznacza podgląd jako nieaktualny i blokuje publikację do ponownego wygenerowania. Zastąpienie aktywnej wersji wymaga potwierdzenia z ostrzeżeniem o rozpoczęciu gry od zera.

## Rekomendowany stack JavaScript

Kod aplikacji w JavaScript z modułami ES, JSDoc dla struktur danych i jednym repozytorium npm. Wersje zależności utrwalamy w pliku package-lock.json.

| Obszar | Technologia | Zastosowanie |
| --- | --- | --- |
| Interfejs | React, Vite, CSS | Galeria, panel, paleta i responsywny układ |
| Plansza | [Canvas 2D](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API), Pointer Events | Wspólny silnik gry i podglądu, obsługa myszy i dotyku |
| Zapis gracza | [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) z biblioteką idb | Osobne rekordy postępu dla każdej wersji |
| Serwer | Node.js LTS, Fastify | API, sesje administratora, przesyłanie plików i serwowanie zbudowanego interfejsu |
| Generator | [Sharp](https://sharp.pixelplumbing.com/api-output/) oraz algorytmy JS na tablicach typowanych | Sharp dekoduje obraz i udostępnia piksele. Osobny proces Node.js realizuje filtr, podział i numerację |
| Dane serwera | SQLite z better-sqlite3 i trwały katalog plików | Metadane, zadania i pasujące do nich obrazy na jednym serwerze |
| Testy i wdrożenie | Vitest, Playwright, Docker Compose, Caddy | Testy algorytmów i przeglądarek, uruchomienie przez HTTPS |

### Generator i parametry początkowe

Poniższe wartości są propozycją do sprawdzenia na zdjęciach podczas prototypowania. Celem jest rozpoznawalna, uproszczona ilustracja z płaskimi plamami barw. Filtr zachowuje kompozycję zdjęcia. Efekt będzie zależał od ilości detali i kontrastu źródła.

1. Ograniczyć wejście do 20 MiB i 40 megapikseli. Odrzucać animacje i uszkodzone pliki. Po korekcie orientacji przeliczyć obraz do sRGB, nałożyć przezroczystość na biel i ograniczyć dłuższy bok do 1600 px.
2. W trybie „Zdjęcie” zastosować filtr bilateralny wygładzający podobne kolory z zachowaniem krawędzi. Udostępnić siłę małą, średnią i dużą. Zapisać wynik bezstratnie do ponownego użycia przy zmianie palety. W trybie „Ilustracja” wzmocnić cienkie ciemne linie przed krokiem 3, aby zachować drobne elementy twarzy. Zapisać tryb w ustawieniach szkicu, zadania i wersji. Po zmianie trybu unieważnić podgląd.
3. Wyznaczyć paletę metodą k-means na próbce pikseli w przestrzeni OKLab z deterministycznym wyborem środków. Przypisać każdy piksel do najbliższego koloru. Domyślne ustawienia to średnia siła i 32 kolory.
4. Wyznaczyć spójne obszary przez sąsiedztwo w czterech kierunkach. Minimalna powierzchnia pola wynosi 0,01%, 0,04% lub 0,1% obrazu, domyślnie 0,01%. Scalać od najmniejszych pól, przy równej odległości kolorów preferować najdłuższą wspólną granicę. Usunąć niewykorzystane i powtarzające się kolory.
5. Za pomocą mapy odległości od granic znaleźć w każdym polu punkt o największym odstępie od konturu. Sprawdzić, czy etykieta mieści się tam przy maksymalnym zbliżeniu 16× względem dopasowania na ekranie testowym 360 × 640 px. Dla zbyt cienkich pól spróbować scalenia i ponownie zweryfikować wynik. Odrzucić planszę z mniej niż dwoma kolorami lub nierozwiązanym problemem etykiet.
6. Utworzyć miniaturę, mapę pól i opis planszy. Podgląd końcowy odtworzyć z mapy i palety. Warunkiem odbioru jest zgodność kolorów wszystkich pikseli z ukończoną planszą w rozdzielczości źródłowej mapy.

### Format planszy i obsługa kliknięć

Opis JSON zawiera wersję formatu, identyfikator pracy i wersji, szerokość, wysokość, paletę sRGB w formacie HEX, adres mapy i listę pól. Każde pole ma identyfikator całkowity od 1, numer koloru od 1, współrzędne środka etykiety, promień wolnego miejsca i powierzchnię w pikselach.

Mapa binarna zawiera po jednym identyfikatorze Uint16 na piksel, w kolejności little-endian, wierszami od lewego górnego rogu. Plik przesyłamy z kompresją HTTP. Generator odrzuca wynik powyżej 65 535 pól. Klient sprawdza długość mapy i zgodność identyfikatorów z opisem przed uruchomieniem gry.

Po zakończeniu pojedynczego kliknięcia silnik odwraca przesunięcie i skalowanie widoku, zaokrągla współrzędne w dół i odczytuje identyfikator z pozycji `y * szerokość + x`. Odrzuca współrzędne poza planszą. Drugi punkt dotyku lub przesunięcie powyżej 6 px CSS anuluje kliknięcie. Kontury, etykiety i kreskowanie są warstwami wizualnymi. Każdy ruch obsługuje przeglądarka bez żądania do serwera.

### Dane i publikacja

| Zbiór | Najważniejsze dane |
| --- | --- |
| Prace | ID, tytuł, prywatny plik źródłowy, ustawienia szkicu, ID aktywnej wersji lub brak, daty |
| Wersje | ID, ID pracy, parametry, wersja algorytmu, wynik walidacji, ścieżki do opisu, mapy i miniatury |
| Zadania | ID, ID pracy, kopia ustawień, stan, bieżący etap, czas ostatniej aktywności, błąd |
| Administrator i sesje | Login, skrót hasła, identyfikator sesji i termin jej ważności |
| Postęp w IndexedDB | Klucz z ID pracy i wersji, zbiór wypełnionych pól, czas aktualizacji |

API dodaje zadanie do SQLite i natychmiast zwraca jego ID. Osobny proces pobiera jedno zadanie naraz. Panel odpytuje serwer o stan co 2 sekundy do zakończenia. Kolejne zlecenie dla tej samej pracy jest blokowane podczas przetwarzania. Po awarii procesu zadanie bez aktualizacji przez 5 minut otrzymuje stan błędu i można je ponowić.

Generator zapisuje pliki do osobnego katalogu wersji. Po walidacji administrator może opublikować wynik. Jedna transakcja zmienia wskaźnik aktywnej wersji i datę publikacji. Wycofanie zeruje wskaźnik. Ponowna publikacja tej samej wersji pozwala odzyskać lokalny zapis. W wielu kartach przeglądarki zapis wykonuje sumę zbiorów wypełnionych pól w jednej transakcji IndexedDB.

### API pierwszej wersji

Wszystkie ścieżki mają prefiks `/api`. Trasy administracyjne poza logowaniem wymagają sesji.

| Metoda i ścieżka | Wynik |
| --- | --- |
| GET /pictures | Karty opublikowanych prac z ID wersji i liczbą pól |
| GET /pictures/:id | Tytuł i opis aktualnej planszy |
| GET /pictures/:id/versions/:versionId/:asset | Mapa lub miniatura po sprawdzeniu aktywnej wersji i dozwolonej nazwy zasobu |
| POST /admin/login, POST /admin/logout | Utworzenie lub zakończenie sesji |
| GET /admin/pictures, POST /admin/pictures | Lista prac lub utworzenie szkicu z tytułem i plikiem multipart |
| GET /admin/pictures/:id, PATCH /admin/pictures/:id | Szczegóły lub zapis tytułu i ustawień |
| GET /admin/pictures/:id/assets/:asset | Prywatne źródło, ilustracja lub pliki ostatniego podglądu |
| POST /admin/pictures/:id/jobs, GET /admin/jobs/:jobId | Zlecenie generowania z odpowiedzią 202 lub odczyt stanu |
| PUT /admin/pictures/:id/publication, DELETE /admin/pictures/:id/publication | Publikacja wskazanego ID zatwierdzonej wersji lub wycofanie |

Błędy zawierają kod i polski komunikat. Stosujemy 401 dla braku sesji, 404 dla niedostępnych prac, 409 dla konfliktu stanu, 413 dla zbyt dużego pliku, 415 dla niewspieranego formatu i 422 dla błędnych parametrów lub wadliwego obrazu.

### Bezpieczeństwo i utrzymanie

- Konto administratora tworzy się poleceniem na serwerze. Hasło przechowujemy jako skrót Argon2id. Ograniczamy częstotliwość prób logowania. Po zalogowaniu nadajemy nową sesję. Stosujemy HTTPS, ciasteczko Secure, HttpOnly i SameSite=Strict, ochronę CSRF oraz wygaśnięcie po 30 minutach bezczynności. [Zalecenia OWASP dotyczące sesji](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html)
- Serwer sprawdza format przez dekodowanie, nadaje własne nazwy plikom i przechowuje je poza katalogiem publicznym. Publikowane obrazy są kodowane ponownie bez metadanych. Dostęp do plików kontroluje API. [Zalecenia OWASP dotyczące przesyłania plików](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)
- Pierwsze wdrożenie zakłada jeden serwer z trwałym dyskiem współdzielonym przez API i generator. Codzienna kopia obejmuje spójny zrzut SQLite i pliki prac. Przed premierą sprawdzamy odtworzenie na pustym środowisku. Kopia serwera nie obejmuje lokalnego postępu graczy.

## Materiały testowe w katalogu `Samples/`

| Plik | Wymiary | Tryb | Kryterium oceny wizualnej |
| --- | --- | --- | --- |
| `portret.jpeg` | 450 × 450 | Zdjęcie | Zachować rozpoznawalne oczy, usta i linię włosów. Paski koszuli nie powinny tworzyć szeregu wąskich pól trudnych do trafienia. |
| `pejzarz.jpeg` | 575 × 766 | Zdjęcie | Zachować łuk mostu i rozdzielenie postaci na pierwszym planie. Sprawdzić, czy cienie nie zlewają się z sylwetkami, a roślinność nie rozpada się na drobne pola. |
| `anime.webp` | 800 × 800 | Ilustracja | Zachować oboje oczu, uśmiech, zewnętrzne skrzela i kształt serca. Sprawdzić rozdzielenie jasnej głowy od białego tła. Drobne refleksy mogą się uprościć. |

Próbki służą do lokalnych testów. Nie dodawać ich automatycznie do publicznej galerii ani do paczki aplikacji. Plik `url.html` pominąć. Aksolotka jest statyczną ilustracją. Obsługę faktycznych animacji należy testować osobno, używając wieloklatkowego WebP do sprawdzenia komunikatu o odrzuceniu.

## Plan realizacji i odbioru

1. **Prototyp generatora.** Dla każdej z trzech próbek porównać limity 32 i 64 kolorów w trybie wskazanym w tabeli. Dodatkowo przetworzyć aksolotkę w trybie „Zdjęcie” przy 32 kolorach i średniej sile filtra, aby ocenić wpływ wygładzania. Dla każdego z 7 wariantów zestawić źródło, obraz przed redukcją palety, wynik końcowy i planszę z numerami. Zanotować czas, liczbę pól i problemy z czytelnością. Dla każdej próbki przynajmniej jeden wariant musi spełniać kryteria wizualne i warunki publikacji. Wybrać ustawienia domyślne po ocenie wygody kolorowania na telefonie.
2. **Silnik gry.** Uruchomić scenariusze pięciu pól, testy pól wklęsłych, stykających się narożnikami i otaczających inne pola. Zweryfikować zapis, obsługę dwóch kart i poprawność trafiania po powiększeniu.
3. **Panel i galeria.** Sprawdzić pełną ścieżkę od logowania do ukończenia opublikowanej gry, odrzucanie błędnych plików, prywatność szkiców, awarię generatora i zmianę wersji.
4. **Przed wydaniem.** Przejść scenariusze w Chromium, Firefox i WebKit oraz sprawdzić gesty na telefonach z Androidem i iOS. Proponowany cel na planszy 1600 × 1200 z 1000 pól to widoczna reakcja w ciągu 100 ms dla co najmniej 95 ze 100 poprawnych dotknięć. Zapisać model telefonu i wyniki pomiarów.

Pierwsze wydanie nie obejmuje kont graczy, synchronizacji postępu między urządzeniami, płatnych usług AI, trybu kwadratowych pikseli ani ręcznego edytora geometrii pól.

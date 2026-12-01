# TFWB Converter

TFWB Converter is een gratis, browsergebaseerde converter voor afbeeldingen en PDF-bestanden. Bestanden worden alleen op je eigen apparaat verwerkt: de website uploadt of bewaart ze niet.

## Nu beschikbaar

- **Afbeeldingen:** JPG, PNG en WebP omzetten; meerdere bestanden tegelijk; afbeeldingsgrootte aanpassen; JPG/WebP-kwaliteit instellen; of geselecteerde afbeeldingen samenvoegen tot één PDF.
- **PDF:** meerdere PDF's samenvoegen, of elke pagina van een PDF als afzonderlijk bestand downloaden in een ZIP-archief.
- **Gratis:** geen account, betaalmuur, abonnement of dagelijkse limiet.
- **Privacy:** converteren gebeurt lokaal in je browser. Een websitebezoek kan nog wel zichtbaar zijn bij je hostingprovider.
- **Nederlands en Engels**, responsive website en GitHub Pages-deployment.

Limieten: maximaal 50 bestanden per opdracht, maximaal 100 MB invoer per PDF-opdracht, maximaal 200 MB afbeelding-invoer totaal en 50 MB per afbeelding, maximaal 1.500 samengevoegde pagina's en maximaal 500 pagina's per PDF-splitsing. Afbeeldingen worden voor een PDF op maximaal 2.400 pixels geschaald. Converteren kost geheugen en processorkracht op het apparaat van de bezoeker.

## Lokaal ontwikkelen

Vereist Node.js 20.19+ of 22.12+.

```powershell
npm ci
npm run dev
npm test
npm run build
```

## Publiceren via GitHub Pages

De workflow in `.github/workflows/deploy-pages.yml` bouwt en publiceert automatisch na een push naar `main`. De repository is ingesteld op GitHub Actions voor Pages. De site gebruikt de repository-url `https://tureluur-ux.github.io/tfwb-desk/`.

## Eigen advertenties

Er staan twee duidelijk gelabelde advertentieposities voor eigen promoties in de site, in het Nederlands en Engels. De link **Eigen advertenties beheren** opent `src/ads.json` op GitHub. Alleen accounts met schrijftoegang tot deze repository kunnen wijzigingen publiceren; op dit moment is alleen de eigenaar `tureluur-ux` beheerder. Gebruik GitHub met je eigen account en schakel daar een passkey in als je passkeybeveiliging wilt. Deze site verzamelt of bewaart geen wachtwoord of passkey en doet niet alsof een controle in de browser veilig is. Na opslaan op `main` publiceert GitHub Actions de nieuwe advertenties. Er is bewust geen advertentienetwerk, trackingpixel of externe advertentiecode opgenomen. Voor advertenties via een externe aanbieder heb je je eigen goedgekeurde account/publicatie-ID en een passende privacy- en toestemmingsinrichting nodig; die zijn niet verzonnen of ingesteld.

## Bestanden

- `src/converter.ts` — browser-only afbeeldings- en PDF-bewerkingen.
- `src/App.tsx` — converterinterface en advertentieposities.
- `src/ads.json` — eigen advertentieteksten en links, bewerkbaar via GitHub.
- `tests/converter.test.ts` — lokale PDF- en validatietests.
- `.github/workflows/deploy-pages.yml` — automatische GitHub Pages-deployment.

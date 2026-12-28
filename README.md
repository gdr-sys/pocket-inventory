<picture>
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-orizzontale-scuro.svg">
  <img src="brand/logo-orizzontale-chiaro.svg" alt="Pocket Inventory" width="330" height="60">
</picture>

# Pocket Inventory

**Tutto l'inventario, in tasca.** Oggetti magici, armi, armature ed equipaggiamento di D&D 5e, edizioni 2014 e 2024, da sfogliare, personalizzare e stampare come carte da dare ai giocatori. Fa parte della famiglia di [Pocket GM Screen](https://pocketgmscreen.pages.dev/), [Pocket Grimoire](https://pocket-grimoire.pages.dev/), [Pocket Bestiary](https://pocket-bestiary.pages.dev/), [Pocket Hero](https://pocket-hero.pages.dev/) e [Pocket Scribe](https://pocket-scribe.pages.dev/).

È gratis e senza pubblicità: se ti è utile al tavolo, puoi [offrirmi un caffè su Ko-fi](https://ko-fi.com/noemimarcolini).

## Cosa fa

| Area | Cosa offre |
|---|---|
| Inventario | 494 oggetti magici (236 SRD 5.1, 258 SRD 5.2.1) e 384 voci di equipaggiamento: armi, armature, scudi, equipaggiamento d'avventura, strumenti, cavalcature e veicoli. Ricerca per nome e nel testo, filtri per edizione, categoria, rarità e sintonia |
| Stili della scheda | **Manuale** (pergamena), **Pocket** (le tessere dell'app), **Inchiostro** (bianco e nero), **Carta** (carta da gioco). Le tabelle degli oggetti restano tabelle |
| Personalizzazione | Nome nuovo; arma o armatura di base per gli oggetti magici (Ammazzadraghi → spada lunga, con danni e proprietà veri); bonus +1/+2/+3 per gli oggetti che lo prevedono e per qualsiasi arma, armatura o scudo normale (rarità e valore si aggiornano); cariche da segnare a matita; valore in mo; una nota del master in fondo alla carta |
| Per i giocatori | Sulle carte delle armi proprietà e padronanza sono spiegate in breve; nella scheda i dadi si tirano con un tocco |
| Homebrew | Editor con anteprima dal vivo: i campi cambiano con la categoria (danni e proprietà, CA, rarità e sintonia, valore suggerito per rarità, cariche) |
| Mazzo | Cinque formati: Mini 44×63, Poker 63×88, Tarocchi 70×120, Grande 95×133, Scheda A5. Cornice colorata per rarità (o per categoria), segni di taglio, retro specchiato per il fronte-retro, più copie dello stesso oggetto. Il testo lungo si rimpicciolisce e, se serve, continua su altre carte |
| Illustrazioni | Un'incisione originale in bianco e nero per ogni forma di oggetto (anello, mantello, spada, pozione…), scelta dal nome. Ognuno può caricare la propria immagine |
| Account | Facoltativo, lo stesso di Pocket Grimoire e Pocket Bestiary: oggetti homebrew, mazzo e preferenze su ogni dispositivo |
| Dati | Tutto resta sul dispositivo (localStorage). Gli oggetti homebrew si salvano e si ricaricano da un file JSON |
| App installabile | Funziona anche senza internet dopo la prima apertura |

## Avviarla

Sito statico, senza build. Serve un server qualsiasi, perché i dati si caricano con `fetch`:

```
npx http-server -c-1 .
```

poi apri `http://localhost:8080`. A ogni rilascio cambia `VERSIONE` in `sw.js`.

- I dati in `data/` nascono da quelli di Pocket GM Screen: `node scripts/prepara-dati.js` (legge `../dm-toolkit/data`). Le descrizioni brevi dell'equipaggiamento sono in `scripts/descrizioni-extra.json`.
- Dopo aver aggiunto illustrazioni in `img/oggetti/`, aggiorna `img/oggetti/indice.json`.
- Per l'accesso: aggiungere il dominio in Firebase > Authentication > Domini autorizzati e incollare `firestore.rules` nelle regole di Firestore.

## Licenza

Codice © 2026 Noemi Marcolini, tutti i diritti riservati (vedi `LICENSE`). Oggetti dal System Reference Document 5.1 e 5.2.1 di Wizards of the Coast LLC, CC-BY-4.0. Progetto indipendente, non affiliato a Wizards of the Coast.

# Design System: Pocket Inventory

Il sistema è quello di Pocket GM Screen e Pocket Bestiary: scena bassa in cima con il titolo in Gloock, tessere tonde e piatte, Figtree per il testo. Qui solo le differenze.

## Cosa cambia rispetto a Pocket Bestiary

- **Tavolozza predefinita: ottone** (`--h: 75; --ha: 78; --ca: .12`), il colore del marchio. Restano muschio, brace, grafite, bosco, cuoio, inchiostro, vino, nero.
- **Cornice delle carte per rarità**, il colore che i giocatori conoscono già: comune grigio, non comune verde, raro blu, molto raro viola, leggendario arancio, artefatto rosso (`TINTE_RAR` in `js/schede.js`, tinta e croma OKLCH). Gli oggetti non magici hanno toni smorzati per categoria (armi ruggine, armature acciaio, equipaggiamento cuoio). Si può spegnere.
- **Il riquadro nella testata della carta** mostra il numero più utile al tavolo: danni per le armi, CA per le armature, cariche per bacchette e bastoni.
- **"Come si usa":** sulle armi proprietà e padronanza sono spiegate in una riga ciascuna. È il motivo per cui la carta serve al giocatore.
- **Cariche:** cerchi vuoti da annerire a matita.
- **Nota del master:** una riga in corsivo con filo a sinistra, in fondo.

## Illustrazioni

Incisioni originali in bianco e nero, una per **forma** di oggetto (`forma-anello`, `forma-mantello`, `forma-spada`…), scelta dalle parole del nome e poi dalla categoria (`Immagini.forma` in `js/immagini.js`). Stesso trattamento di Pocket Bestiary: la carta dell'immagine sparisce con `mix-blend-mode: multiply` e resta il tratto. Un oggetto può avere un'illustrazione sua (`img/oggetti/<id>.webp`).

Prompt: «Genera un'immagine: <oggetto>. Illustrazione originale in bianco e nero, stile incisione a inchiostro e grafite da manuale medievale fantasy, oggetto singolo intero e centrato, visto di tre quarti. Sfondo carta chiaro uniforme e vuoto, nessun testo, nessuna cornice, nessuna firma. Formato quadrato. Tratteggio fine, molto contrasto.»

Mai immagini ufficiali di Wizards of the Coast.

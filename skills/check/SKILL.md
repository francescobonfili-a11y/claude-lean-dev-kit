---
name: check
description: Controlla il progetto (contesto fisso, CLAUDE.md, agenti) e propone gli interventi; crea un CLAUDE.md minimo se manca, comprime quello pesante.
argument-hint: "[--save]"
disable-model-invocation: true
---

Script in `<base directory di questa skill>`. Nessuna scrittura senza conferma esplicita dell'utente.

## 1. Audit

Esegui `node "<base>/audit.js" $ARGUMENTS` e riporta l'output senza commenti.
Se dice "Nessuna baseline", chiedi se salvarla (`--save`); dopo un intervento ripeti con `--save`.

## 2. CLAUDE.md

- **Manca**: esegui `node "<base>/claude-md.js"` e mostra la bozza. Prima di proporla completa i TODO
  leggendo README e manifest (al massimo 3 Read; ogni riga deve essere verificabile nel codice, niente
  ipotesi). Dopo il "si'" scrivila con `--apply` e poi sostituisci i TODO con il testo completato.
  Restano TODO solo le regole critiche che non conosci: chiedile all'utente.
- **Oltre 120 righe o 5 KB**: comprimilo. Dividi per sezioni (`## ...`) e sposta il dettaglio dei moduli
  in `docs/moduli/<slug>.md` **copiando le righe testualmente**. Ogni file modulo inizia con un titolo e
  "leggi prima di toccare X". In `CLAUDE.md` restano descrizione, stack, comandi, regole critiche e
  l'indice dei moduli. Le parti che duplicano `~/.claude/CLAUDE.md` diventano un rimando.
  Prima di scrivere mostra i file che creerai e le righe che restano. Se `CLAUDE.md` non e' tracciato da
  git, salva prima `CLAUDE.md.bak`. Alla fine verifica che ogni riga non vuota dell'originale sia nel
  nuovo `CLAUDE.md` o in un file modulo, e che il risultato stia sotto i limiti.
- Altrimenti: "CLAUDE.md ok".

## 3. Agenti

Solo se l'audit segnala agenti > ~3k token: elenca quelli di `.claude/agents/` per area, proponi quali
tenere e, dopo conferma, **spostali** (mai cancellare) in `.claude/_archivio/agents/`.
Non toccare `~/.claude/agents/` senza richiesta esplicita.

## 4. Permessi di lettura (solo se l'utente li chiede)

Claude deve poter leggere ogni file: non proporre restrizioni. Se l'utente le chiede:
`node "<base>/permissions.js" --deny [--ask-locks]` (anteprima), conferma, poi `--apply`.
Avverti che bloccare `vendor/` impedisce di leggere il sorgente delle librerie durante il debug.

## 5. Report

Al massimo 3 interventi in ordine di resa, ognuno con il comando che lo esegue
(`/lean-dev-kit:mode`, `/lean-dev-kit:setup` o un passo di questa skill), e cosa e' stato fatto.

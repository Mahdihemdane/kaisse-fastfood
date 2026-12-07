# Kaisse Fast-Food POS — Comptoir & Écran Cuisine (KDS)

Caisse POS tactile ultra-rapide pour restaurants fast-food (Menus Trio/Combos, choix sauces/boissons, numéro d'appel client cyclique `#01`–`#99`, écran cuisine KDS temps réel, ticket 80mm, export CSV).

## Démarrage
```bash
cp .env.example .env
pnpm install
pnpm db:generate
pnpm db:push
pnpm dev
```
Port par défaut : `http://localhost:3002` — PINs : `1234` (Gérant), `0000` (Comptoir).

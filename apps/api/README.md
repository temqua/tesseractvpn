

## Remnawave Peers

WireGuard peers are managed through the `keys/remnawave/peers` API. Only the client private key is stored encrypted; peer email, public key, PSK, addresses and server settings are read from Remnawave. Set `REMNAWAVE_KEYS_ENCRYPTION_KEY` to a stable secret (fallback: `JWT_SECRET`). Changing this secret makes previously issued peers impossible to redownload.
# Pendiente (lista unica, un solo ZIP al final)

HECHO en esta tanda:
- iPhone: cajon lateral con conectores, historial y ajustes; boton y gesto desde el borde.
- iPhone: "tu ordenador se ha apagado" cuando el Mac no responde (sondeo cada 4 s) y el chat
  sigue contra el proveedor directo con lo que se guarda en el Keychain al emparejar
  (/api/pair, solo con el codigo del QR). Mac-control avisa de que hace falta el Mac.
- Spotify: verificada la documentacion actual. Buscar y añadir a playlist NO necesitan Premium;
  el endpoint bueno es POST /playlists/{id}/items (el de /tracks esta obsoleto). Añadidos los
  scopes playlist-modify-public y playlist-modify-private, y la accion "añadir"/"listas".

SIGUE:
1. [ ] Captura de la rejilla (aqui imposible: SwiftShader se cuelga con ReadPixels). Va con stills.
2. [ ] Rediseno Mac: rematar minimalismo (barra de escribir aun con demasiados elementos).
3. [ ] Conectores con control real de cada app (19 hechos), sin claves que pegar.
4. [ ] GitHub: credencial usable sin login por contrasena; si el vault pide aprobacion, approval_url.

# Flycast core (Dreamcast)

`flycast-wasm.data` is a zip holding the Flycast WASM libretro core v1.0 by Nick Somers
(https://github.com/nasomers/flycast-wasm), which is built from Flycast
(https://github.com/flyinghead/flycast). Licensed GPLv2.

Gamesquare changes to `flycast_libretro.js` (the `.wasm` is unmodified):

1. `glGetString(GL_EXTENSIONS)` returns the WebGL extension list instead of calling
   `getParameter(GL_EXTENSIONS)`, which is invalid in WebGL 2 and left a GL error that
   made RetroArch abort video init ("Cannot open video driver").
2. `glEnable` / `glDisable` ignore `GL_PRIMITIVE_RESTART_FIXED_INDEX` (always on in WebGL 2).
3. The libzip functions left as aborting stubs in the build are implemented in JavaScript
   (`patch-zip.js`), so the HLE BIOS can load its embedded font and games boot without a BIOS.
4. The libelf functions left as stubs are implemented in JavaScript (`patch-elf.js`) so
   homebrew `.elf` files load.

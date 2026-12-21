# Créditos de las piezas de ajedrez

Los íconos de piezas (`src/lib/piezas.js`) son el set «Cburnett» de Wikimedia Commons
(https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces), con los trazados sin modificar; solo
se cambian los colores con CSS. El autor los ofrece bajo GFDL, CC BY-SA 3.0, BSD y GPL; esta web usa
la licencia BSD de 3 cláusulas:

Copyright (c) 2006, Colin M.L. Burnett
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted
provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions
   and the following disclaimer.
2. Redistributions in binary form must reproduce the above copyright notice, this list of
   conditions and the following disclaimer in the documentation and/or other materials provided
   with the distribution.
3. Neither the name of the copyright holder nor the names of its contributors may be used to
   endorse or promote products derived from this software without specific prior written
   permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR
IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR
CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE,
DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER
IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT
OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

---

## Piezas y escena 3D (diciembre de 2026)

- **Modelo de las piezas:** «Chess Set», de Riley Queen, publicado en Poly Haven (https://polyhaven.com/a/chess_set) con licencia **CC0** (dominio público). Se usan la geometría y el relieve; materiales, luz, cámara y animación son propios. Renders e imágenes de `public/ajedrez3d/` hechos en Blender 4.5; `piezas.glb` exportado con compresión Draco.
- **three.js** (MIT) dibuja la pieza en vivo en «Del peón a la corona».
- **Decodificador Draco** (`public/ajedrez3d/draco/`, de Google, licencia Apache-2.0), copiado tal cual del paquete three.js.

// Vuelca un tema en un proyecto Bolt Slides ya clonado: tokens.css, la linea de fuentes de base.css,
// color-scheme e index.html. Lo usa crear-deck.mjs; esta aparte para poder probarlo sin clonar nada.
import fs from "node:fs";
import path from "node:path";
import { tokensCss } from "./temas.mjs";

/**
 * Solo se reescribe lo que es del tema: el bloque `:root` de src/styles/tokens.css, la primera linea
 * (el `@import` de fuentes) y `color-scheme` de src/styles/base.css, y el idioma y el color de la barra
 * de index.html. El motor no se toca.
 * @param {string} dir carpeta del proyecto
 * @param {{esquema: string, tokens: Record<string,string>, fuentes: Record<string,string>}} tema
 */
export function aplicarTema(dir, tema) {
  const tokens = path.join(dir, "src/styles/tokens.css");
  fs.writeFileSync(tokens, fs.readFileSync(tokens, "utf8").replace(/:root \{[\s\S]*?\n\}/, () => tokensCss(tema)));

  const base = path.join(dir, "src/styles/base.css");
  const lineas = fs.readFileSync(base, "utf8").split("\n");
  // Sin ninguna fuente de Google (todo del sistema) no hay nada que importar.
  lineas[0] = tema.fuentes.importUrl ? `@import url('${tema.fuentes.importUrl}');` : "/* tipografia del sistema */";
  fs.writeFileSync(base, lineas.join("\n").replace(/color-scheme:\s*(dark|light);/, `color-scheme: ${tema.esquema};`));

  const html = path.join(dir, "index.html");
  fs.writeFileSync(
    html,
    fs.readFileSync(html, "utf8")
      .replace(/<html lang="[^"]*">/, '<html lang="es">')
      .replace(/<meta name="theme-color" content="[^"]*"/, `<meta name="theme-color" content="${tema.tokens.bg}"`),
  );
}

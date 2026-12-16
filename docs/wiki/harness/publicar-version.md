# Publicar una versión nueva del paquete

El paquete es `@damiangilgonzalez/harness` en npm. Este fork lo publica desde `main`.

## Problema actual (desde 2026-11-26)

- **GitHub tiene Actions desactivado en este repo.** El workflow `release.yml`, que publicaba en npm con cada merge a `main`, no corre.
- Settings → Actions muestra «Allow all actions», pero la API responde `HTTP 422: Actions has been disabled for this repository`.
- Los otros repos de la cuenta ejecutan Actions con normalidad. El bloqueo es solo de este fork y lo ha puesto GitHub, así que no se arregla desde Settings.
- Una ejecución de `ci` de `feat/glass-ui` está en cola desde el 26/11 y nunca arranca.
- **Solución pendiente:** pedir a soporte de GitHub que lo reactive, en support.github.com → Actions.

Mientras dure el bloqueo, cada merge a `main` **no publica nada**. Hay que publicar a mano.

**Cómo saber si se ha arreglado:**

```
gh workflow run release.yml --ref main -f bump=patch
```

Si no da el error 422, Actions vuelve a funcionar y este procedimiento manual ya no hace falta.

## Cómo publicar a mano

Primera vez: 2026-12-08, versión 1.3.40. Se publica desde una copia limpia de `main` en la Ubuntu de WSL (el Linux integrado en Windows), para que los scripts salgan con finales de línea de Linux.

### 1. Preparar en Linux (lo hace Claude)

Node 20 está instalado en `~/node20` dentro de WSL, sin permisos de administrador.

```bash
export PATH="$HOME/node20/bin:/usr/bin:/bin"
rm -rf ~/rsc-release
git clone -q --depth 1 https://github.com/damiangilgonzalez1995/rsc-harness.git ~/rsc-release
cd ~/rsc-release && npm ci
# Los mismos controles que release.yml:
npm run validate && npm run manifest:check && bash scripts/eval-lint.sh && npm run originality:check
npm test
# Versión: la más alta entre npm y package.json, más un parche (como hace release.yml):
PUB=$(npm view @damiangilgonzalez/harness version); LOC=$(node -p "require('./package.json').version")
npm version "$(printf '%s\n%s\n' "$PUB" "$LOC" | sort -V | tail -1)" --no-git-tag-version --allow-same-version
npm version patch --no-git-tag-version
```

En WSL, `npm test` deja **4 fallos de entorno** que no hay que confundir con fallos reales:
- 3 tests de `worktree-reaper`: avisan de «old git», porque WSL trae git 2.34.
- 1 test de `knowledge-sync` (ks15): un tiempo agotado de git (`ETIMEDOUT`).

Cualquier otro fallo sí cuenta.

### 2. Publicar (lo hace la persona)

La cuenta de npm usa una **llave de seguridad**, no una app de códigos, así que no existe un código de 6 dígitos que pasar con `--otp`. npm solo ofrece el enlace para confirmar con la llave en una **terminal interactiva**. Ni Claude ni el `!` de Claude Code la tienen, así que este paso lo hace la persona en una ventana de PowerShell:

```
wsl -d Ubuntu-22.04 -- bash -c 'export PATH=$HOME/node20/bin:/usr/bin:/bin; cd ~/rsc-release && npm publish --access public --auth-type=web --userconfig /mnt/c/Users/Usuario/.npmrc'
```

npm muestra un enlace `https://www.npmjs.com/auth/cli/...` y pide pulsar Enter. Se confirma en el navegador con la llave y termina con `+ @damiangilgonzalez/harness@X.Y.Z`.

### 3. Etiqueta y release en GitHub (lo hace Claude)

```bash
git tag -a vX.Y.Z <commit de main> -m "🔖 chore(release): X.Y.Z" && git push origin vX.Y.Z
gh release create vX.Y.Z --title vX.Y.Z --generate-notes --notes-start-tag v<versión anterior>
```

Para comprobar la publicación, mira `https://registry.npmjs.org/-/package/@damiangilgonzalez%2fharness/dist-tags`. `npm view` puede tardar unos minutos en enseñar la versión nueva por la caché.

## Notas

- `package.json` en `main` sigue en `1.3.6` a propósito: `release.yml` nunca escribe la versión de vuelta en `main`, porque la rama está protegida. Lo que cuenta es npm.
- La 1.3.39 (27/11) también se publicó a mano, por eso el fallo de Actions pasó desapercibido.

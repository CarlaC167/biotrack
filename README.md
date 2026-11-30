# BioTrack

App web (y Android) **en español** para hacer seguimiento a equipos biomédicos en clínicas pequeñas: escaneas el QR de un equipo y en segundos sabes si es **apto para usarse**, cuándo fue su último mantenimiento y cuándo toca el siguiente.

---

## Qué hace la app

- **Inicio con resumen de la clínica:**
  - Saludo y **gráfico de dona interactivo**: al tocar un color se filtran los equipos.
  - Tarjetas con cuántos equipos están **No aptos para uso**, **Vencen en 7 días** y **Aptos para uso**, y cuántos incidentes hay por revisar. Al pulsarlas se filtra la lista.
  - Alerta roja si hay equipos no aptos.
  - Lista de **incidentes por revisar** y de **mantenimientos de los próximos 30 días**.
  - Tarjetas de todos los equipos, con ícono según el tipo, y buscador.
- **Escanear el QR** con la cámara (el celular vibra al leerlo), o escribir el código (EQ-001).
- **Lectura por voz:** al escanear, la app dice el estado del equipo, por ejemplo “EQ 002, Monitor de ECG. No apto para uso…”. Se activa o apaga con el botón 🔊 de arriba.
- **Ficha de cada equipo:** tarjeta de color con su estado (**Apto para uso**, **Mantenimiento próximo** o **No apto para uso**) y la barra del ciclo de mantenimiento. Desde ahí se **registra un mantenimiento** (si el equipo pasa a apto, cae confeti 🎉), se **reporta un incidente** (la IA sugiere categoría y prioridad, y el técnico confirma) y se imprime su etiqueta QR.
- **Reporte mensual** para la gerencia y las auditorías: estado de cada equipo, mantenimientos del mes, incidentes y porcentaje de cumplimiento. Botones **Imprimir / Guardar PDF** y **Exportar CSV**.
- **Hoja de etiquetas QR** de todos los equipos, lista para imprimir y pegar.
- **Mi clínica → Equipo de trabajo:** cuántas personas hay en la clínica y, por cada una, su rol (Responsable o Técnico), desde cuándo está y cuántos mantenimientos e incidentes ha registrado. No se muestran correos, por privacidad.
- **Login real** (Supabase Auth). Cada técnico crea su clínica o se une a una con un código de 6 letras.
- **Regla de salud:** mantenimiento vencido → **No apto para uso**. Las fechas futuras o imposibles se rechazan en la API y también en la base de datos.
- **Seguridad:** la app no puede leer las tablas directamente (RLS sin permisos para el cliente). Todo pasa por la API (Edge Function), que valida la sesión y solo muestra los equipos de tu clínica.
- **Diseño:** fondo blanco, colores degradados, animaciones y adaptado a celular (con barra de navegación inferior).

**Partes del proyecto:**

| Parte | Archivo |
|---|---|
| App web (React + TypeScript + Vite) | `src/` |
| API / backend (Supabase Edge Function) | `supabase/functions/api/index.ts` |
| Base de datos (tablas, reglas y seguridad) | `supabase/migrations/001_biotrack.sql` |
| Android (Capacitor) | `capacitor.config.ts` |
| Plantilla de prueba con 5 usuarios | `docs/user-testing.md` |

---

## Paso 1 · Crear tu proyecto en Supabase

1. Entra a **supabase.com** e inicia sesión. Puedes usar tu cuenta de GitHub.
2. Pulsa **New project**:
   - **Name:** `biotrack`
   - **Database password:** cualquiera. Anótala.
   - **Region:** la más cercana (por ejemplo, *East US*).
3. Espera unos minutos hasta que el proyecto diga **Healthy**.

> El plan gratuito permite 2 proyectos activos por organización. Si te aparece un límite, crea una organización nueva para BioTrack desde el selector de organizaciones, arriba a la izquierda.

## Paso 2 · Crear la base de datos

4. Menú izquierdo → **SQL Editor** → **+** → **Create a new snippet**.
5. En VS Code abre `supabase/migrations/001_biotrack.sql`, copia todo (**Ctrl + A**, **Ctrl + C**) y pégalo en Supabase.
6. Pulsa **Run**. Debe salir **“Success. No rows returned”**. Si aparece un aviso de operación destructiva, confirma con **Run this query**.

## Paso 3 · Publicar la API (Edge Function), desde el navegador

7. Menú izquierdo → **Edge Functions** → **Deploy a new function** → **Via Editor**.
8. Ponle de nombre exactamente **`api`**, en minúsculas.
9. Borra el código de ejemplo y pega todo el contenido de `supabase/functions/api/index.ts`.
10. Pulsa **Deploy function** y espera a que diga que está activa.
    - Luego entra a la función → pestaña **Settings** → **desactiva “Verify JWT with legacy secret”** → **Save changes**. El código ya revisa la sesión de cada usuario.

**IA opcional (clasificación de incidentes):**
11. **Edge Functions → Secrets** (o **Project Settings → Edge Functions → Secrets**) → agrega `ANTHROPIC_API_KEY` con tu clave de https://console.anthropic.com.
    - Sin clave, la app funciona igual; el técnico clasifica los incidentes a mano.

## Paso 4 · Configurar el login

12. **Authentication → Sign In / Providers → Email**: desactiva **Confirm email** y guarda. Así, quien cree una cuenta en la app entra de inmediato.
    - Si prefieres dejarla activada, configura el paso 26 para que los correos de confirmación lleven al link de Vercel.

## Paso 5 · Conectar el código con tu proyecto

13. En Supabase pulsa el botón verde **Connect** (arriba) → pestaña **Framework**.
14. Copia la **URL** (`https://xxxx.supabase.co`) y la **clave** (`sb_publishable_...` o `anon`). Usa el botón de copiar, no la escribas a mano: una letra cambiada impide conectarse.
15. En VS Code, en la carpeta del proyecto, crea un archivo llamado **`.env`**. Copia `.env.example` y renómbralo. Pega tus valores:
    ```
    VITE_SUPABASE_URL=https://xxxx.supabase.co
    VITE_SUPABASE_ANON_KEY=sb_publishable_...
    VITE_PUBLIC_APP_URL=
    ```
    `VITE_PUBLIC_APP_URL` déjalo vacío por ahora; lo llenarás con el link de Vercel en el paso 25.

## Paso 6 · Probar en tu computadora

16. Abre la carpeta `biotrack` en VS Code y la terminal (**Ctrl + ñ**). La ruta debe terminar en `\biotrack>`.
17. Ejecuta:
    ```
    npm install
    npm run dev
    ```
    Si sale *“la ejecución de scripts está deshabilitada”*, escribe primero `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` y responde **S**.
18. Abre **http://localhost:5173** y prueba:
    - **¿Eres nuevo? Crea una cuenta** → crea tu cuenta → **Crear clínica**.
    - **✨ Cargar equipos de ejemplo** → se cargan 5 equipos de ejemplo (datos ficticios).
    - Abre **EQ-002**, que sale en rojo → **Registrar mantenimiento** con fecha de hoy → pasa a **Apto para uso** (con confeti).
    - **Reportar incidente** → **Confirmar clasificación**.
    - Revisa las pestañas **Reporte** y **Etiquetas QR**.

## Paso 7 · Subir el código a GitHub

19. Instala **GitHub Desktop** (desktop.github.com) e inicia sesión.
20. **File → Add local repository** → elige la carpeta `biotrack`. Si dice que no es un repositorio: **create a repository** → **Create repository**.
21. Pulsa **Publish repository**. El archivo `.env` **no** se sube (está en `.gitignore`); eso es correcto.

## Paso 8 · Publicar en Vercel (link web)

22. Entra a **vercel.com** → **Continue with GitHub** → **Add New → Project** → elige `biotrack` → **Import**.
23. En **Environment Variables** agrega:
    - `VITE_SUPABASE_URL` = tu URL
    - `VITE_SUPABASE_ANON_KEY` = tu clave
24. Pulsa **Deploy**. Vercel te da el link, por ejemplo `https://biotrack-xxxx.vercel.app`. **Ese es el link web del MVP.**
25. En Vercel → **Settings → Environment Variables**, agrega `VITE_PUBLIC_APP_URL` = ese link. Luego **Deployments → ⋯ → Redeploy**. Así, los QR impresos abren el equipo directo desde la cámara del celular.
26. Opcional, si dejaste activa la confirmación de correo: en Supabase → **Authentication → URL Configuration → Site URL**, pega el link de Vercel.

> **Importante:** imprime las etiquetas QR **desde el link de Vercel**, no desde localhost. Un QR hecho en localhost no abre en otros celulares.

## Paso 9 · Probar en el celular

27. Abre el link de Vercel en el celular → inicia sesión → **Escanear QR del equipo** → permite la cámara → escanea una etiqueta impresa.
28. También puedes escanear el QR con la cámara normal del celular: abre BioTrack directamente en ese equipo.

## Paso 10 · Generar el APK (Android), opcional

29. Instala **Android Studio**.
30. En la terminal del proyecto:
    ```
    npm run build
    npx cap add android
    ```
31. Abre `android/app/src/main/AndroidManifest.xml` y agrega antes de `<application`:
    ```xml
    <uses-permission android:name="android.permission.CAMERA" />
    ```
32. Ejecuta `npm run android`. En Android Studio: **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. El APK queda en `android/app/build/outputs/apk/debug/`.

## Paso 11 · Prueba con 5 usuarios

33. Usa `docs/user-testing.md`: tareas, tiempos, dificultades y qué cambiaron después.

---

## Guion corto de demo (2 minutos)

1. Inicio: la dona y las tarjetas muestran 2 equipos **No aptos para uso** y la alerta roja. Toca el rojo de la dona para filtrarlos.
2. **Escanear QR del equipo** → escanea EQ-002 → aparece la tarjeta roja **No apto para uso** y la app lo dice en voz alta.
3. **Registrar mantenimiento** con fecha de mañana → la app lo rechaza (regla de salud).
4. **Registrar mantenimiento** con fecha de hoy → pasa a **Apto para uso**, con confeti.
5. **Reportar incidente** → la IA sugiere → **Confirmar clasificación**.
6. Pestaña **Reporte** → **Imprimir / Guardar PDF**: el reporte mensual para la auditoría.

## Problemas comunes

| Problema | Solución |
|---|---|
| “Falta configurar” al abrir | Falta el archivo `.env` (local) o las variables en Vercel. |
| “No se pudo conectar con el servidor” | La Edge Function no se llama exactamente `api`, no está desplegada, tiene activado *Verify JWT with legacy secret*, o el proyecto de Supabase está pausado. |
| “Correo o contraseña incorrectos” con datos correctos | Revisa que la URL de Supabase esté copiada exacta (paso 14). |
| “Cuenta creada. Revisa tu correo…” | Desactiva **Confirm email** (paso 12) o confirma desde el correo. |
| La cámara no abre | Usa el link de Vercel (HTTPS) o localhost, y da permiso a la cámara. |
| El QR impreso no abre en el celular | Se imprimió desde localhost. Imprímelo desde el link de Vercel (paso 25). |
| Proyecto pausado | Supabase pausa los proyectos gratis sin uso; pulsa **Resume project**. Revisa que esté activo antes de presentar. |
| La IA no sugiere nada | Falta `ANTHROPIC_API_KEY` en Secrets. La app funciona igual sin ella. |
| La voz no habla o habla en inglés | Revisa que el botón 🔊 esté activado y que el navegador tenga una voz en español (Chrome la trae). |

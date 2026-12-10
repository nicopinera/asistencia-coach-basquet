# Configuración de producción

`supabase/config.toml` sólo configura el Supabase **local**. El proyecto de la nube se configura a
mano en el dashboard. Cada vez que cambie algo de Auth en `config.toml`, hay que replicarlo acá.

> No usar `supabase config push` para esto: subiría el `site_url` local (`http://localhost:3000`)
> a producción y los links de los emails dejarían de funcionar.

## Supabase (dashboard del proyecto)

### Authentication → URL Configuration

| Campo         | Valor                                                             |
| ------------- | ----------------------------------------------------------------- |
| Site URL      | URL de producción de Vercel (ej. `https://<proyecto>.vercel.app`) |
| Redirect URLs | `https://<proyecto>.vercel.app/**`                                |

**Redirect URLs es obligatorio:** después de verificar el link del email, Supabase redirige a
`/auth/confirm` de la app; si esa URL no está en la lista, redirige al Site URL y el login o la
recuperación fallan. El Site URL es el destino por defecto: si queda en `localhost`, los links de
producción apuntan a la PC de cada usuario.

### Authentication → Sign In / Providers → Email

| Opción                  | Valor    | Equivalente local                          |
| ----------------------- | -------- | ------------------------------------------ |
| Confirm email           | Activado | `[auth.email] enable_confirmations = true` |
| Minimum password length | 8        | `[auth] minimum_password_length = 8`       |

### Emails

Se usan las **plantillas y el servidor de email por defecto** de Supabase (en inglés; para
personalizarlas hace falta un SMTP propio). El servidor por defecto tiene un límite muy bajo de
emails por hora y es para pruebas: antes de tener usuarios reales, configurar un SMTP propio.

## Vercel

No requiere cambios para US-102: las variables `NEXT_PUBLIC_SUPABASE_URL` y
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` ya están cargadas (tipo **Config**, entornos Production y
Preview).

## GitHub Actions: keepalive y backup

Dos workflows cuidan el proyecto de Supabase (US-307, D-35):

- `keepalive.yml`: todos los días (09:17 UTC, 06:17 en Argentina) hace un `GET` a la API REST
  con la clave publicable. La consulta llega a PostgreSQL (RLS devuelve `[]`) y eso evita que
  Supabase Free pause el proyecto después de 7 días sin actividad.
- `backup.yml`: todos los lunes (07:43 UTC, 04:43 en Argentina) hace un `supabase db dump` en
  tres archivos (roles, esquema y datos), los comprime, los cifra con GPG (AES-256) y los sube
  como artifact por **90 días** (unos 13 backups semanales). El repo es público: el backup sólo
  se sube cifrado.

### Secretos en el environment `production`

Se cargan en GitHub → Settings → Environments → `production` → Environment secrets, junto a los
que ya usa `deploy-db` (`SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_ID`, `SUPABASE_DB_PASSWORD`).

| Secreto                    | Valor                                                          |
| -------------------------- | -------------------------------------------------------------- |
| `SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → **Publishable key**   |
| `BACKUP_PASSPHRASE`        | Una clave larga al azar, por ejemplo `openssl rand -base64 32` |

La publishable key (`sb_publishable_...`) es la misma que `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` de
Vercel; es pública (la usa el navegador), pero se guarda como secreto para no dejarla en el repo.

**Guardar `BACKUP_PASSPHRASE` en un gestor de contraseñas.** Sin ella los backups no se pueden
abrir: GitHub no la muestra después de cargarla y no hay forma de recuperarla. Si se cambia, los
backups viejos siguen necesitando la clave anterior.

### Ejecutar a mano

GitHub → Actions → "Keepalive Supabase" o "Backup Supabase" → **Run workflow** (rama `main`), o
desde la terminal:

```sh
gh workflow run keepalive.yml
gh workflow run backup.yml
gh run list --workflow backup.yml   # para ver el run-id
```

### Descargar y descifrar un backup

El artifact se llama `supabase-backup-AAAA-MM-DD` y contiene un único archivo `.tar.gz.gpg`:

```sh
gh run download <run-id> -n supabase-backup-AAAA-MM-DD
gpg --decrypt supabase-backup-AAAA-MM-DD.tar.gz.gpg | tar xz
```

`gpg` pide la `BACKUP_PASSPHRASE` y deja `roles.sql`, `schema.sql` y `data.sql`. Esos archivos
tienen datos de menores y teléfonos de tutores: no subirlos a ningún lado y borrarlos al
terminar.

### Restaurar en un proyecto nuevo

Según la guía de Supabase "Backup and restore using the CLI":

1. Crear el proyecto nuevo y copiar su connection string (botón **Connect** del dashboard; la
   del _session pooler_ funciona en redes sin IPv6).
2. Restaurar en orden roles, esquema y datos, en una sola transacción. Los datos se cargan con
   `session_replication_role = replica` para que los triggers y las foreign keys no frenen la
   carga:

   ```sh
   psql \
     --single-transaction \
     --variable ON_ERROR_STOP=1 \
     --file roles.sql \
     --file schema.sql \
     --command 'SET session_replication_role = replica' \
     --file data.sql \
     --dbname "<connection string>"
   ```

`data.sql` incluye los datos de `auth` (usuarios, necesarios porque `clubs.coach_id` apunta a
`auth.users`) y de `storage`. No incluye `supabase_migrations` (el historial de migraciones): si
el proyecto nuevo pasa a ser el de producción, marcar las migraciones como aplicadas con
`npx supabase migration repair --status applied <versiones> --remote=<ref-nuevo>` antes del
próximo `deploy-db`, o va a intentar aplicarlas de nuevo.

### Si algo deja de correr

- Un keepalive en rojo es la señal para mirar: la API no respondió y el proyecto puede estar
  pausado (se reactiva desde el dashboard de Supabase).
- En repos públicos, GitHub **desactiva los workflows programados después de 60 días sin
  actividad en el repo**. Se vuelven a activar desde la pestaña Actions → el workflow → **Enable
  workflow**.

## Verificación en producción

1. Registrarse en `https://<proyecto>.vercel.app/registro` con un email real.
2. Llega el email (en inglés) y, al hacer clic, se vuelve al dominio de Vercel (no a `localhost`).
3. Al hacer clic, se llega a `/clubes` con "Hola, <email>".
4. Recuperar contraseña: el link lleva a `/nueva-contrasena`.

# Estado del proyecto YIBO

Este archivo es la fuente de verdad viva del avance. Los documentos `BASELINE_*`
son históricos y los ADR registran decisiones; ninguno sustituye este tablero.

## Phone beta review — January 1, 2027 UTC

Local software through `e0135c2` passed 972 tests, both typechecks and the build.
One opt-in live OpenAI test was skipped. Review the [current release evidence](PRODUCTION_RELEASE_ACCEPTANCE.md)
and [phone guide](BETA_PHONE_TEST.md) before another call. The earlier isolated
booking, single move and cancellation required customer repair. Fresh live
acceptance, Linux CI on the new SHA and AWS recovery evidence are still open.
No deployment or routing change was made.

## Linux beta validation passed — December 31, 2026 (historical)

- Owner approved publication; `codex/beta-readiness-audit` is now on GitHub.
- Exact commit `5dc2b9d`: Ubuntu/Linux x64, Node 22.13.0, pnpm 11.19.0;
  frozen install, **952/952 offline tests in 113 files**, both typechecks/build pass.
- [Successful Release gate run 53](https://github.com/AlanCole1234/YIBO_AI_RECEPTIONIST/actions/runs/53051154010).
  No Linux failures or runtime changes were needed.
- Ready for controlled candidate live testing; not live-accepted or released.
  Working 7001 has not been switched to the candidate. No deploy, merge, routing,
  credentials, AWS or appointment changes. The publication blocker below is historical.
- [Evidence and ordered live-test sequence](BETA_READINESS_AUDIT_2026-12-31.md).

## Commit review follow-up — Linux CI awaiting publication approval

- `ae87c71` validates Google token-response shape/expiry before saving grants and
  adds healthy-heartbeat/shutdown regressions. **952/952 offline tests**, both
  typechecks and dashboard build pass locally.
- `3ee2bf2` prepares Ubuntu CI on this isolated branch, with live-provider tests
  explicitly excluded. No local Linux container runtime is available.
- GitHub publication was blocked by automatic approval review pending explicit user
  approval to publish to the public repository. No push or Linux run occurred.
- Candidate live testing is not declared ready pending Linux results. 7001, routing,
  AWS and existing data remain untouched. See the current audit follow-up below.

## Beta release audit — December 31, 2026 (current checkpoint)

- Isolated branch `codex/beta-readiness-audit`, based on `6807006`; original phone
  checkout, reviewed work, 7001 service, accounts and appointments preserved.
- `a695a00`: ARI heartbeat/reconnect and ownership handling, live socket readiness,
  fail-closed Calendar availability, complete route checks and bounded Google HTTP.
- `2902241`: reject invalid production origin/callback/ARI/storage/safety settings.
- **942/942 offline tests in 113 files**, backend/dashboard typechecks and production
  dashboard build pass on Mac ARM64 / Node 26.7.0. No fresh Linux or provider test.
- **Not released / not live-accepted.** Historic staging Calendar acceptance stands;
  current grants, hosted real microphone, exact-candidate phone playback/recovery,
  unattended AWS telephony and production restore/acceptance remain unverified.
- The historical tables below record earlier milestones, not current live-host
  state. DEPLOY-001 remains open for production/unattended phone, although separate
  AWS website/API staging and historical backups have been completed.
- [Current audit, fixes, evidence and ordered next actions](BETA_READINESS_AUDIT_2026-12-31.md).
  No push, merge, deployment or live configuration changes in this checkpoint.

## AWS Voice Lab autenticado: activado con aprobación — 11 de noviembre de 2026

- Opt-in `YIBO_HOSTED_VOICE_LAB=1`; dashboard de producción usa WSS same-origin
  `/api/voice-lab/stream`, cookie/roles/tenant/Origin existentes y revocación.
  Harness, runtime, DB y lifecycle compartidos; ningún puerto nuevo ni segundo
  proceso. Canal `voice_lab` explícito sin tools de developer; phone no cambia.
- Una preview simultánea, buffers limitados, cierre por logout/desconexión/stop,
  goodbye tras playback drain. Estado desactivado visible; configuración por
  defecto conservada. Gateway telefónico instalado bloquea la preview hosted.
- Perfil staging `voice-lab-test` activo: misma DB Google-test/grant, OpenAI
  server-only, sin email/PBX. Perfiles previos siguen rechazando OpenAI/preview.
- Validación sintética local y browser de build con WAV silencioso. No se inició
  ninguna sesión OpenAI real durante la activación. Evidencia y prueba manual en
  [HOSTED_VOICE_LAB_ACCEPTANCE.md](HOSTED_VOICE_LAB_ACCEPTANCE.md).
- **135/135 tests focales locales**, más **154/154 tests Linux en 15 archivos**
  (incluyen 19 de backup), ambos typechecks y build pasan. Node 22.23.4 x86-64 en
  AWS; 492 archivos fuente coinciden. No se repitió la suite completa sin necesidad.
- Activo **`d5eb70ef0f707f62c51da2ebb982d7d5b09e1606`**, rollback `eb9af24`
  retenido. Backups cifrados pre/post switch pasan; ambas DB, owner/grant/historial
  preservados. Sólo restart API; Caddy/config pública intactos y timer restaurado.
- **12/12 checks HTTPS/WSS públicos** pasan. Owner reingresa; browser autenticado
  muestra Ready, modelo/voz guardados y Calendar conectado. Preview idle cierra a
  120s, nueva preview conecta; 0 tokens/tools/costo/calls. Sin errores de consola
  ni overflow a 582 px. No se inició micrófono/WAV ni se repitieron writes Google.
- Recovery privado cifrado/restaurado **3/3 archivos idénticos** a las 18:33 UTC;
  backup programado de DB 18:02:30 UTC con SHA activo. API/Caddy/timer habilitados.
- **Pendiente voz real iniciada por el owner**: credencial/modelo/billing OpenAI,
  conversación, confirmaciones, costo y cleanup. Luego handover telefónico con
  aprobación separada; todavía no es lanzamiento a clientes. Base AWS $13/mes sin
  recursos nuevos; OpenAI separado, créditos no releídos. Main/PBX/7001/Cloudflare
  y OAuth original intactos.

## AWS staging: release UI activado con aprobación — 9 de noviembre de 2026

- Activo **`eb9af245124f0e4c151655da06a3f729fb413202`**; rollback `0f55c44`
  conservado. Fuente exacta: 489 archivos verificados, sin secretos ni cambios
  adicionales a los seis archivos revisados.
- Linux x86-64 / Node 22.23.4: **77/77 tests**, ambos typechecks y build pasan.
  **6/6 checks HTTPS públicos** pasan; JS servido coincide con el build validado.
- Backups cifrados anterior/posterior pasan (20:14:46 / 20:14:51 UTC). Esquemas y
  contenido de ambas DB, owner, grant Google e historial idénticos tras el restart.
  Config backend/public/Caddy intacta; sólo SHA de backup actualizado, restart API.
- API/Caddy/timer activos y habilitados; siguiente backup programado 21:04:03 UTC
  al verificar. Sin recursos nuevos, PBX/7001, main ni datos de producción.
- Browser autenticado completado: owner entra con la misma contraseña; lectura
  fresca verifica Calendar para default y ambos profesionales, Home Connected.
  Quick booking acepta email vacío, muestra validación y conserva teléfono
  normalizado/opt-out tras reload. Sólo un cliente sintético nuevo, sin cita,
  evento Google ni email. Historial cancelado previo conservado.
- Backup cifrado post-browser pasa **20:27:04 UTC**. Sin restart/código adicional;
  siguiente gate: Voice Lab hosted autenticado y aceptación real de voz, con
  aprobación separada para proveedores/handover. Base $13/mes sin cambios;
  créditos no releídos. No se repiten escrituras Google ya verificadas.
  [Evidencia y rollback](AWS_STAGING_GOOGLE_ACCEPTANCE.md).

## AWS staging: dos correcciones UI verificadas localmente — 9 de noviembre de 2026

- Connect intentaba navegar con `busy=true`; el guard real `beforeunload` bloqueaba
  la salida. Se termina la petición antes de navegar, conservando el guard.
- Quick booking omite email opcional vacío, conserva idioma/opt-out y muestra
  errores de selección. Sólo dos handlers Vue; dominio/backend de clientes y
  notificaciones, APIs, esquema y dependencias sin cambios.
- Ocho regresiones nuevas ejecutan los handlers SFC reales; cuatro casos fallaban
  antes del fix. **38/38 tests focalizados**, ambos typechecks y build pasan en Mac
  ARM64 / Node 26.7.0. Browser sintético local confirma email vacío, error visible
  y navegación OAuth sin bloqueo; servidor temporal cerrado.
- Commit separado preparado para revisión/activación aprobada. **No desplegado**:
  staging sigue `0f55c44` con Google real ya verificado. Antes del switch: checks
  Linux y backup; preservar DB/grant/config, sólo restart API y SHA de backup.
  No main, PBX/7001, producción ni recursos/costos nuevos.
  [Causa, validación y propuesta de activación](AWS_STAGING_GOOGLE_ACCEPTANCE.md).

## AWS staging: Google real verificado y limpio — 9 de noviembre de 2026

- Owner autenticado; consentimiento Google concedido tras aprobación explícita
  separada de ambos permisos. Callback HTTPS correcto y dashboard **Connected**.
  Default y ambos profesionales comparados con el ID privado verificado de
  **YIBO AWS STAGING TEST**, America/Chicago; todos **Access verified**.
- **5/5 checkpoints con Google real** pasan, seis mutaciones por Office schedule:
  dos citas sintéticas el 9/nov (09:00 y 10:30 CST), A movida a 09:30 y luego 10:00,
  cancelación de A y después B. IDs originales conservados, vecino/ETag sin cambios
  hasta su cancelación intencional, sin duplicados y **cero eventos activos de prueba**.
- Verificación independiente Google GET + SQLite read-only después de cada paso:
  identidad/ownership, timezone/instantes/duración, conjunto exacto de eventos e
  historial. Notificaciones **SKIPPED**, opt-in desactivado; datos sólo sintéticos.
  Historial cancelado preservado, sin inspección/cambio de calendarios personales.
- Backup cifrado posterior pasa **9/nov 05:53:17 UTC**; API/Caddy/timer activos.
  Nueva lectura de historial/mappings **9/nov ~14:25 UTC** confirma persistencia y
  acceso sin nuevo consentimiento. No restart, deployment ni recursos nuevos.
- Pendientes UI: email opcional vacío se envía como `""` y falla silenciosamente;
  Connect no navegó en el navegador integrado, aunque la URL del endpoint existente
  completó OAuth en otra pestaña. Causa exacta de navegación aún no demostrada.
  Corregir/verificar sólo esos flujos antes de aceptación de voz alojada.
- Release sigue **`0f55c44`**, con **114/114 tests Linux**, ambos typechecks/build
  previos; no repetidos para docs. Main, PBX/7001, OAuth original, Cloudflare y
  producción intactos; $13/mes base, crédito no releído. Testing OAuth de siete días
  y aceptación real de voz/teléfono siguen pendientes. No listo para clientes aún.
  [Evidencia, límites y siguientes correcciones](AWS_STAGING_GOOGLE_ACCEPTANCE.md).

## AWS staging: Google-test activado, consentimiento pendiente — 8 de noviembre de 2026

- Activación explícitamente aprobada y completada en el host existente. Release
  **`0f55c44c8cb50344a9bac38b22b75f5d564d728b`**; rollback **`f38de13`** preservado.
  Sin cambios de código de aplicación, dependencias, esquema ni nuevos recursos.
- Linux x86-64 / Node 22.23.4 / pnpm 11.19.0: install frozen-lockfile, **114/114
  tests en 13 archivos**, ambos typechecks y build de producción pasan. 488
  archivos tracked comparados con el commit exacto después del build.
- Credenciales OAuth staging transferidas mediante entrada SSH sin eco; token key
  nuevo, campos privados 0600 y ambos guards verificados. Perfil explícito
  `google-calendar-test`, DB nueva `staging-google-us.sqlite`, mapping exacto al
  calendario **YIBO AWS STAGING TEST**, America/Chicago. Sin grants ni citas aún.
- Identidad/hash/roles de un solo owner copiados privadamente y verificados; misma
  contraseña, DB sintética original preservada. Migrations/seed existentes usados;
  no clientes, citas, llamadas, eventos ni grants anteriores copiados.
- Backup cifrado del DB anterior y del nuevo pasan. Material de recuperación Google
  cifrado en el repositorio existente y restaurado/comparado sin mostrar claves;
  usa la contraseña restic ya guardada por el owner en su nota bloqueada.
- Sólo API detenida/iniciada y timer de backup pausado/reanudado; timer activo y
  habilitado. Origin/Caddy sin cambios de bytes ni reload. **5/5 checks públicos**
  pasan, incluyendo `/api/health` con JSON esperado; voz/ARI siguen privados.
- Main, producción, PBX/7001, OAuth/eventos Google existentes y Cloudflare intactos.
  Base AWS $13/mes; no nueva lectura de crédito. Owner debe volver a iniciar sesión
  privadamente y conceder Google por separado antes de la prueba real.
  [Activación, validación, recuperación y gates restantes](AWS_STAGING_GOOGLE_ACCEPTANCE.md).

## AWS staging: preflight read-only y renovación verificados — 8 de noviembre de 2026

- Release y proceso activo coinciden en **`f38de13`**; API/Caddy/timer activos y
  habilitados. Perfil sintético, runtime in-memory, loopback 3000 y origin correcto.
  Credenciales Google/OpenAI/telefonía ausentes; no activación realizada.
- SQLite sintético: `quick_check=ok`, DB Google propuesta aún inexistente. Backup
  apunta al DB/SHA activos; ejecución automática exitosa **19:04:22 UTC**.
- **5/5 checks HTTPS públicos pasan**: dashboard/health 200, auth anónimo 401,
  voice/ARI 404. Renovación natural del hostname confirmada por Caddy
  **13:28:06 UTC**; certificado público vence **15 noviembre 04:29:33 UTC**.
  Gate anterior de renovación cerrado; sin forzar emisión ni restart.
- Preparado procedimiento de DB nueva con una sola identidad/roles del owner,
  preservando contraseña y DB anterior. Todo sigue pendiente de aprobación AWS.
- Sólo documentación; sin servicios, datos, secretos, main, PBX ni costos nuevos.
  Próximo paso: aprobación de instalación privada del client Google ya creado,
  perfil/DB de staging separado y restart exclusivo de API; luego consentimiento
  Calendar privado y prueba real. [Preflight y propuesta](AWS_STAGING_GOOGLE_ACCEPTANCE.md).

## AWS staging: OAuth Google separado configurado — 7 de noviembre de 2026

- Proyecto **`yibo-aws-staging`** creado con aprobación; Calendar API **Enabled**.
  Billing confirma **sin cuenta vinculada**. Sin trial ni hosting Google nuevo.
- App **YIBO AWS Staging**, **External / Testing**, con sólo un test user: la
  cuenta habitual aprobada del owner. Términos/política aceptados tras aprobación
  explícita; no se publica la app ni se concede acceso a calendarios aún.
- Un client **YIBO AWS Staging Web**, Enabled; callback persistido y leído de vuelta:
  `https://staging.getyibo.com/api/integrations/google/callback`. Sin origins JS.
  Sólo scopes existentes `calendar.events` y `calendar.events.freebusy` guardados.
- Credenciales nuevas conservadas privadamente en el Mac, fuera de Git (0700/0600),
  sin imprimir secretos. Schema/client/project/callback/lectura local verificados.
  Descarga JSON sin confirmación: valores visibles preservados en registro privado;
  copia temporal redundante eliminada tras comparar con la persistente.
- Sin transferencia a AWS, cambio de DB/config, restart, token key, consentimiento
  Calendar ni eventos reales. Proyecto/credenciales Google existentes, main,
  producción, PBX/7001 y Cloudflare intactos. Release sintético sigue `f38de13`.
- Sólo docs: revisión de diff/enlaces/secretos; **20/20 tests** previos del guard y
  typechecks/build conservados, sin repetición innecesaria. Próximo gate: preparar
  y aprobar activación AWS con DB separada, backup/rollback y custodia de claves;
  después consentimiento privado y prueba Google real create/move/cancel.
  [Evidencia y procedimiento](AWS_STAGING_GOOGLE_ACCEPTANCE.md).

## AWS staging: cuenta habitual y calendario aislado — 6 de noviembre de 2026

- El owner eligió explícitamente su cuenta Google habitual tras dificultades con
  el alta; sustituye la recomendación anterior de crear otra cuenta.
- Creado **YIBO AWS STAGING TEST**, America/Chicago, privado y compartido sólo con
  el owner. Calendario anterior **YIBO Test Appointments** y eventos existentes
  preservados. Ningún evento nuevo ni consentimiento OAuth realizado.
- Inventario Google Cloud: sólo **YIBO Development** visible. Formulario separado
  **YIBO AWS Staging** preparado sin enviar; creación de proyecto/client pendiente
  de aprobación. Sin billing ni cambios al proyecto existente.
- Los scopes actuales permiten acceso a eventos de otros calendarios de la cuenta;
  la selección de calendario en YIBO no restringe el permiso OAuth. Consentimiento
  informado y mapping exacto antes de activar pruebas reales. Guard no es allowlist.
- Sólo documentación/comentario del template actualizados; sin código ejecutable,
  despliegue, credenciales, DB, PBX/7001, main ni producción modificados.
  **20/20 tests** del guard pasan nuevamente; enlaces y campos secretos vacíos
  verificados. Typechecks/build previos conservan validez; no repetidos para docs.
  [Procedimiento y próximos pasos](AWS_STAGING_GOOGLE_ACCEPTANCE.md).

## AWS staging: perfil Google de prueba preparado — 6 de noviembre de 2026

- Preparado **sin desplegar**: `YIBO_STAGING_PROVIDER=google-calendar-test` permite
  sólo los campos Google revisados, callback HTTPS exacto y calendario secundario.
  El default sintético mantiene todas las prohibiciones actuales.
- Exige SQLite separado `staging-google-us.sqlite` y el mismo lock del host;
  conserva loopback, tenant/región, autenticación y bloqueo de voz/telefonía/email.
  Ningún cambio de lógica, adapter Google, esquema, permisos o scope OAuth.
- **20/20 tests** (10 existentes + 10 nuevos) pasan en Mac ARM64 con Node 22.23.4
  y 26.7.0; ambos typechecks/build pasan en Node 26.7.0. Linux aún pendiente antes
  de activar; no se repite suite completa para configuración de despliegue.
- Template privado vacío, procedimiento de cuenta/calendario/client separado,
  backup/rollback y custodia de claves documentados. No credenciales nuevas,
  consentimiento, escrituras Google ni cambios de servicios/DB/config en AWS.
- Sign-in de la cuenta Google de prueba aún sin verificar: sesión de alta vencida;
  sólo cuenta original observada. Página de acceso nueva abierta para el owner.
- Release activo continúa **`f38de13`** con proveedores reales apagados. Sin main,
  PBX/7001, Cloudflare, Google live ni recursos/costos nuevos.
  [Plan exacto y límites](AWS_STAGING_GOOGLE_ACCEPTANCE.md). Activación requiere
  aprobación separada después de verificar cuenta, proyecto y calendario.

## AWS staging: release actualizado y login verificado — 6 de noviembre UTC / 5 Denver

- Release activo **`f38de13`**, con retorno OAuth HTTPS corregido; rollback
  `282f5c7` preservado. Archivo exacto verificado y release inmutable instalado.
  Sólo restart de API y pausa temporal del timer; Caddy/origin/proveedores y
  esquema sin cambios. Backup env cambia únicamente el SHA del release.
- Linux x86-64, Node 22.23.4/pnpm 11.19.0: **111/111 tests, 13 archivos**, ambos
  typechecks y build de producción pasan. Sin repetir la suite completa.
- **18/18 checks HTTPS sintéticos** pasan: autenticación/roles/tenant/origin,
  disponibilidad, booking/replay/doble reserva, dos reschedules con mismo event ID,
  cancel/replay/historial y logout. Cuenta temporal desactivada y cita cancelada;
  readback SQLite confirmado. **Calendar simulado, no Google real.**
- Owner volvió a iniciar sesión privadamente tras el restart; agenda y slots
  visibles en **https://staging.getyibo.com**. Contraseña preservada.
- Backups cifrados antes/después del switch; siguiente backup programado exitoso
  **01:03:11 UTC** después de los tests. API/Caddy/timer activos y habilitados.
- Base AWS $13/mes sin nuevos recursos; crédito no releído. Sin main, producción,
  PBX/7001, Cloudflare ni Google live. [Evidencia y rollback](AWS_STAGING_RELEASE_UPDATE.md).
- Siguiente gate: procedimiento y aprobación de Google **staging** (guard/env,
  credenciales/callback y consentimiento), luego prueba real de create/retrieve/
  reschedule/cancel. Proveedores reales continúan apagados; Voice Lab y handover
  telefónico siguen gates separados. Renovación natural del hostname pendiente.

## AWS staging: dominio y HTTPS verificados — 5 de noviembre de 2026

- URL: **https://staging.getyibo.com**. Owner compró `getyibo.com` y aprobó
  únicamente A `staging` → `3.134.168.191`, TTL 600, backup y cambio de HTTPS/origin.
  DNS root/email existente preservado; aplicación sigue alojada en AWS.
- TLS válido, dashboard/health 200, auth sin sesión 401, voice/ARI 404. HTTP e IP
  HTTPS anterior redirigen al hostname nuevo. Login privado exitoso reportado por
  el owner; no se leyó la contraseña ni se afirma una nueva prueba autenticada
  automatizada. Certificado hostname vence 11 de noviembre 19:43:25 UTC.
- Guard sintético/Caddy pasan; API usa el nuevo origin. API/Caddy/timer activos y
  habilitados; backup programado exitoso a las 16:02:12 UTC. Rollback preservado.
- **10/10 tests focales** de staging pasan mediante Vitest ya instalado; pnpm
  inicial bloqueado por fetch de firmas del registry. Sin reducir verificaciones
  de dependencias. No cambios de código/build: no se repiten typechecks/build.
- Release sigue `282f5c7`, proveedores reales apagados, base AWS $13/mes sin nuevos
  recursos. Sin main, producción, PBX/7001, Cloudflare ni Google live.
- [Evidencia, rollback y límites](AWS_STAGING_DOMAIN.md). Siguiente gate separado:
  aprobación de actualización sintética `f38de13`, luego configuración/autorización
  Google staging revisada. La aprobación del dominio no activa proveedores reales.

## AWS staging: renovación TLS y actualización preparada — 2 de noviembre de 2026

- Primera renovación natural verificada desde HTTPS público: certificado nuevo
  emitido 1 de noviembre, vence 8 de noviembre 00:29:33 UTC. Dashboard/health 200,
  auth sin sesión 401, voice/ARI públicos 404; sin forzar renovación ni restart.
- Servicios/timer activos y habilitados; backup automático exitoso, 112 snapshots
  remotos, último de hace ~38 minutos; 53.49 GiB libres. Console: $98 de crédito,
  173 días de Free plan; sin recursos nuevos ni aumento de base $13/mes.
- Fix `f38de13`: **82 tests pasan en Node 22.23.4**, ambos typechecks y build pasan
  en Mac ARM64. Mismo Node de staging; no se afirma ejecución nueva en Linux x64.
  Archivo de 484 ficheros tracked preparado y comprobado, sin secretos/runtime DB.
- [Procedimiento exacto de actualización y rollback](AWS_STAGING_RELEASE_UPDATE.md)
  completado; **no aplicado**. Release activo sigue `282f5c7`, proveedores reales
  apagados. Sin cambios de código, main, PBX/7001, Cloudflare ni Google live.
- Owner solicita opciones de dominio/precio; selección, compra/DNS y activación
  real necesitan decisión/aprobación separada. No dominio inventado ni comprado.

## AWS: retorno OAuth HTTPS corregido en rama — 31 de octubre de 2026

- Reproducción local: estado firmado HTTPS rechazado (`null`/HTTP 400) antes de
  intercambio de tokens. OAuth recibe ahora el mismo dashboard origin configurado
  que la API; validación al emitir y al leer state, con localhost preservado.
- **40 tests OAuth/callback + 42 regresiones relacionadas pasan (82 total)**;
  24 casos nuevos. Ambos typechecks y build de producción pasan en Mac.
  Sólo credenciales ficticias, fetch simulado y SQLite en memoria.
- Fix **no desplegado**; staging sigue con release sintético previo, proveedores
  reales apagados. Sin main, cambios Google Cloud/OAuth live, PBX ni datos reales.
- TLS inicial aún vigente, renovación pendiente para 1 de noviembre. El callback
  real de Google necesita hostname controlado: no admite la IP pública como host.
  Después: despliegue revisado y autorización de proveedores; Voice Lab privado
  y handover telefónico siguen gates separados.
- [Contrato, pruebas y límites](HOSTED_GOOGLE_OAUTH_RETURN.md).

## AWS staging: evaluación de alarmas verificada — 31 de octubre de 2026

- Las tres alarmas incluidas están habilitadas y `OK`; primera evaluación diaria
  del bucket verificada. Entrega del email de prueba ya confirmada por el owner.
- HTTPS/health/auth/rutas privadas pasan. API/Caddy/timer activos y habilitados;
  68 snapshots off-host legibles, último de hace ~39 minutos al revisar.
  Backup programado exitoso, 53.51 GiB libres y cero errores Caddy en 24 horas.
- Renovación TLS aún pendiente: certificado inicial válido hasta 4 de noviembre
  17:52:47 UTC; logs de Caddy programan renovación para 1 de noviembre. Verificar
  certificado nuevo después de esa ventana, sin forzar emisión ni reiniciar.
- Console: $99 de crédito y 175 días de Free plan. Sólo auditoría read-only y
  documentación; sin cambios de configuración, código, servicios, datos o main.
- [Evidencia y siguiente comprobación](AWS_STAGING_OPERATIONS.md).

## AWS staging: revisión operativa y alertas — 30 de octubre de 2026

- HTTPS/health/auth y rutas privadas pasan; API/Caddy/timer activos y habilitados.
  Repositorio remoto legible: 25 snapshots, último de hace ~53 minutos al revisar.
  Disco libre 53.57 GiB; RAM disponible 1,440 MiB. Métrica diaria del bucket:
  0.04 MB de 5 GB; no representa un inventario instantáneo.
- Certificado inicial válido hasta 4 de noviembre 17:52:47 UTC; primera renovación
  natural aún pendiente. Sin errores Caddy en las seis horas anteriores.
- Tras aprobación explícita: tres alertas Lightsail creadas en Ohio, email
  verificado `Valid`, notificaciones ALARM/OK. Estado >0 durante cinco minutos;
  CPU >=80% durante quince minutos; bucket >=4 GiB con métrica diaria.
  Readback exacto pasa; estado/CPU `OK`, bucket aún `INSUFFICIENT_DATA`.
- Una prueba nativa `TestAlarm` termina `Succeeded`, sin provocar una caída.
  Owner confirmó recepción del email de prueba, distinto de la confirmación
  de suscripción ya completada. HTTPS/auth/rutas privadas pasan.
- Console actualizado: $99 de crédito, 176 días de Free plan y $1 de uso
  registrado; base aprobada $13/mes sin aumento. Sin nuevos recursos facturables.
- Cambios sólo en alertas/contacto aprobados y documentación; sin runtime,
  datos, secretos, servicios, main, PBX/7001 ni proveedores reales. No se repiten
  tests/typechecks/build de aplicación para este cierre operativo/documental.
- [Evidencia y límites de cobertura](AWS_STAGING_OPERATIONS.md).

## AWS staging desplegado y validado — 28–29 de octubre de 2026

- Aprobado y creado: un Lightsail Ubuntu 24.04 x86-64, 2 GB/60 GB, IP estática
  adjunta y bucket privado cifrado; base **$13/mes**, sin recursos adicionales.
- Release inmutable `282f5c7`; dashboard/API con HTTPS público válido, Fastify
  loopback y SQLite staging persistente. Proveedores reales siguen deshabilitados.
- Corregida selección del certificado para clientes IP sin SNI mediante
  `default_sni`; sin cambiar rutas API, lógica de negocio ni certificados cliente.
- **37/37 tests focales**, ambos typechecks/build en host y Mac; **17 checks**
  HTTPS/login/roles/tenant/appointments/restart/SQLite. Restore cifrado off-host,
  primer backup automático, crash recovery Caddy y reboot completo pasan.
- Owner completado el 29: contraseña ingresada privadamente, cuenta/rol activo
  verificado en SQLite, nuevo backup cifrado exitoso y login manual confirmado
  visualmente en agenda con slots disponibles. Sin leer/copiar la contraseña.
- Owner confirmó el 29 que guardó la clave de recuperación y los datos del
  repositorio en una Apple Note bloqueada y cerró el terminal privado. No se leyó
  la nota/clave ni se probó otro restore con esa copia; restore off-host previo
  permanece verificado. Check read-only: servicios activos y backup automático
  exitoso a las 17:04:32 UTC.
- Pendientes: primera renovación natural TLS, monitoreo operativo y gates de
  proveedores reales.
  No cambios en main, PBX/7001, Cloudflare, Google live ni bases de producción.
- [Evidencia y límites](AWS_STAGING_VALIDATION.md). Free plan observado el 28:
  $100 y 178 días restantes; la facturación puede reflejar el consumo con retraso.

## Histórico: AWS Lightsail staging preparado — 25 de octubre de 2026

- Inventario read-only Ohio: 0 instancias/vCPU usados, cuota 10 vCPU; 0 IPs estáticas,
  cuota 5; 0 buckets. `ubuntu_24_04` activo, listing oficial **x86-64**.
- Propuesta concreta: `small_3_0`, 2 GB/2 vCPU/60 GB/IPv4/3 TB, **$12/mes**;
  bucket privado 5 GB **$1/mes**; base **$13/mes**, $78 por seis meses completos,
  sin extras/tax/overages. Free plan observado $100 sin usar; vence 2027-04-23.
- Sin dominio: wrapper Caddy para certificado público de IP estática, perfil
  `shortlived`, manteniendo las rutas AWS existentes. Emisión/renovación reales
  pendientes. Sin DNS inventado, compra de dominio ni cambios de confianza browser.
- Templates sólo sintéticos: DB persistente `staging-us.sqlite`, preflight que
  rechaza proveedores/datos no staging, services con restart, backup consistente
  y cifrado, SSH browser-only y 80/443 públicos. Reutiliza código existente.
- **37/37 tests focales**, ambos typechecks/build Linux Node 22.23.4 y **7 checks**
  de Caddy/systemd/ingress pasan. Suite ARM previa 773 + 1 live omitido conservada;
  no se confunde con ejecución nativa x86/capacidad del host AWS aún no creado.
- Pendiente tras aprobación: primer boot x86, HTTPS real, metadata-auth de backup,
  restore off-host, reboot/browser y renovación. Voz/Calendar reales siguen gates
  separados; nada de PBX/7001/main/Cloudflare/OAuth/producción modificado.
- [Propuesta, archivos y procedimiento](../deploy/aws/lightsail/README.md).
  Próximo paso: aprobación explícita del host/IP/bucket/acceso antes de gastar
  créditos. Inspección usó console existente; no nuevo rol/sesión IAM ni secretos.

## AWS Linux ARM64 validado — hosting aún no creado — 25 de octubre de 2026

- Fuente `2232ade`, rama `codex/launch-integration-reviewed`, validada en VM local
  Ubuntu 24.04.5 ARM64, 2 vCPU/2 GiB, Node 22.23.4 y pnpm 11.19.0. Sin secretos
  live ni cambios runtime: **773 tests pasan, 1 live opcional omitido**, ambos
  typechecks, build, templates Asterisk y cost model pasan.
- **23 checks adicionales**: 14 API/Caddy/SQLite/backup/restore/restart, 5 Voice Lab
  WebSocket sintético y 4 reboot/autostart/persistencia. Browser muestra login;
  login y appointment CRUD probados por HTTP. Calendar real y voz humana pendientes.
- Sin defecto ARM64 encontrado. Corregida sólo regla de forwarding de la VM
  temporal; VM detenida al terminar y puertos liberados. Sesiones admin requieren
  nuevo login tras restart (comportamiento existente, no pérdida de cuenta/datos).
- Billing leído el 24: Free plan, **$100 sin usar**, $0 due/uso; vence plan
  **2027-04-23**. Expiry del crédito 2027-10-23 no extiende el plan.
- Estimación anterior con trial queda sustituida: no asumir descuentos adicionales
  en Free plan. EC2 ARM **$18.51–20.51/mes**; candidato económico Lightsail 2 GiB
  **$13–15/mes** con reserva. Antes de elegir Lightsail: revisar target/arquitectura,
  cuota y autenticación de backups. Ningún recurso o sesión IAM nueva creado.
- [Evidencia ARM64 y próximos gates](AWS_ARM64_VALIDATION.md),
  [costos/eligibilidad](AWS_ACCESS_AND_COST_REVIEW.md). Próximo paso: revisión
  read-only del candidato/hostname, propuesta concreta y aprobación antes de
  provisionar. Sin main/merge/deploy, PBX/7001/Calendar/Cloudflare/datos live.

## AWS costos Ohio verificados — acceso temporal expirado — 24 de octubre de 2026

- La sesión STS y el trust de 24 h expiraron según diseño; no renovados ni ampliados.
  Conexión read-only validada el día anterior; no se presenta como acceso activo.
- Tarifas públicas Ohio verificadas: t3.small $0.0208/h, t4g.small $0.0168/h,
  gp3 $0.08/GB-mes, snapshot standard $0.05/GB-mes e IPv4 $0.005/h.
- Candidato ARM 2 GiB + disco 20 GiB + IPv4: $6.25–8.25/mes con trial vigente;
  $18.51–20.51/mes después, incluyendo reserva pequeña $1–3. Trial publicado hasta
  2026-12-31, 750 h mensuales compartidas; aplicado en cuenta aún no verificado.
  Forecast ilustrativo de 182 días: $82.96–94.93, sin garantía de saldo suficiente.
- [Estimación, fuentes y riesgos](AWS_ACCESS_AND_COST_REVIEW.md). Próximo paso seguro:
  validar Linux ARM sin crear hosting; confirmar dominio, oferta/créditos/quota y
  backups antes de propuesta de recursos. Nuevo acceso IAM requiere aprobación.
- Sólo documentación y plantillas IAM sin secretos; no deploy, recursos pagos,
  upgrade, cambios PBX/7001/Calendar/datos live/main ni lógica de negocio.

## AWS read-only verificado — 23 de octubre de 2026

- Aprobación explícita del owner ejecutada: sólo rol `yibo-codex-audit`, política
  inline `YiboReadOnlyInventory` y una sesión STS de una hora. Trust exclusivo al
  rol de proyecto verificado, máximo 3600 s, trece acciones exactas y deny de todo
  lo demás. Sin modificar roles existentes ni copiar credenciales admin al Mac.
- Readback de trust/policies/duración correcto; **26/26 decisiones AWS** verificadas.
  Simulación inicial omitió contexto regional y recibió deny de Organizations;
  misma política con `aws:RequestedRegion=us-east-2` pasa. Ningún permiso ampliado.
- Sesión real verificada en CloudShell y Mac: identity/inventory pasan y
  `CreateVolume --dry-run` devuelve `UnauthorizedOperation`. No creación real.
  Perfil `yibo-audit`, archivos privados fuera del repo, sin default/admin ni
  renovación automática. Expira **2026-10-23 19:56:13 UTC**; nuevas sesiones bloqueadas
  por trust después de **2026-10-24 18:53:41 UTC**. Registro histórico tras expiry.
- Ohio: **0 EC2, 0 volúmenes EBS, 0 Elastic IPs**; VPC default y tres subnets.
  `t3.small` y `t4g.small` disponibles (2 vCPU/2 GiB), marcados Free Tier eligible;
  esto no confirma descuentos, créditos, cuotas ni hosting sin costo.
- Usuario informa Free plan y **$100**. Browser previo confirmó Builder ID/GitHub,
  proyecto Happy Path, **us-east-2**, **183 días** y MFA. Balance aún no verificado.
- Próximo gate: cotizar Ohio, trial ARM/tarifa posterior y compatibilidad, dominio,
  backups y runway real; luego aprobación explícita de recursos. Estimaciones
  anteriores de N. Virginia son históricas; las de Ohio arriba las reemplazan.
- [Autorización y pruebas](AWS_READ_ONLY_AUTHORIZATION.md),
  [costos y límites](AWS_ACCESS_AND_COST_REVIEW.md). Sin deploy, main, cambios de
  plan, PBX/7001/Calendar/datos live ni código runtime. JSON/diff validados; no se
  repitió suite de aplicación (último estado: 773 pasan + 1 omitido, tipos/build/CI).

## AWS preparado — cuenta y despliegue pendientes — 23 de octubre de 2026

- Integración aprobada conservada en `bca66a4`, rama `codex/launch-integration-reviewed`.
- El usuario necesita crear su cuenta AWS. No recursos, credenciales, DNS, costos
  nuevos ni infraestructura de producción configurados. Free plan sujeto al saldo
  y vencimiento real; no se presenta como hosting gratuito permanente.
- Preparada plantilla Caddy: dashboard estático y `/api` hacia Fastify loopback,
  mismo origen HTTPS, sin publicar Voice Lab/ARI. Reutiliza servicio Node, SQLite
  regional persistente y backups existentes; PBX DigitalOcean sigue intacto.
- Caddy 2.11.7 validado; **16/16 checks locales de proxy** (assets/SPA, API, cookies,
  Origin, errores, no-store, rutas privadas y backend caído). Suite final **773+1
  omitido**, ambos typechecks y build aprobados. Sin nuevas dependencias/runtime.
- [Plan AWS, variables, cuenta y gates](AWS_DEPLOYMENT.md). Próximo paso: crear
  cuenta, verificar créditos/expiry, confirmar dominio/región y aprobar propuesta
  concreta antes de provisionar. OAuth HTTPS y Voice Lab hosted aún pendientes.

## Integración revisada — 23 de octubre de 2026

- Rama aislada `codex/launch-integration-reviewed`: combina `701d434` (producto,
  office y booking hardening con compensación protegida) con `c642269` (PR #3
  revisado y correcciones de lock, snapshot y DST). `main` permanece intacto.
- Conflictos limitados al prompt y sus tests; preservadas reglas de negocio,
  precios, locale, confirmación y nuevas reglas de lanzamiento. Un test nuevo
  verifica su coexistencia. Sin sustituir dashboard ni módulos de office.
- **77/77 focales; 773 pasan y 1 live opcional omitido**. Typechecks backend/frontend,
  build de producción y validadores locales aprobados. Browser sintético verifica
  booking, dos reschedules, cancel, history, settings, móvil, roles y Voice Lab
  (dos sesiones, WAV picker real, costo, cierre único y sockets liberados).
- AWS es el destino solicitado ahora; Cloudflare queda como trabajo histórico
  preservado. No despliegue, main merge, cambio PBX/7001/OAuth ni datos live.
- Pendientes: cuenta/host AWS y aprobación de costo; retorno OAuth HTTPS limitado
  actualmente a localhost; Voice Lab alojado con WSS autenticado; restore remoto
  y aceptación real Calendar/teléfono. Fix telefónico `8db12d1` aún separado.
- Evidencia y límites: [integración combinada](launch/COMBINED_INTEGRATION.md).

## Estado de esta rama — endurecimiento final sobre main + launch candidate

- Base: `main` (`01dc29a7`, 27 de septiembre de 2026), que ya contiene el merge de final release hardening.
- Integrado aquí: `codex/yibo-launch-candidate` (`6ec8c020`, 4 de octubre de 2026), que diverge de main y aporta el arreglo de edición concurrente (`3046c82`) y el UX de producto.
- `codex/final-release-hardening`, `codex/release-blockers`, `codex/release-ops-closure` y `codex/recovered-work` no aportan commits ausentes de main.
- Los dos commits únicos de `codex/integrate-telephony-and-finish` ya viajan dentro del launch candidate.
- Los checkpoints de abajo se conservan de ambos padres. El más reciente describe el launch candidate; el de main describe el cierre de hardening ya integrado.

## Launch candidate — Worker público verificado, API pendiente — 4 de octubre de 2026

- URL real proporcionada por el usuario: **https://yibo-ai-receptionist.28rc9ktmdp.workers.dev**.
  HTTPS 200; HTML/CSS/JS coinciden por SHA-256 con el build del launch candidate.
  `/index.html` redirige 307 a `/` y termina en 200; SPA de appointments disponible.
- Browser muestra login y **Authentication is unavailable right now**. Health,
  auth/me, business y readiness devuelven **503 API_PROXY_NOT_CONFIGURED**, sin caché.
  Falta verificar `API_ORIGIN` y presencia del par Access; no es prueba de password
  incorrecto. Sin login, escritura, acceso a datos de pacientes ni calls a proveedores.
- Browser convierte HTTP a HTTPS y carga sin bucle, compatible con HSTS preloaded
  de `.dev`. curl/HEAD/GET sin HSTS reciben HTTP 200: no hay redirect de servidor;
  esa observación no se clasifica como fallo del browser. Sin cambiar configuración.
- Documentado `YIBO_DASHBOARD_ORIGIN` exacto; no aplicado. Host backend, API origin,
  restart/persistencia, monitoreo y restore off-host siguen pendientes. El error
  previo en la sesión Codex no demostraba ausencia del Worker o acceso del usuario.
- Preflight local más reciente **34/34** (28 proxy + 6 auth), typechecks backend,
  frontend y Worker, build y dry-run aprobados; sin upload. No se repitieron tras
  los GET públicos porque no cambió código. El worktree Cloudflare conserva sus
  borradores; no se creó otro Worker ni se cambió main/PBX/7001/Calendar/datos live.
- Próximo paso: inspeccionar bindings del Worker existente y concretar backend
  persistente aislado; reconciliar nombre/`workers_dev` antes de desplegar de nuevo.
  **DEPLOY-001 sigue abierto**. [Resultados y siguientes pasos](DEPLOYMENT_CHECKPOINT.md).

## Launch candidate — checkpoint 6 preparado, despliegue pendiente — 3 de octubre de 2026

- El usuario informó que **7001 funcionó** y autorizó avanzar a checkpoint 6.
  La reparación aprobada del 1 de octubre cambió sólo `yibo-audio-test` a Speex
  16 kHz; backup/reload/registro/aislamiento verificados. La ventana diagnóstica
  acabó sin captar la llamada posterior: no se declaran verificadas todas las
  variantes de ACCEPT-001. [Evidencia y límites](LAUNCH_7001_SPEAKERPHONE_REPAIR.md).
- VPS Asterisk inspeccionado **read-only** el 2 de octubre: Ubuntu 24.04, 1 vCPU,
  961.5 MiB RAM, 558.8 MiB disponibles, sin swap, 7.71 GiB libres. En reposo y sin
  llamadas; no demuestra margen bajo carga. Se recomienda **otro VPS para el backend**
  para preservar telefonía; sin instalar, redimensionar ni cambiar servicios/red.
- Reutilizadas las plantillas Node del borrador Cloudflare, dejando intacto su
  worktree. Worker configurado `yibo-dashboard`; URL pública, dominio y `API_ORIGIN`
  reales no constan en repo. Sin cambio/despliegue en Cloudflare.
- Inspección Cloudflare **read-only, 3 de octubre 19:57 UTC**: browser autenticado,
  una sola cuenta disponible; Workers & Pages sin proyectos, Domains sin dominios
  y Tunnels en pantalla inicial. CLI Wrangler sin autenticación. No identifica el
  despliegue informado por el usuario ni prueba su ausencia en otra cuenta/login.
  Se requiere URL pública existente o acceso a la cuenta propietaria antes de
  definir `API_ORIGIN`; sin crear recursos, modificar settings ni revelar secretos.
- Seguimiento GitHub: el check de `40f8942` enlaza **`yibo-ai-receptionist` en otra
  cuenta Cloudflare**, distinta del nombre local Wrangler `yibo-dashboard`.
  El login actual recibe Page not found/posible falta de acceso. El check terminal
  del 28 de septiembre fue failure; no demuestra el estado de un despliegue manual
  posterior. Cuenta/proyecto originales identificados, pero URL pública y settings
  siguen sin verificar. Sin retry, rename ni cambios de acceso/configuración.
- CLI operativo de backup/verificación/restore: SQLite online con WAL, rutas
  regionales explícitas, integridad/FK/región/checksums, restore sólo en directorio
  nuevo. No migra originales, inicia proveedores, sobrescribe archivos ni libera claims.
- Plantillas de servicio API y backup/timer, upload restic con errores seguros,
  timeout y conservación de snapshots/logs. No se instalaron/activaron; destino remoto,
  credenciales, retención y alertas requieren configuración del operador.
- **34 pruebas focales aprobadas (19 nuevas)**. Rehearsal real de SQLite sintético
  MX/US: conserva datos/configuración/identidad Google/historial/notificaciones,
  claves cifradas y login mediante Fastify; fuente main/WAL intacta. Restic se simula
  sólo en tests de ejecución/fallos: no se afirma upload/restore off-host real.
- **Typechecks backend/frontend y build de producción aprobados**; sintaxis shell
  aprobada. pnpm mantuvo verificación de firmas; el build necesitó acceso de red
  para esa verificación. No se repitió la suite completa: sin cambios a lógica de negocio.
- **DEPLOY-001 sigue abierto**: host nuevo, dominios, servicios/Linux, HTTPS/Access,
  pruebas del dashboard desplegado, monitoreo y backup remoto con restore real.
  [Plan, variables y procedimiento exacto](DEPLOYMENT_CHECKPOINT.md).
- `main`, servicio telefónico, 7001, Google/OAuth, datos de producción y subsistemas
  Customer Profiles/Email Notifications sin cambios. No se inició onboarding/piloto.

## Launch candidate — cierre browser sintético — 30 de septiembre de 2026

- Worktree reanudado **limpio en `2117c5d`**: no había cambios de implementación
  sin commit. Merge `6b82aa9`, fuentes Product `7078d49` / Operations `785389f`,
  concurrencia `3046c82` y Google real `a437ea2` conservados; no se reintegró nada.
- Browser aislado **3113/5381**, SQLite sintético y Calendar en memoria: secretario
  crea en Office, reprograma en Appointments y cancela en Office; mismo ID de cita
  y evento, revisiones 2→3→4, slot liberado, historial/timeline y emails SKIPPED.
- Settings guarda/persiste tras reload y recupera valores originales; catálogo,
  asignaciones, mappings, dos profesionales y roles owner/manager/secretary/read-only
  verificados. Layouts compactos **390 px** sin overflow en las pantallas revisadas.
- Voice Lab real UI/controller con fixture privado **5382/4319**: playback/interrupt,
  costo **$0.013128**, cierre único, segunda sesión en la misma página con contadores
  reiniciados y **< US$0.0001**, cierre duplicado/usage tardío ignorados, actividad
  navegable y sockets cerrados. Sin micrófono ni proveedor live; procesos temporales
  detenidos. Picker WAV quedó sin verificar por fallo del control de browser; se
  usaron botones temporales que invocan el mismo método de sesión, fuera del repo.
- **56/56 pruebas focales**, typechecks backend/frontend y build aprobados; sin
  cambios de runtime después. No se repitió la suite completa ya verde 679+1.
- Sólo documentación; sin main, Cloudflare, PBX/7001, Google/OAuth live, datos reales
  ni cambios a sistemas del compañero. No se encontró nueva regresión/concurrencia.
- Siguiente gate exacto del PDF: **checkpoint 5 / ACCEPT-001**, llamada humana real
  en ruta aislada verificada. Estado telefónico actual no inspeccionado; los apartados
  anteriores son snapshots fechados, no garantía de readiness actual. Se pausa aquí;
  deployment/restore/piloto no se adelantan. [Evidencia y límites](LAUNCH_BROWSER_ACCEPTANCE.md).

## Launch candidate — entorno telefónico aislado preparado — 27 de septiembre de 2026

- API nueva **3114 en standby**, sin conexión ARI ni requests a proveedores.
  SQLite privado/sintético nuevo, migración 11 y defaults de agente v4; sin datos
  reales copiados ni delivery de emails. Grant del Calendar de prueba verificado
  copiado desde almacén read-only y recifrado; fuente/.env originales intactos.
- RTP **50500–50509**: diez puertos disponibles en interfaz privada, bind/cierre
  sin paquetes. Configuración existente 40000–40020 intacta. Procesos 3000/4317 y
  aceptación anterior 3101/5274 conservan PID/listeners; no se reiniciaron.
- PBX read-only confirma permisos/módulo/rutas baseline y un contacto registrado
  del endpoint Linphone `yibo-audio-test`. Candidate 7001 preparado sólo localmente:
  un argumento Stasis de `yibo` a `yibo-accept001-isolated`; no aplicado al PBX.
- Health **200**, acceso admin sin sesión **401**, **29 pruebas focales aprobadas**
  en cuatro archivos de flujo telefónico/ARI/RTP. Sin cambios de código; no se
  repitieron typechecks/build/suite completa ya verdes para este runtime.
- **ACCEPT-001 sigue pendiente** de autorización separada para routing/activación
  aislada y llamada humana. RTP remoto, conversación, confirmación hablada y
  hangup real siguen sin verificar. [Propuesta exacta y guion](LAUNCH_ISOLATED_PHONE_ROUTE_PROPOSAL.md).
  Sin cambios a main, Google/OAuth live, rutas públicas ni subsistemas del compañero.

## Launch candidate — recuperación del dialplan PBX — 27 de septiembre de 2026

- Usuario aprobó expresamente el cambio de grupo y carga del módulo después del
  diagnóstico. Reparación completada a las **18:21:53 UTC**.
- Backup privado con metadata verificada en
  `/root/yibo-dialplan-permission-backup-20260927T182153Z-hwm70629`;
  backup previo conservado. Sólo grupo de `extensions.conf`: `root` → `asterisk`.
  Owner root, modo 0640 y SHA-256/contenido intactos; usuario del servicio ya puede leer.
- `pbx_config.so` cargado una vez y Running; contextos 7001/from-pstn coinciden
  con snapshots previos. 7001 y reglas públicas explícitas siguen en `yibo` normal.
  Mismo PID Asterisk, sin reinicio, reload global, edición de rutas ni otro cambio.
- ARI posterior **18:22:28 UTC**: cuatro GET HTTP 200, cero canales/bridges/apps.
  No se inició/reinició servicio YIBO normal. [Evidencia y procedimiento](PBX_DIALPLAN_RECOVERY_PROPOSAL.md).
- ACCEPT-001 pendiente: reconstruir entorno privado, aprobar por separado ruta
  aislada y llamada humana. Sin cambios de código/main/Google; no se repitieron
  suites/typechecks/build porque este checkpoint sólo registra la operación aprobada.

## Launch candidate — diagnóstico PBX previo a reparación — 27 de septiembre de 2026

- Reconexión Tailscale aprobada explícitamente y ejecutada sin flags/settings nuevos.
  Mac/PBX online, ruta privada restablecida; SSH y cuatro GET ARI HTTP 200.
- **Bloqueo reproducido**: `extensions.conf` es `root:root 0640`; el usuario
  `asterisk` no puede leerlo. `pbx_config.so` Not Running; contextos 7001/from-pstn
  ausentes de memoria. Archivo idéntico al backup de rollback, destinos `yibo` intactos.
- Cero llamadas/canales/bridges y ninguna aplicación ARI registrada al inspeccionar.
  Sin cambiar permisos, módulos, configuración, rutas o servicios del PBX.
- [Propuesta exacta pendiente de aprobación](PBX_DIALPLAN_RECOVERY_PROPOSAL.md):
  grupo del archivo a `asterisk`, conservando owner/mode/contenido; cargar únicamente
  el módulo inactivo. Activa contextos públicos existentes, por eso requiere permiso.
- Entorno aislado temporal anterior ya no contiene `.env`; reconstruirlo privadamente
  antes de habilitar ingress. RTP de prueba previsto 50500–50509, separado de 40000–40020.
- ACCEPT-001 sigue sin llamada real. Sin cambios de código, main o Google/OAuth.
  Validación documental/read-only; typechecks/build/suite previos siguen como evidencia.

## Launch candidate — preflight telefónico — 26 de septiembre de 2026

- RISK-001 `3046c82` y Google real `a437ea2` completos y respaldados.
- **ACCEPT-001 bloqueado**: SSH y GET ARI info/applications/channels/bridges
  agotan timeout desde esta Mac. Diagnóstico read-only adicional: Tailscale local
  `Stopped`, `WantRunning=false`, sin IP privada activa; tráfico PBX por gateway Wi-Fi.
  Perfil sigue autenticado, sin exit node. Esto no confirma caída del PBX ni resuelve
  la validación 7001. Dialplan actual y recursos activos siguen sin verificar.
- No llamada, subscription ARI, cambio de 7001/from-pstn, reload/restart ni nueva
  configuración. Se conserva el rollback previamente verificado.
- Propuesta pendiente de aprobación: reconectar perfil Tailscale existente con
  `tailscale up` sin flags ni cambios de settings; activa DNS/rutas privadas guardadas.
  No reconexión realizada. Después restablecer acceso PBX e inspección read-only,
  propuesta/permiso explícito para ruta aislada y llamada real del usuario.
  [Evidencia y pasos](LAUNCH_PHONE_PREFLIGHT.md). Despliegue/restore/piloto no iniciados.

## Launch candidate — Google real — 26 de septiembre de 2026

- **Checkpoint 4 completo**, código `3046c82` en `codex/yibo-launch-candidate`.
  Calendario existente **YIBO Test Appointments**, aplicación/SQLite privados nuevos,
  datos sintéticos y telefonía/Realtime/email deshabilitados.
- Grant existente refresca HTTP 200. Almacén original abierto sólo lectura, copia
  cifrada privada; sin cambiar OAuth, mappings, configuración live ni main.
- FreeBusy real → dos reservas → recuperar/verificar → dos reprogramaciones del
  mismo ID → rechazo de cancelación obsoleta sin request a Google → cancelar.
  HTTP 200/204; hora/zona local exactas, revisiones 2→3→4→5, sin duplicados.
- Vecino sintético intacto durante cambios/cancelación; los **15 eventos previos**
  conservan ID/etag. Limpieza verificada de ambas citas, estados locales CANCELLED,
  IDs originales conservados y cero claims pendientes.
- **38 verificaciones live y 31/31 pruebas Google focales aprobadas**. Typechecks,
  build y suite 679+1 ya verdes para este mismo código; checkpoint sólo documental.
- [Evidencia y límites](LAUNCH_GOOGLE_ACCEPTANCE.md). Siguiente gate: **ACCEPT-001**,
  llamada real por ruta aislada aprobada. 7001 permanece revertido; no se reintentó
  routing ni se simula una aceptación de voz. Despliegue/restore y piloto pendientes.

## Launch candidate — RISK-001 — 26 de septiembre de 2026

- **Checkpoint 3 completo** en `codex/yibo-launch-candidate`; conserva integración
  `6b82aa9` y regresión `1ce4b07`. Sin cambios a main ni configuración live.
- Cuatro carreras reproducidas antes de corregir: reprogramación tardía revivía
  cancelación local, outcome perdido, cancelación duplicada e historial desactualizado.
- Crear/reprogramar/cancelar/outcome comparten guardia de sucursal y releen dentro
  de ella. Migración 11 añade revisiones y claims SQLite entre procesos API/voz.
  UI y referencias de voz comparan versión; conflictos rechazan sin escritura externa
  ni reintento automático. Se mantiene el ID original y vecinos intactos.
- **15 pruebas nuevas; 679 aprobadas, 1 live opcional omitida**, 90 archivos aprobados;
  ambos typechecks/build. Copias MX/US 9→11, defaults/versiones, idempotencia y reopen.
- Browser sintético 3113/5381: dos pestañas Office/Product rechazan cancelación
  obsoleta, recargan hora actual y permiten cancelar tras revisión; dos cambios,
  una cancelación e intervalo liberado. Sin proveedores live.
- Claims no expiran: tras caída se reconcilia Google/local antes de liberar el claim
  exacto. Todos los writers deben actualizarse juntos; clientes HTTP legacy sin
  `If-Match` conservan compatibilidad, sin detección de intención obsoleta.
- [Contrato, evidencia y recuperación](APPOINTMENT_EDIT_PROTECTION.md).
  Siguiente gate del PDF: **Google real en calendario aislado**, después ACCEPT-001;
  7001 permanece revertido, sin nueva autorización de routing.

## Launch candidate — regresión completa — 25 de septiembre de 2026

- Integración `6b82aa9` respaldada en `origin/codex/yibo-launch-candidate`;
  ramas fuente `7078d49` / `785389f` conservadas. Sin cambios a main ni servicios live.
- **664 pruebas aprobadas, 1 live opcional omitida**, 88 archivos aprobados;
  ambos typechecks y build de producción aprobados.
- Fixtures RTP/PBX requieren sockets loopback fuera del sandbox. Dos scripts E2E
  históricos de rutas Calendar ahora confirman/persisten contacto antes de reservar;
  conservan todas sus verificaciones de identidad, vecinos, mapping, cambios y borrado.
- **Checkpoint 2 completo.** Siguiente paso del PDF: **RISK-001**, concurrencia de
  citas. Gates de Google real, teléfono, despliegue/restore y piloto pendientes.
  [Registro de validación](LAUNCH_CANDIDATE.md).

## Launch candidate — integración — 25 de septiembre de 2026

- Plan autorizado: `YIBO_Alan_Codex_Instructions.pdf`, leído completo (6 páginas).
  Rama dedicada **`codex/yibo-launch-candidate`**, creada desde Product/UX.
- Remotos verificados con fetch y `ls-remote`: Product/UX
  `7078d49e8ad312f2f4ab797ee184d2e933818297`; Business Operations
  `785389f3c6aea89c2f4d26ec1a7b433669f6b668`; integración telefónica
  `46ce7135a6e6118c14c387b103957868a672645e`, ya ancestro de Product/UX.
  Divergencia real al integrar: **10 commits Product/UX / 9 Operations**.
- Se conserva el checkout telefónico con sus cambios locales, ambos branches fuente,
  `main`, configuración de 7001, proveedores live y credenciales. Merge con dos
  padres; sin squash, reset, force-push ni despliegue.
- Integración conserva Appointments/Availability de Product/UX y Office schedule,
  Customers, Team availability, outcomes, notificaciones y roles de Operations.
  Mantiene políticas/overrides, precios redactados, readback configurable, locale,
  contacto confirmado, lifecycle Voice Lab y costos por sesión.
- Correcciones de integración: timeline verifica sucursal antes de devolver emails;
  controles legacy se normalizan antes del baseline de cambios sin guardar;
  acciones de oficina respetan estados/permisos visibles. OAuth conserva la sonda
  de eventos ya verificada e incorpora diagnóstico de revocación/API deshabilitada.
- **291 pruebas focales distintas aprobadas (18 nuevas)**, ambos typechecks y build.
  Browser aislado 3113/5381, SQLite sintético/calendario en memoria: crear en Office →
  historial Customers → reprogramar en Appointments → cancelar en Office;
  mismo registro, timeline/notifications `SKIPPED`, slot liberado y layout 390 px.
  No se iniciaron Google, Resend, Asterisk ni Realtime live.
- **Checkpoint 1 completo**; las verificaciones live históricas no certifican esta
  combinación. Próximo gate: regresión completa del candidato (checkpoint 2), después
  **RISK-001** (checkpoint 3). Google real, ACCEPT-001, despliegue/restore y piloto
  siguen pendientes según el PDF. [Evidencia y decisiones](LAUNCH_CANDIDATE.md).

## Product/UX — Appointments Calendar UI — 24 de septiembre de 2026

- **Checkpoint completo** en `codex/product-ux-improvements`; conserva `7510f7a`
  y todos los checkpoints anteriores. El usuario aceptó por ahora las comprobaciones
  manuales de Voice Lab y autorizó expresamente este alcance.
- Appointments ofrece día, semana y agenda; navegación por fecha, sucursal,
  profesional y citas canceladas. Muestra nombres del cliente/profesional, estado,
  zona local y precios históricos; incluye citas pasadas y estados que necesitan revisión.
- Reserva manual con cliente por teléfono reutiliza el find-or-create existente,
  Availability UI y los APIs actuales. Reprogramar/cancelar reutiliza el editor,
  políticas de aviso, validación de capacidad/slots, identidad del evento y Calendar.
- Nuevo read de calendario (máximo 31 días, sin truncar citas) reutiliza repositorios
  SQLite/in-memory, CustomerReader y configuración existente. Aislamiento de
  región/tenant/sucursal; sin migración, nuevo motor, Customer Profiles ni Email Notifications.
- **119 checks focales distintos aprobados** (26 nuevos), ambos typechecks y build.
  Browser aislado: crear → reprogramar → cancelar, persistencia al abrir otra página,
  mismo ID/evento sin duplicados, hora liberada, filtros, historial y layout móvil 390 px.
  Cita de prueba cancelada; configuración live, telefonía/7001, OAuth/Google y main intactos.
- [Alcance, API, evidencia, límites y puntos de integración](PRODUCT_UX_APPOINTMENTS_CALENDAR.md).
  Pendiente antes del piloto: smoke test de UI contra un Calendar de prueba real.
  Las citas conservan el contrato existente sin versión/CAS; no se promete protección
  nueva entre procesos o contra ediciones simultáneas.
- Siguiente checkpoint recomendado: **protección de conflictos al editar citas**
  para varios usuarios de oficina. No iniciado; coordinar contratos con el compañero.

## Product/UX — aceptación aislada de reglas de voz — 24 de septiembre de 2026

- `1184fff` se conserva. Siete conversaciones de audio sintético con Realtime real
  verifican precios/permisos, overrides, idioma, readback y configuración nueva por sesión.
- Reserva → reprogramación → cancelación local aprobadas sin revelar precios;
  ninguna cita de esta aceptación queda activa. No se utilizó Google ni telefonía live.
- `0994bf1` corrige eventos started etiquetados como failed y cierre cuando end_call
  precede al audio de despedida; fallo de despedida termina como error, sin espera infinita.
  Cuatro conversaciones posteriores terminaron automáticamente una sola vez.
- Guía de tools aclara fecha/rango ya soportados; prompt exige hablar en hora local
  conservando timestamps originales. Sin cambios al motor de agenda o parser.
- **127 checks focales aprobados**, ambos typechecks y build. Configuración sintética
  restaurada exactamente; captura deshabilitada; `main`, servicio telefónico y OAuth intactos.
- **Aceptación del usuario**: las comprobaciones manuales de cadencia, micrófono,
  barge-in y reinicio/audio son aceptables por ahora; no se afirman nuevas mediciones automáticas.
  [Matriz PASS / MANUAL REQUIRED, fallos observados y guion exacto](MODEL_CONFIGURATION_VOICE_ACCEPTANCE.md).
  El usuario autorizó después Appointments Calendar UI; resultado arriba.

## Product/UX — Model Configuration Pipeline — 24 de septiembre de 2026

- **Checkpoint completo** en `codex/product-ux-improvements`; `25eb2f4` y `904dc11`
  se conservan. Auditoría reutiliza AgentConfiguration v4 y negocio/sucursales v2.
- AI agent → Business rules expone precios y reserva/cancelación/reprogramación
  usando los permisos existentes. Precios permitidos por default para conservar
  comportamiento; al deshabilitarlos, prompt y resultados de herramientas lo aplican.
- Settings → Locations añade overrides opcionales de acciones, precios, idioma y
  readback. Herencia por default; una sucursal no puede habilitar permisos denegados
  por negocio/canal. Disponibilidad conserva las políticas ya implementadas en A/C.
- Persistencia, validación, tenant/contexto confiable, versiones y conflictos en los
  mismos APIs; sin nuevo almacén ni cambios a Customer Profiles/Email Notifications.
- **105 pruebas focales aprobadas (27 nuevas)**, ambos typechecks y build. Browser
  sintético: guardado/reload, aislamiento entre sucursales, validación, herencia,
  teclado y ancho móvil. Sin llamada/modelo live, Calendar/OAuth ni telefonía.
- [Campos/defaults/consumidores, evidencia y límites](MODEL_CONFIGURATION_PIPELINE.md).
  Aceptación de audio sintético completada después; el usuario aceptó por ahora la
  parte manual y autorizó Appointments Calendar UI (arriba). Sin merge a main.

## Product/UX — Checkpoint C — 23 de septiembre de 2026

- **Checkpoint C completo**: Availability UI usa sucursal/servicio/profesional,
  fecha y rango horario local; separa opciones solicitadas y alternativas con fecha/zona.
- Estados vacío/error/carga, selección explícita, limpieza al cambiar filtros y
  rechazo de respuestas antiguas. Reserva con la sucursal/instante seleccionados;
  abre la cita correcta y conserva la revalidación del dominio.
- Settings expone la política de sugerencias existente (habilitar, 1–14 días,
  1–5 alternativas) mediante el mismo API, permisos y CAS. Sin motor duplicado.
- **67 pruebas focales aprobadas (28 nuevas)**, ambos typechecks y build. Browser
  con datos sintéticos: dos sucursales, reserva/reprogramación/cancelación,
  persistencia de controles, teclado y ancho móvil verificados.
- [Alcance, contratos, pruebas y límites](PRODUCT_UX_CHECKPOINT_C.md). Sin cambios
  de producción, Calendar/OAuth, telefonía, `main` ni rama del compañero.
- Model Configuration Pipeline se completó después de C; ver el checkpoint superior.

## Product/UX — aceptación A/B — 23 de septiembre de 2026

- **Aceptación A/B completa**: UI de moneda/readback, conflictos entre pestañas,
  historial móvil/teclado verificados; el usuario confirmó que Voice Lab manual pasó.
- Corregido el título del editor de moneda a “Display currency”, sin cambiar precios.
- Evidencia y límites: [aceptación A/B](PRODUCT_UX_AB_ACCEPTANCE.md). Entorno aislado
  con datos sintéticos/calendario local; no implica aceptación telefónica o despliegue.
- Checkpoint C — Availability UI autorizado después de este cierre; completado arriba.

## Product/UX — Checkpoint B — 23 de septiembre de 2026

- **Checkpoint B completo** en `codex/product-ux-improvements`; `5e578fe` se conserva.
- Recent Activity conserva el historial, limita la altura a 14rem y permite inspeccionar
  entradas antiguas sin desplazamiento forzado; botón para volver a la actividad reciente.
- Dashboard Test y Voice Lab comparten un ciclo de sesión: finalización idempotente,
  limpieza de audio/socket/colas/timers y nueva prueba sin recargar ni perder configuración.
- Cierre automático mediante `end_call` existente y confirmación del navegador de que
  terminó la reproducción; eventos repetidos/manuales no generan otra respuesta.
- **96 pruebas focales aprobadas (33 nuevas)**, ambos typechecks y build de producción.
  Fixture de navegador verificado con 304 entradas, cierre automático/manual y reinicio.
- Aceptación de micrófono/modelo y UI móvil cerrada; ver [evidencia A/B](PRODUCT_UX_AB_ACCEPTANCE.md) y
  [alcance, estados, pruebas y riesgos](PRODUCT_UX_CHECKPOINT_B.md).
- Sin cambios a Asterisk/7001, servicio telefónico, OAuth, Calendar o `main`.
  Availability UI no se incluyó en B; se completó después como Checkpoint C.

## Product/UX — Checkpoint A — 23 de septiembre de 2026

- Rama separada: `codex/product-ux-improvements`, base `46ce713`.
- **Checkpoint A completo**: alternativas de disponibilidad configurables por sucursal,
  lectura de teléfono agrupada/dígito a dígito consumida por el agente y moneda de
  presentación USD/MXN/EUR sin conversión ni cambios de precios históricos.
- **136 pruebas focales aprobadas (27 nuevas)**, ambos typechecks y build de producción.
- Aceptación manual de voz/UI cerrada. Integración con el trabajo del compañero pendiente.
  Ver [alcance, configuración y resultados](PRODUCT_UX_CHECKPOINT_A.md).
- Sin cambios de Asterisk/7001, servicio telefónico, OAuth ni `main`. No se inició
  Checkpoint B dentro de A; B se documenta arriba. El estado de integración siguiente se conserva como checkpoint previo.

## Estado histórico — 22 de septiembre de 2026

- Roadmap de software completo hasta **REL-002** en `codex/integrate-telephony-and-finish`.
- Auditoría focal de negocio: **482 pruebas aprobadas, 1 live omitida**, ambos typechecks y build; guardia de rutas cubre desactivación.
- OAuth aislado recuperado desde autorización vigente; verificación corregida para scopes de eventos, 13 pruebas focales aprobadas. Callback nuevo y acceso a Cloud/MFA pendientes: [diagnóstico](GOOGLE_AUTH_DIAGNOSIS.md).
- **Prueba real todavía bloqueada** por ruta telefónica aislada; operaciones Google reales aún no verificadas. Riesgos de edición simultánea y búsqueda por IDs documentados en [readiness](BUSINESS_TEST_READINESS.md).
- Próximo paso: **ACCEPT-001 / DEPLOY-001**, operador del entorno objetivo; no equivalen a aceptación de producción ya realizada.
- Plan de operaciones iniciado en `codex/yibo-business-operations`: auditoría
  funcional e implementación agrupada completadas; typecheck, 477 pruebas y build
  de producción aprobados. La aceptación live permanece separada.
- Ver alcance, evidencia y límites en [auditoría final](RELEASE_CLOSURE_AUDIT.md). Sin merge a main ni despliegue.

### Checkpoint de hardening ya contenido en main — 27 de septiembre de 2026

## Estado actual — 27 de septiembre de 2026

- `main` contiene la integración de Business Operations y el cierre de bloqueantes de software para release.
- Merge de bloqueantes de software: `173dec1`; cierre operativo/documental posterior: `25de52c`.
- Último release gate verificado en GitHub Actions: instalación reproducible, typecheck, **482 pruebas aprobadas + 1 live omitida**, y build de producción aprobados.
- El runtime de release exige Node **>=22.13** para ser compatible con pnpm 11.19.
- El repositorio ya incluye preflight de producción, Dockerfile, healthcheck de contenedor, host configurable, documentación de despliegue y pruebas E2E sintéticas.
- Únicos gates que siguen abiertos: **ACCEPT-001 / OPS-007** (aceptación live) y **DEPLOY-001** (host/datos/backups reales). No pueden declararse DONE sin credenciales e infraestructura objetivo.
- Ver alcance, evidencia y límites en [auditoría final](RELEASE_CLOSURE_AUDIT.md) y [aceptación de producción](PRODUCTION_RELEASE_ACCEPTANCE.md).

### Checkpoint histórico previo — 21 de septiembre de 2026

- Roadmap de software completo hasta **REL-002** en `codex/integrate-telephony-and-finish`.
- Checkpoint final de ese corte: **477 pruebas aprobadas, 1 live omitida**, ambos typechecks y build de producción.
- En ese momento ACCEPT-001 / DEPLOY-001 seguían abiertos y aún no se había integrado todo a `main`.

## Historial de checkpoints verificados

- Fecha: 10 de septiembre de 2026.
- Rama y commit inicial: `main` en `7df03e4`.
- Estado inicial: árbol limpio y sincronizado con `origin/main`.
- Validación inicial: `pnpm typecheck` aprobado; 146 pruebas aprobadas y 1 omitida.
- Checkpoint 7 — Paneles administrativos: **cerrado** (UI-001 a UI-009 completos).
- Validación de integración: 306 pruebas aprobadas, 1 live omitida; ambos typechecks y build aprobados; reprogramación conserva el ID Google con etag y ownership.
- REL-002 cerrada el 20 de septiembre de 2026 tras verificar CLOSE-001/CLOSE-002 y repetir el checkpoint completo.
- Aceptación live y preparación del despliegue siguen a cargo del operador (ACCEPT-001 / DEPLOY-001).
- CLOSE-002 verificada el 20 de septiembre de 2026: guardia atómica impide cambiar calendario efectivo de citas no canceladas (incluidas pendientes/fallidas); sin migración de eventos ni esquema. 477 pruebas aprobadas, 1 live omitida; ambos typechecks y build. Ver `BOOKED_CALENDAR_ROUTES.md`.
- CLOSE-001 verificada el 19 de septiembre de 2026: end_call de sesión phone, respuesta/audio/drain y cola RTP final; interrupción cancela cierre, acciones pendientes/inciertas bloquean cierre. 465 pruebas aprobadas, 1 live omitida; ambos typechecks y build. Ver `CALL_COMPLETION.md`.
- REL-002 auditada el 19 de septiembre de 2026: documentación reconciliada; E2E-002 reabierta para dos compromisos previos no cubiertos. Aceptación live y preparación del despliegue tienen responsables explícitos. Ver `RELEASE_CLOSURE_AUDIT.md`.
- REL-001 verificada el 19 de septiembre de 2026: ensayo en copias privadas de ambas bases locales; 443 pruebas aprobadas y 1 live omitida, ambos typechecks y build. Fuentes sin citas/clientes: preservación de esos registros sólo cubierta con fixtures. Ver `REGIONAL_MIGRATION_REHEARSAL.md`; aceptación live pendiente.
- DOC-003 verificada el 19 de septiembre de 2026: arquitectura/diagrama actualizados, catálogo de configuración y runbooks de administración, diagnóstico, migración/recuperación; referencias históricas marcadas. 42 enlaces locales verificados, 12 pruebas focales, ambos typechecks y build aprobados. Sólo documentación; ensayo regional REL-001 y aceptación live pendientes.
- E2E-002 verificada el 19 de septiembre de 2026: 13 escenarios nuevos y 57 pruebas focales aprobadas; ambos typechecks y build aprobados. Listado/cambios/cancelación, transferencia, fallos Google/PBX/media y competencia por slot; sin cambios de producción. Ver `PHONE_OPERATIONS_E2E.md`; validación live pendiente.
- E2E-001 verificada el 17 de septiembre de 2026: 2 escenarios nuevos, 68 pruebas focales aprobadas; ambos typechecks y build aprobados. DID → sucursal/precio → disponibilidad → contacto → confirmación → cita → adaptador Google, con RTP local y proveedores simulados; llamada real pendiente. Ver `VOICE_BOOKING_E2E.md`.
- SEC-001 verificada el 17 de septiembre de 2026: 87 pruebas focales; suite completa 428 aprobadas y 1 live omitida; ambos typechecks y build aprobados. Aislamiento regional/tenant/sucursal, contexto confiable de tools, confirmaciones y ARI; ver `SECURITY_ISOLATION.md`.
- OBS-001 verificada el 17 de septiembre de 2026: 65 pruebas focales; suite completa 394 aprobadas y 1 live omitida; ambos typechecks y build aprobados. Logs correlacionados sin contenido personal, métricas acotadas y percentiles por llamada; ver `OBSERVABILITY.md`.
- UI-009 verificada el 17 de septiembre de 2026: 67 pruebas focales; suite completa 383 aprobadas y 1 live omitida; ambos typechecks y build aprobados. Avisos de borrador y guardado condicional atómico de configuración del agente; ver `OPTIMISTIC_EDITING.md`.
- UI-008 verificada el 17 de septiembre de 2026: 31 pruebas focales; suite completa 374 aprobadas y 1 live omitida; ambos typechecks y build aprobados. Lista por cliente/sucursal, snapshot histórico, cancelación y reprogramación; ver `APPOINTMENT_ADMINISTRATION.md`.
- UI-007 verificada el 17 de septiembre de 2026: 71 pruebas focales en 6 archivos, ambos typechecks y build aprobados. Mapeos de calendario por sucursal/profesional, fallback y verificación segura; ver `CALENDAR_ADMINISTRATION.md`.
- UI-006 verificada el 16 de septiembre de 2026: 69 pruebas focales en 8 archivos, ambos typechecks y build de producción aprobados. Catálogos, precios por sucursal, profesionales, asignaciones y horarios; ver `CATALOG_ADMINISTRATION.md`.
- UI-005 verificada el 15 de septiembre de 2026: 24 pruebas focales aprobadas, ambos typechecks y build de producción aprobados.
- Baseline recuperado verificado localmente: 270 pruebas aprobadas, 1 omitida; ambos typechecks y build aprobados el 15 de septiembre de 2026.
- Preservación local completa: `backup/alan-local-before-integration` (`54e4b9b`), backup remoto de `edd624e`, bundle privado verificado para ambos stashes y reflog. Ver `INTEGRATION_INVENTORY.md`.
- Checkpoint 7 cerrado: 383 pruebas aprobadas, 1 live omitida,
  ambos typechecks y build aprobados el 17 de septiembre de 2026.
- Verificación histórica: AGENT-004; `pnpm typecheck`, 223 pruebas aprobadas y
  1 omitida el 14 de septiembre de 2026.
- Verificación histórica: AGENT-005; `pnpm typecheck`, 227 pruebas aprobadas y
  1 omitida el 14 de septiembre de 2026.
- Verificación histórica: AGENT-006; `pnpm typecheck`, 235 pruebas aprobadas y
  1 omitida el 14 de septiembre de 2026.
- Verificación histórica: AGENT-007; `pnpm typecheck`, 237 pruebas aprobadas y
  1 omitida el 14 de septiembre de 2026.
- Verificación histórica: AGENT-008; `pnpm typecheck` y pruebas focales de
  agente, conversación, Realtime y PCM aprobadas el 14 de septiembre de 2026.
- Verificación histórica: AGENT-009; payloads de ambos modelos y rechazo previo
  a conexión aprobados; suite completa 243/243, 1 omitida y build aprobados el
  14 de septiembre de 2026.
- Verificación histórica: TOOL-001; `pnpm typecheck` y 43 pruebas focales de
  tools, configuración, API, bootstrap y SQLite aprobadas el 14 de septiembre
  de 2026.
- Verificación histórica: TOOL-002; `pnpm typecheck` y 55 pruebas focales de
  dominio, tools, configuración, API y SQLite aprobadas el 14 de septiembre de
  2026.
- Verificación histórica: TOOL-003; `pnpm typecheck` y 37 pruebas focales de
  tools, definición, API y payload Realtime aprobadas el 14 de septiembre de
  2026.
- Verificación histórica: TOOL-004; `pnpm typecheck` y 38 pruebas focales de
  configuración, gate, secuencia de conversación y políticas aprobadas el 14 de
  septiembre de 2026.
- Verificación histórica: TOOL-005; `pnpm typecheck` y 30 pruebas focales de
  expiración, turno nuevo, replay, fallos y conversación aprobadas el 14 de
  septiembre de 2026.
- Verificación histórica: TOOL-006; `pnpm typecheck` y 34 pruebas focales de
  límites, excepciones, confirmación y conversación aprobadas el 14 de septiembre
  de 2026.
- Verificación histórica: TOOL-007; `pnpm typecheck` y 40 pruebas focales de
  prompt, tools, API, modo de prueba y flujo E2E en memoria aprobadas el 14 de
  septiembre de 2026.
- Verificación histórica: TOOL-008; 53 pruebas focales aprobadas; suite completa
  261/261, 1 omitida y build aprobados el 14 de septiembre de 2026.
- Verificación histórica: UI-001; `pnpm typecheck`, 10 pruebas focales de sesión,
  API y roles, y `pnpm build` aprobados el 14 de septiembre de 2026.
- Verificación histórica: UI-002; `pnpm typecheck`, 8 pruebas focales de registro
  y API, y `pnpm build` aprobados el 14 de septiembre de 2026.
- Verificación histórica: UI-003; `pnpm typecheck`, 21 pruebas focales de panel,
  políticas, configuración y API, y `pnpm build` aprobados el 14 de septiembre
  de 2026.

## Capacidades existentes

- Runtime OpenAI Realtime speech-to-speech y runtime en memoria.
- Configuración de agente persistida por tenant y laboratorio de voz.
- Herramientas para disponibilidad, contacto, creación, cancelación y
  reprogramación de citas, transferencia y pruebas locales autorizadas.
- Google Calendar con OAuth, FreeBusy y creación/cancelación de eventos.
- API Fastify, dashboard Vue, persistencia SQLite regional y gateway Asterisk.

## Brechas conocidas al iniciar (históricas; no pendientes actuales)

- El dashboard no reconoce `update_customer`, aunque el backend lo publica.
- Arquitectura y guía de construcción describen una versión anterior del repo.
- La autenticación y los roles ya cubren la API; falta persistir auditoría redactada.
- El negocio sólo puede editar la zona horaria desde el dashboard.
- No existe todavía el modelo multi-sucursal ni el calendario por profesional.
- Parte importante de la política conversacional está codificada en el adaptador.
- La transferencia existe como contrato, pero no está cableada a telefonía.

## Convención de avance

Estados permitidos: `TODO`, `IN_PROGRESS`, `DONE`, `BLOCKED`.

Una tarea sólo cambia a `DONE` cuando su implementación, pruebas y documentación
están en el mismo commit. Cada tarea debe ser reversible, mantener el typecheck y
ejecutar al menos su subconjunto relevante de pruebas. Cada checkpoint termina
con `pnpm test` y `pnpm build`.

## Roadmap

| ID | Estado | Resultado |
|---|---|---|
| DOC-001 | DONE | Estado maestro, índice ADR e inventario de decisiones |
| DOC-002 | DONE | Arquitectura, capacidades y guía alineadas con el código actual |
| FIX-001 | DONE | Descriptores completos de tools y dashboard tolerante a extensiones |
| FIX-002 | DONE | API prueba nombres y metadata que consume dinámicamente el dashboard |
| FIX-003 | DONE | Fábrica única versionada; bootstrap y runtime consumen configuración resuelta |
| AUTH-001 | DONE | ADR-002 y contratos neutrales de principal, sesión y roles |
| AUTH-002 | DONE | Usuarios SQLite, scrypt y comando interactivo `admin:create` |
| AUTH-003 | DONE | Login/logout/me y sesión HMAC HttpOnly de ocho horas |
| AUTH-004 | DONE | Guard central, Origin explícito y rechazo recursivo de tenant/region |
| AUTH-005 | DONE | Configuración y administración sólo para tenant_admin; operación para operator |
| AUD-001 | DONE | Sujeto, entidad, versión y diff redactado persistidos por tenant |
| LOC-001 | DONE | ADR-003, LocationId, catálogos, sucursales, asignaciones y validación |
| LOC-002 | DONE | Entrada v1 explícita y upgrader puro/idempotente a sucursal default v2 |
| LOC-003 | DONE | Migración v7 idempotente; backfill default sin pérdida en números, llamadas y citas |
| LOC-004 | DONE | DID resuelve tenant/location y ambos se propagan sin aceptar IDs del modelo |
| LOC-005 | DONE | Fixtures MX/US y persistencia en memoria usan exclusivamente v2 canónica |
| LOC-006 | DONE | GET/PUT admin, If-Match, CAS SQLite/memoria, 409 y auditoría versionada |
| CAT-001 | DONE | CRUD admin versionado, validación, auditoría y protección de referencias |
| CAT-002 | DONE | CRUD de profesionales/asignaciones, horario y bloqueo de referencias usadas |
| PRICE-001 | DONE | Money en unidades menores, moneda ISO 4217 y upgrade v2 transitorio |
| PRICE-002 | DONE | Citas congelan nombre/precio; migración v9 rellena registros existentes |
| SCHED-001 | DONE | Intersección por intervalos; horario vacío del profesional hereda sucursal |
| SCHED-002 | DONE | Cierres locales bloquean slots; el motivo queda sólo en administración |
| SCHED-003 | DONE | API versionada y validación completa de política por sucursal |
| SCHED-004 | DONE | Grid, lead time, horizonte, límites y avisos aplicados en dominio |
| SCHED-005 | DONE | Capacidad profesional 1, límite de sucursal y guard location-wide |
| CAL-001 | DONE | Resolver confiable reemplaza calendarId global en todas las operaciones Google |
| CAL-002 | DONE | API versionada: default de sucursal, override profesional y fallback explícito |
| CAL-003 | DONE | OAuth cifrado por tenant valida acceso antes de activar y publica estado seguro |
| CAL-004 | DONE | FreeBusy/create/cancel resuelven asignación y registran sólo metadata segura |
| TRANSFER-001 | DONE | Destino phone/extension validado, normalizado y versionado por sucursal |
| TRANSFER-002 | DONE | HumanTransfer usa telefonía, estados persistidos y compensación a conversación |
| AGENT-001 | DONE | ADR-004, schemaVersion y upgrade automático conservador en memoria/SQLite |
| AGENT-002 | DONE | Prompt compone guía editable, contexto confiable y reglas inmutables |
| AGENT-003 | DONE | API, backend y panel consumen un registro único y rechazan combinaciones incompatibles |
| AGENT-004 | DONE | Esquema v2, audio/VAD, inactividad, tracing y truncación validados por modelo |
| AGENT-005 | DONE | Saludo, estilo, silencios, slots y orden de datos estructurados en schema v3 |
| AGENT-006 | DONE | Canal confiable, tool_choice, límites, reintentos y transferencia automática en schema v4 |
| AGENT-007 | DONE | Paralelismo por canal rechazado ante cualquier tool mutable o externa |
| AGENT-008 | DONE | Canal confiable fuerza audio; PCM16 mono 24 kHz vive en una constante compartida |
| AGENT-009 | DONE | Constructor único valida capacidades; contratos completos fijados para ambos modelos |
| TOOL-001 | DONE | Consulta pública tenant-scoped de servicios, precios localizados y sucursales sin IDs |
| TOOL-002 | DONE | Consulta tenant/customer/location-scoped con referencias efímeras y snapshots históricos |
| TOOL-003 | DONE | Mutaciones aceptan sólo referencias efímeras same-call y no devuelven IDs internos |
| TOOL-004 | DONE | ADR-007, política mutable y token opaco ligado a call/tool/args/turn sin ejecutar |
| TOOL-005 | DONE | Segundo intento exige turno nuevo y mismos args dentro de 2 minutos; token single-use |
| TOOL-006 | DONE | Límites globales/por tool, reintentos, transferencia y excepciones con errores seguros |
| TOOL-007 | DONE | Prompt efectivo por capacidad y resultados de mutación públicos sin autoridad directa |
| TOOL-008 | DONE | Tools internas sólo en Voice Lab autorizado; persistencia y calendario aislados |
| UI-001 | DONE | Login/restauración/logout, expiración por 401/deadline y navegación según rol |
| UI-002 | DONE | Esquema v4 y controles generados por modelo con visibilidad/errores por capacidad |
| UI-003 | DONE | Siete secciones editan comportamiento, silencios, canales, confirmación, límites y escalamiento |
| INT-001 | DONE | ARI/RTP cableado por DID confiable al runtime moderno; 41 pruebas focales y typechecks aprobados |
| INT-002 | DONE | Latencia clasificada; configuración preservada; respuestas serializadas y startup SDK acotado; pruebas y documentación verificadas |
| INT-003 | DONE | E2E ARI/RTP → DID/location → agente/tools → cleanup; 306 pruebas, 1 live omitida, ambos typechecks y build aprobados |
| UI-004 | DONE | Preview explícita de configuración guardada en Voice Lab; costo visible, tenant/runtime verificados; 14 pruebas, typechecks y build aprobados |
| UI-005 | DONE | Settings administra sucursales, números, dirección, zona, horarios, cierres, políticas y transferencia con roles/CAS existentes; 24 pruebas, typechecks y build aprobados |
| UI-006 | DONE | Catálogos con duración/buffer, precios por sucursal, profesionales y asignaciones de servicios/horarios; roles, validación y CAS existentes; 69 pruebas, typechecks y build aprobados |
| UI-007 | DONE | Mapeos por sucursal/profesional con fallback visible, verificación de acceso, roles y CAS; 71 pruebas, typechecks y build aprobados |
| UI-008 | DONE | Lista por cliente/sucursal, precio histórico y operaciones según rol/política; 374 pruebas completas, 1 live omitida, typechecks y build aprobados |
| UI-009 | DONE | Avisos de cambios sin guardar, conflictos explícitos y CAS atómico del agente; Checkpoint 7 cerrado con 383 pruebas, 1 omitida, typechecks y build |
| OBS-001 | DONE | Correlación por tenant/sucursal/llamada, allowlist sin PII, VAD/tools/confirmaciones/calendario/transferencia y latencia/RTP/p50/p95; 394 pruebas, typechecks y build |
| SEC-001 | DONE | 34 regresiones nuevas; scope completo de estado/tokens, argumentos hostiles y ARI inválido; 428 pruebas, typechecks y build |
| E2E-001 | DONE | Dos sucursales/precios/zonas, fallback/override Google, gate/éxito diferido, RTP y limpieza; 68 pruebas y build; validación live pendiente |
| E2E-002 | DONE | 13 escenarios originales más cierre de llamada y rutas protegidas de CLOSE-001/CLOSE-002; aceptación live separada |
| DOC-003 | DONE | Diagramas y runbooks finales |
| REL-001 | DONE | Copias MX/US schema 4→9, integridad/preservación/idempotencia/restore; 443 pruebas, typechecks y build; sin migrar originales |
| REL-002 | DONE | Auditoría final, documentación reconciliada, 477 pruebas + 1 live omitida, ambos typechecks/build; gates operativos con responsable |

## Seguimiento de cierre

| ID | Estado | Responsable funcional y resultado requerido |
|---|---|---|
| CLOSE-001 | DONE | ADR-008, end_call de sesión, guardas de acciones/interrupción y flush RTP final; 465 pruebas y build |
| CLOSE-002 | DONE | Política de mapping protegida atómicamente por citas no canceladas; histórico/pending/fallos, override/fallback y E2E Google. Ver BOOKED_CALENDAR_ROUTES.md |
| ACCEPT-001 | IN_PROGRESS | Browser sintético aprobado; usuario reporta 7001 funcional; faltan variantes live detalladas antes del piloto |
| DEPLOY-001 | IN_PROGRESS | AWS website/API staging y backups históricos documentados; pendientes teléfono AWS 24/7 y aceptación/restore del candidato de producción |
| RISK-001 | DONE | Revisiones + guardia SQLite compartida, relectura bajo lock, conflictos UI/voz, dos procesos/fallos/identidad; 679 pruebas, 1 live omitida; APPOINTMENT_EDIT_PROTECTION.md |
| RISK-002 | TODO | Producto/secretaría: validar flujo por IDs y necesidad de agenda/búsqueda antes de uso diario; BUSINESS_TEST_READINESS.md |

## Plan de operaciones del negocio

| ID | Estado | Resultado |
|---|---|---|
| OPS-000 | DONE | Auditoría y matriz de brechas de configuración contra código actual |
| OPS-001 | DONE | Workspace día/semana/mes/agenda, filtros, huecos y reserva rápida |
| OPS-002 | DONE | Búsqueda, perfil e historial tenant-scoped de clientes |
| OPS-003 | DONE | Reglas estructuradas de agenda y capacidades IA por sucursal |
| OPS-004 | DONE | Eventos, outcomes y correo Resend posterior al commit |
| OPS-005 | DONE | Roles operativos y modo read-only con guard transversal |
| OPS-006 | DONE | Readiness de proveedores/sucursales y reconexión ARI; typecheck, 477 pruebas + 1 live omitida y build aprobados |
| OPS-007 | TODO | Aceptación browser, PBX, Google y correo real con datos sintéticos; requiere operador y credenciales live |
| OPS-008 | DONE | Hora hablada localizada, contacto confirmado antes de reservar, doctor/dirección post-reserva y cierre explícito de llamada |
| OPS-009 | DONE | Variante oral ligada al locale: es-MX exige español y acento mexicano neutral; el saludo automático se genera en el idioma configurado |
| OPS-010 | DONE | Voice Lab muestra duración, uso detallado y costo estimado en vivo con tarifas versionadas por modelo; la factura del proveedor sigue siendo autoritativa |

## Registro de decisiones

### Vigentes antes de este roadmap

- Monolito modular con puertos y adaptadores.
- Una sesión de conversación por llamada (`ADR-001`).
- La IA solicita; el dominio valida y ejecuta.
- `tenantId`, `locationId`, `callId` y `customerId` son contexto confiable.
- Scheduling consulta y Appointments muta y revalida.
- Instantes internos en UTC y presentación en zona IANA del negocio.
- No se persisten audio ni transcripciones.

### Aceptadas para el roadmap

- Fundamentos y autorización antes de ampliar las pantallas de mutación.
- Roadmap vivo más ADRs inmutables para decisiones arquitectónicas.
- Sólo controles confirmados para cada modelo; no se acepta JSON libre.
- Sesión administrativa firmada con roles `tenant_admin` y `operator`.
- Catálogos tenant-wide y asignaciones específicas por sucursal.
- El número marcado determina una única sucursal; el modelo no la cambia.
- Calendario por profesional con fallback de sucursal.
- Precio informativo congelado en la cita; no se implementan pagos.
- Los perfiles existentes migran automáticamente a una sucursal default.

Las formas finales de estos contratos se registrarán en sus ADR antes de la
primera implementación que dependa de ellos.

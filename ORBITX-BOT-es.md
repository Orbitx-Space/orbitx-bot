# Bot ORBITX — documentación completa

> Versión de la librería: 1.3.0 · Sitio: https://ctrl.orbitxspace.com · Página: Bot ORBITX
> Puedes pasarle este archivo a cualquier IA (Claude, ChatGPT…) para que te ayude a programar tu bot.

## Índice

- [1. Qué es](#1-qué-es)
- [2. Crear el bot y su clave](#2-crear-el-bot-y-su-clave)
- [3. Instalar la librería (se descarga sola)](#3-instalar-la-librería-se-descarga-sola)
- [4. Tu primer bot](#4-tu-primer-bot)
- [5. Prefijos y comandos](#5-prefijos-y-comandos)
- [6. Owners en tu código](#6-owners-en-tu-código)
- [7. Botones](#7-botones)
- [8. Grupos y modo admin](#8-grupos-y-modo-admin)
- [9. Fotos, música, videos y documentos](#9-fotos-música-videos-y-documentos)
- [10. Ajustes del bot (en la página Bot ORBITX)](#10-ajustes-del-bot-en-la-página-bot-orbitx)
- [11. Lo que recibe tu bot](#11-lo-que-recibe-tu-bot)
- [12. La API desde cualquier lenguaje (HTTP)](#12-la-api-desde-cualquier-lenguaje-http)
- [13. Todos los métodos](#13-todos-los-métodos)
- [14. Errores frecuentes](#14-errores-frecuentes)
- [15. Límites y reglas](#15-límites-y-reglas)
- [16. Novedades de las versiones 1.2.0 y 1.3.0](#16-novedades-de-las-versiones-120-y-130)

## 1. Qué es

Un **Bot ORBITX** es una cuenta del chat de ORBITX SOCIAL que maneja un programa tuyo. Tu programa
se conecta con la **clave del bot**, recibe los mensajes que le escriben (en privado y en los
grupos donde está) y responde: textos, botones, fotos, música, videos, notas de voz, documentos,
ubicaciones y encuestas. En los grupos sigue las mismas reglas que cualquier persona: si lo haces
**admin**, puede abrir y cerrar el grupo, borrar mensajes de otros, sacar o silenciar a alguien.

- Tu programa corre donde quieras: un servidor de Node.js de ORBITX SPACE (recomendado) o tu
  computadora. No necesita una dirección pública: él mismo pregunta si hay mensajes nuevos.
- Cada cuenta puede tener **hasta 5 bots**, cada uno con su clave.
- Todo lo que hace el bot (prefijos, comandos, menús, botones, owners propios, economía, juegos,
  descargas…) lo decides tú en tu código. El límite es tu imaginación.

## 2. Crear el bot y su clave

1. En la app o en la web abre **Bot ORBITX** (Servidores › «Crear Bot ORBITX», Tú › «Bot ORBITX»
   o el robot de Chats).
2. Ponle nombre y un usuario que termine en `bot` (por ejemplo `musica_bot`) y toca **Crear bot**.
3. Copia la **clave** (`oxb_…`): se muestra **una sola vez**. Si la pierdes, toca «Nueva clave»
   (la anterior deja de funcionar al instante).

Nunca pongas la clave en un código que otros puedan ver. Guárdala en la variable de entorno
`ORBITX_BOT_KEY`.

## 3. Instalar la librería (se descarga sola)

En el `package.json` de tu bot agrega la librería en `dependencies`, igual que se hace con Baileys:

```json
{
  "name": "mi-bot",
  "type": "module",
  "main": "index.js",
  "dependencies": {
    "orbitx-bot": "https://ctrl.orbitxspace.com/downloads/sdk/orbitx-bot-1.3.0.tgz"
  }
}
```

Los servidores de Node.js de ORBITX SPACE ejecutan `npm install` solos cada vez que encienden, así
que **la librería se descarga sola**: solo programas tu bot, pones la clave y enciendes el
servidor. En tu computadora, ejecuta `npm install` una vez.

En el servidor, la clave va en sus variables (o en un archivo `.env` que tu código lea). En tu
computadora: `export ORBITX_BOT_KEY=oxb_...` (Linux/Mac) o `set ORBITX_BOT_KEY=oxb_...` (Windows).

También se puede instalar directo desde GitHub (necesita `git` instalado):
`npm install github:Orbitx-Space/orbitx-bot`.

Sin npm también funciona: descarga `https://ctrl.orbitxspace.com/downloads/sdk/orbitx-bot.mjs`
junto a tu código e impórtalo con `import { OrbitxBot } from './orbitx-bot.mjs'`.

## 4. Tu primer bot

```js
import { OrbitxBot } from 'orbitx-bot';

const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY);

bot.command('menu', (ctx) =>
  ctx.reply('Hola, soy tu bot. Elige una opción:', {
    buttons: [
      [OrbitxBot.button('Música', 'music'), OrbitxBot.button('Ayuda', 'help')],
      [OrbitxBot.button('Nuestro sitio', { url: 'https://orbitxspace.com' })],
    ],
  }),
);

bot.action('music', (ctx) => ctx.edit('Escribe /play y el nombre de la canción.'));
bot.action('help', (ctx) => ctx.reply('Comandos: /menu, /play, /ping'));
bot.command('ping', (ctx) => ctx.reply('pong'));

bot.start();
```

Después toca **Probar en el chat** en Bot ORBITX y escríbele `/menu`.

## 5. Prefijos y comandos

- Por defecto un comando empieza con `/`, `.`, `!` o `#` (`/menu`, `.menu`, `!menu`).
- Pon **los que quieras**: `new OrbitxBot(clave, { prefixes: ['$', '-', '.'] })`.
- **Sin prefijo**: `prefixes: ['']` (la primera palabra de cada mensaje es el comando).
- Lo que va después del comando llega en `ctx.args` (lista) y `ctx.argText` (texto).
- Un comando con varios nombres: `bot.command(['play', 'musica', 'cancion'], handler)`.
- Para reglas propias (por ejemplo un prefijo distinto en cada grupo) lee cada mensaje con
  `bot.on('message', handler)` o `bot.use(middleware)` y decide tú qué es un comando.
- **El orden importa**: solo corre el primer manejador que coincida. Registra `bot.on('message')` al
  final, o bloqueará a los que vengan después.
- `bot.setCommands([{ command: 'menu', description: 'Ver el menú' }])` hace que el chat sugiera tus
  comandos cuando alguien escribe `/`.

## 6. Owners en tu código

Puedes tener tus propios «owners» (personas con comandos especiales). Es parte de tu código, no de
ORBITX:

```js
const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY, { owners: ['@ana', '@beto'] });

bot.command('estado', async (ctx) => {
  if (!ctx.isOwner) return ctx.reply('Solo los owners pueden usar este comando.');
  const minutos = Math.round(process.uptime() / 60);
  await ctx.reply('Encendido hace ' + minutos + ' minutos.');
});
```

`ctx.isOwner` es verdadero si quien escribió (o tocó un botón) está en `owners` (por su `@` o por su
id). También puedes comparar tú mismo `ctx.from.handle` o `ctx.from.id`.

Aparte, en **Bot ORBITX › Dueños del bot** puedes dar acceso a otras personas para manejar el bot
desde la app (perfil, chats, ajustes o clave). Eso no cambia tu código.

## 7. Botones

- Hasta **8 filas** de **4 botones**. Tú decides el orden y la posición: cada fila es una lista.
- Cada botón hace una cosa:
  - `OrbitxBot.button('Texto', 'dato')`: le manda `'dato'` a tu bot (lo recibes con `bot.action`).
  - `OrbitxBot.button('Texto', { url: 'https://…' })`: abre un enlace (solo `https`; la app
    pregunta antes de abrirlo).
  - `OrbitxBot.button('Texto', { copy: 'texto' })`: copia un texto.
- Límites: texto del botón hasta 40 letras, dato hasta 64.
- `ctx.edit(texto, { buttons })` cambia el mensaje del bot y sus botones (menús con páginas).
- Un bot puede editar sus mensajes durante 48 horas.

```js
bot.command('tienda', (ctx) =>
  ctx.reply('¿Qué quieres ver?', {
    buttons: [
      [OrbitxBot.button('Planes', 'plans'), OrbitxBot.button('Ofertas', 'offers')],
      [OrbitxBot.button('Copiar cupón', { copy: 'ORBITX10' })],
    ],
  }),
);

bot.action(/^(plans|offers)$/, (ctx) =>
  ctx.edit(ctx.data === 'plans' ? 'Estos son los planes…' : 'Las ofertas de hoy…', {
    buttons: [[OrbitxBot.button('Volver', 'back')]],
  }),
);
```

## 8. Grupos y modo admin

Agrega tu bot a un grupo desde la información del grupo › **Agregar bot**. Para abrir/cerrar el
grupo, borrar mensajes de otros, sacar o silenciar a alguien, **el bot tiene que ser admin**.

En cada mensaje sabes quién escribió y su rol: `ctx.from.role` es `owner`, `admin` o `member`, y
`ctx.isAdmin` es verdadero para el dueño y los admins del grupo.

```js
let soloAdmins = false;

// Modo admin: en los grupos, el bot solo responde a los admins.
bot.use(async (ctx, next) => {
  if (soloAdmins && ctx.isGroup && !ctx.isAdmin) return;
  await next();
});

// Antienlaces: borra los enlaces de quien no es admin (el bot debe ser admin).
bot.use(async (ctx, next) => {
  if (ctx.isGroup && !ctx.isAdmin && /https?:\/\//i.test(ctx.text)) return ctx.delete();
  await next();
});

bot.command('modoadmin', async (ctx) => {
  if (!ctx.isAdmin) return ctx.reply('Solo los admins pueden usar este comando.');
  soloAdmins = !soloAdmins;
  await ctx.reply(soloAdmins ? 'Modo admin encendido.' : 'Modo admin apagado.');
});

bot.command('cerrargrupo', async (ctx) => {
  if (!ctx.isAdmin) return;
  await ctx.closeGroup();
  await ctx.reply('Grupo cerrado: solo los admins escriben.');
});

bot.command('abrirgrupo', async (ctx) => {
  if (!ctx.isAdmin) return;
  await ctx.openGroup();
  await ctx.reply('Grupo abierto: todos pueden escribir.');
});

// /kick @usuario  (mentions trae los ids de los nombrados con @)
bot.command('kick', async (ctx) => {
  const [persona] = ctx.message.mentions;
  if (ctx.isAdmin && persona) await ctx.kick(persona);
});

bot.on('join', (ctx) => ctx.reply('Bienvenido al grupo. Lee las reglas con /reglas.'));
bot.on('leave', (ctx) => ctx.reply('Alguien salió del grupo. Hasta pronto.'));
```

Atajos del grupo en `ctx`: `closeGroup()`, `openGroup()`, `kick(id)`, `promote(id)`, `demote(id)`,
`mute(id, minutos)`, `unmute(id)`, `inviteLink()`, `delete()`.

## 9. Fotos, música, videos y documentos

Envía un archivo desde tu disco (ruta), desde un enlace (`{ url }`, lo descarga tu programa) o desde
un `Buffer`:

```js
bot.command('foto', (ctx) => ctx.replyPhoto('./banner.png', { caption: 'Nuestro banner' }));

bot.command('play', async (ctx) => {
  if (!ctx.argText) return ctx.reply('Escribe /play y el nombre de la canción.');
  await ctx.reply('Buscando: ' + ctx.argText);
  const archivo = await buscarCancion(ctx.argText); // tu función o la API que uses
  await ctx.replyAudio(archivo, { name: ctx.argText + '.mp3' });
});

bot.command('video', (ctx) =>
  ctx.replyVideo({ url: 'https://ejemplo.com/video.mp4' }, { caption: 'Tu video' }),
);

// Lo que le mandan a tu bot: descárgalo (un Buffer).
bot.on('image', async (ctx) => {
  const foto = await ctx.download();
  await ctx.reply('Recibí tu foto: ' + foto.length + ' bytes.');
});
```

Tamaños: fotos hasta 10 MB, música y videos hasta 50 MB (videos de hasta 10 minutos), documentos
hasta 100 MB. Los bots no tienen tope de envíos por día.

Los archivos del chat se guardan en el teléfono de cada persona (como WhatsApp) y quedan en el
servidor **30 días**; después, `getFile` de ese mensaje responde `CHAT_MEDIA_EXPIRED`.

## 10. Ajustes del bot (en la página Bot ORBITX)

- **Quién le escribe en privado**: Todos · Solo sus dueños · Nadie.
- **Quién lo agrega a grupos**: Cualquiera · Con solicitud (te llega una solicitud y tú aceptas o
  rechazas) · Solo sus dueños.
- **Respuestas por día en privado** (a cada persona) y **en cada grupo**: vacío = sin límite.
- **Velocidad de respuesta**: inmediata, 1, 2, 3, 5 o 10 segundos entre dos mensajes del bot en el
  mismo chat. Si tu programa responde más rápido, el servidor los manda en orden con ese espacio;
  no se pierde ninguno.
- **Repositorio**: el repositorio público que muestra el perfil del bot.
- **Grupos**: dónde está tu bot; sácalo de uno o entra a verlo como el bot.
- **Dueños del bot**: otras personas con permiso para el perfil, los chats, los ajustes o la clave.
- **Entrar como el bot**: usa la app como el bot para publicar fotos, videos y clips en su perfil,
  cambiar su foto, portada y descripción, y ver y responder sus chats.

## 11. Lo que recibe tu bot

La librería pide los avisos sola (`bot.start()`). Cada aviso trae el chat, quién escribió (con su
rol en el grupo) y el mensaje:

```json
{
  "updateId": 1042,
  "type": "message",
  "message": {
    "id": "0192f0c4-…",
    "chat": { "id": "0192f0c4-…", "type": "group", "name": "Gamers" },
    "seq": 87,
    "from": { "id": "0192f0c4-…", "handle": "ana", "name": "Ana", "isBot": false, "role": "admin" },
    "kind": "text",
    "text": "/play despacito",
    "replyTo": { "seq": 80, "fromId": "…", "text": "…" },
    "mentions": [],
    "mentionAll": false,
    "forwarded": false,
    "date": "2026-11-12T15:04:05.000Z",
    "editedAt": null
  }
}
```

- `kind`: `text`, `image`, `video`, `file`, `sticker`, `poll`, `location`, `code` o `system`.
- Fotos: `photos: [{ index, width, height }]`. Video: `video: { durationMs, width, height, gif }`.
  Archivo: `file: { kind (document|audio|voice), name, mime, bytes, durationMs }`.
- Entradas y salidas del grupo: `kind: "system"` con `event: { type, actorId, targetIds }`
  (`member_added`, `member_joined`, `member_left`, `member_removed`…). Con la librería:
  `bot.on('join')` y `bot.on('leave')`.
- Un botón tocado llega como `{ "type": "callback", "callback": { "id", "from", "data", "message" } }`
  (con la librería: `bot.action`).

En `ctx` tienes: `ctx.text`, `ctx.command`, `ctx.args`, `ctx.argText`, `ctx.from`, `ctx.chat`,
`ctx.chatId`, `ctx.isGroup`, `ctx.isPrivate`, `ctx.isAdmin`, `ctx.isOwner`, `ctx.mentionsMe`,
`ctx.message`, `ctx.data` (botones) y `ctx.event` (entradas y salidas).

## 12. La API desde cualquier lenguaje (HTTP)

La librería es opcional: Python, PHP, Go o cualquier lenguaje pueden usar la API.

- Cada método es un `POST https://ctrl.orbitxspace.com/apiuser/bot/v1/<método>` con la cabecera
  `Authorization: Bearer <clave>` y un JSON (`Content-Type: application/json`).
- Respuesta: `{ "ok": true, "result": … }` o `{ "ok": false, "error": { "code", "message" } }`.
- `getUpdates` espera hasta 50 segundos a que llegue algo. Pide de nuevo con
  `offset = último updateId + 1` (eso confirma los anteriores). Los avisos no pedidos se borran a
  las 24 horas.
- Enviar archivos: el archivo va en el **cuerpo** (`Content-Type: application/octet-stream`) y los
  datos en la dirección (`?chatId=…&caption=…&buttons=<JSON>`).

```bash
# Recibir mensajes (espera hasta 50 segundos)
curl -X POST https://ctrl.orbitxspace.com/apiuser/bot/v1/getUpdates \
  -H "Authorization: Bearer $ORBITX_BOT_KEY" -H "Content-Type: application/json" \
  -d '{"timeout": 50}'

# Responder con botones
curl -X POST https://ctrl.orbitxspace.com/apiuser/bot/v1/sendMessage \
  -H "Authorization: Bearer $ORBITX_BOT_KEY" -H "Content-Type: application/json" \
  -d '{"chatId": "ID-DEL-CHAT", "text": "Hola", "buttons": [[{"text": "Ver más", "data": "more"}]]}'

# Enviar una foto
curl -X POST "https://ctrl.orbitxspace.com/apiuser/bot/v1/sendPhoto?chatId=ID-DEL-CHAT&caption=Hola" \
  -H "Authorization: Bearer $ORBITX_BOT_KEY" -H "Content-Type: application/octet-stream" \
  --data-binary @foto.png
```

## 13. Todos los métodos

| Método | Datos | Qué hace |
|---|---|---|
| `getMe` | — | Tu bot: id, usuario, nombre, comandos. |
| `getUpdates` | `offset?`, `limit?` (1–100), `timeout?` (0–50 s), `allowedUpdates?` | Mensajes y botones nuevos; con `allowedUpdates` también `deleted` y `join_request` (la librería 1.2.0 los pide sola). |
| `setCommands` | `commands: [{command, description}]` | Los comandos que sugiere el chat al escribir `/`. |
| `getChats` | — | Los chats y grupos del bot. |
| `getChat` | `chatId` | Nombre, ajustes, rol del bot y miembros. |
| `getChatMembers` | `chatId`, `cursor?`, `filter?` (all, admins, silenced) | Miembros con su rol, por páginas. |
| `sendMessage` | `chatId`, `text`, `replyTo?`, `buttons?` | Un texto (hasta 4000 letras). |
| `sendCode` | `chatId`, `code`, `lang?`, `replyTo?`, `buttons?` | Un bloque de código. |
| `sendPhoto` | archivo + `chatId`, `caption?`, `replyTo?`, `buttons?` | Una foto. |
| `sendVideo` | archivo + `chatId`, `caption?`, `gif?`, `buttons?` | Un video (también como GIF). |
| `sendAudio` | archivo + `chatId`, `name?`, `durationMs?`, `caption?` | Música. |
| `sendVoice` | archivo + `chatId`, `durationMs?` | Una nota de voz. |
| `sendDocument` | archivo + `chatId`, `name?`, `caption?` | Un documento. |
| `sendLocation` | `chatId`, `lat`, `lng` | Una ubicación. |
| `sendPoll` | `chatId`, `question`, `options`, `multiple?`, `anonymous?` | Una encuesta. |
| `editMessage` | `chatId`, `seq`, `text`, `buttons?` (null quita los botones) | Cambia un mensaje del bot. |
| `deleteMessage` | `chatId`, `seq`, `forEveryone?` | Borra un mensaje (de otros si es admin). |
| `react` | `chatId`, `seq`, `emoji` (null la quita) | Reacciona con un emoji. |
| `pinMessage` | `chatId`, `seq` (null quita el fijado) | Fija un mensaje arriba del chat. |
| `getFile` | `chatId`, `seq`, `index?` | Descarga el archivo de un mensaje (responde los bytes). |
| `setChatSettings` | `chatId`, `sendMode?` (all/admins), `slowModeSeconds?`, `whoCanEdit?`, `whoCanAdd?`, `joinMode?`, `historyForNew?` | Abre/cierra el grupo y otros ajustes (admin). |
| `setChatInfo` | `chatId`, `name?`, `description?` | Nombre y descripción del grupo (admin). |
| `removeMember` | `chatId`, `userId` | Saca a alguien (admin). |
| `setMemberRole` | `chatId`, `userId`, `role` (admin/member) | Da o quita admin (dueño del grupo). |
| `muteMember` | `chatId`, `userId`, `minutes` (null lo quita) | Silencia a alguien (admin). |
| `getInviteLink` | `chatId` | El enlace para entrar al grupo. |
| `resetInviteLink` | `chatId` | Un enlace nuevo (el anterior deja de servir). |
| `leaveChat` | `chatId` | El bot sale del grupo. |
| `sendSticker` | archivo + `chatId`, `shape?`, `border?`, `replyTo?`, `audioId?` | Un sticker de una foto o un GIF/WebP animado (1.2.0); con `audioId`, con sonido (1.3.0). |
| `uploadStickerAudio` | archivo + `durationMs` | El sonido de un sticker (MP3, M4A, Ogg, WAV…, hasta 60 s y 3 MB). Da `{ audioId, durationMs }`; úsalo con `sendSticker` antes de 24 horas (1.3.0). |
| `getUser` | `userId` o `handle` | El perfil público de una persona (1.2.0). |
| `getUserPhoto` | `userId` o `handle`, `kind?` (photo/cover) | Su foto de perfil o su portada (los bytes) (1.2.0). |
| `setChatPhoto` | archivo + `chatId` | La foto del grupo (admin) (1.2.0). |
| `setMyProfile` | `name?`, `description?` | El nombre y la descripción del bot (1.2.0). |
| `setMyPhoto` | archivo | La foto de perfil del bot (1.2.0). |
| `getJoinRequests` | `chatId` | Quién pidió entrar al grupo (admin) (1.2.0). |
| `decideJoinRequest` | `chatId`, `userId`, `approve` | Acepta o rechaza a quien pidió entrar (1.2.0). |

Además, desde 1.2.0: `sendMessage`, `sendCode`, los envíos de archivos y `editMessage` aceptan `menu`
(el menú desplegable) y cada botón acepta `style` (`primary` o `danger`); `getFile` acepta `format`
(`original`, `jpeg` o `png`) para las fotos y los stickers.

## 14. Errores frecuentes

| Código | Qué pasó |
|---|---|
| `API_KEY_INVALID` | La clave no es correcta o se cambió por una nueva. |
| `API_RATE_LIMITED` | Demasiados pedidos (más de 3000 por minuto). Espera los segundos de `retry-after`. |
| `CHAT_RATE_LIMITED` | Más de 300 mensajes en 10 segundos. |
| `CHAT_BOT_DAILY_LIMIT` | Llegó al límite de respuestas por día que pusiste en sus ajustes. |
| `BOT_TOO_FAST` | Hay más de 30 mensajes esperando su turno en un chat (velocidad de respuesta). |
| `CHAT_ANNOUNCEMENTS_ONLY` | El grupo está cerrado y el bot no es admin. |
| `CHAT_FORBIDDEN` | El bot no es admin para eso. |
| `CHAT_CONVERSATION_NOT_FOUND` | El bot no está en ese chat. |
| `CHAT_MEDIA_EXPIRED` | El archivo de ese mensaje ya no está en el servidor (30 días). |
| `BOT_BAD_REQUEST` | Faltan datos o tienen otro formato (el mensaje dice cuál). |
| `BOT_USER_NOT_FOUND` | No hay nadie con ese id o ese @ (getUser, getUserPhoto). |
| `BOT_NO_FILE` | Ese mensaje no tiene archivo, o la persona no tiene foto. |
| `STICKERS_SLOW_DOWN` | Más de 600 stickers en una hora. |

## 15. Límites y reglas

- Hasta 5 bots por cuenta, cada uno con su clave.
- 3000 pedidos por minuto por bot y hasta 300 mensajes cada 10 segundos (unos 30 por segundo).
- Un bot no puede empezar un chat: la persona le escribe primero.
- En un grupo, el dueño y los admins deciden quién agrega bots («Miembros pueden agregar bots»).
  Hasta 10 bots por grupo. Un bot puede ser admin, nunca dueño del grupo.
- Los avisos que tu bot no pide en un día se borran.
- Si alguien ve tu clave, crea una nueva: la anterior deja de funcionar al momento.

## 16. Novedades de las versiones 1.2.0 y 1.3.0

### Menú desplegable y estilos de botón (1.2.0)

Como la lista de WhatsApp: un botón debajo del mensaje abre las opciones en secciones (cada una con
su título, una línea debajo y una etiqueta corta). La opción elegida le llega a tu bot como un botón
(bot.action). Hasta 10 secciones y 30 opciones. Además, un botón puede ir con color: { style:
'primary' } o { style: 'danger' }.

```js
bot.command('play', (ctx) =>
  ctx.reply('Resultado encontrado', {
    menu: OrbitxBot.menu('Menú de descarga', [
      OrbitxBot.section('Audio', [
        OrbitxBot.option('Audio MP3', 'dl:mp3', { description: 'Nota de audio', tag: 'MP3' }),
        OrbitxBot.option('Audio como documento', 'dl:mp3doc'),
      ]),
      OrbitxBot.section('Video', [
        OrbitxBot.option('Video 360p', 'dl:360', { tag: '360p' }),
        OrbitxBot.option('Video 720p', 'dl:720', { description: 'HD' }),
      ]),
    ], { title: 'Elige la calidad' }),
    buttons: [[OrbitxBot.button('Cancelar', 'dl:no', { style: 'danger' })]],
  }),
);

bot.action(/^dl:/, (ctx) => ctx.reply('Elegiste ' + ctx.data));
```

### Stickers (1.2.0) y stickers con sonido (1.3.0)

Tu bot hace stickers: le das una foto (PNG, JPG, WebP) o un GIF o WebP animado (hasta 10 segundos) y
llega como sticker, igual que los de las personas; quien lo recibe puede guardarlo en sus stickers.
Un video primero pásalo a GIF o WebP animado (por ejemplo con ffmpeg). Las fotos y stickers que te
mandan los bajas como JPG o PNG con { format: 'jpeg' } o { format: 'png' } (se guardan como WebP).

```js
bot.command('s', async (ctx) => {
  // La foto o el sticker del mensaje que citan
  const imagen = await ctx.downloadQuoted(0, { format: 'png' });
  if (!imagen) return ctx.reply('Responde a una foto con .s');
  await ctx.replySticker(imagen); // { shape: 'circle', border: true } para cambiar su forma
});
```

**Stickers con sonido (1.3.0).** Como en WhatsApp: el sticker lleva un sonido que suena cuando lo
tocan. Pasa `{ audio: { file, durationMs } }` (MP3, M4A, Ogg, WAV…, hasta 60 segundos y 3 MB);
`durationMs` es cuánto dura, en milisegundos. Los stickers con sonido que te mandan traen
`sticker.audio.durationMs`.

```js
bot.command('ss', async (ctx) => {
  const imagen = await ctx.downloadQuoted(0, { format: 'png' });
  if (!imagen) return ctx.reply('Responde a una foto con .ss');
  await ctx.replySticker(imagen, { audio: { file: './risa.mp3', durationMs: 4200 } });
});
```

### Perfiles, fotos, mensajes borrados y solicitudes (1.2.0)

getUser da el perfil público de una persona (nombre, @, descripción, verificado, amigos, seguidores,
publicaciones) y getUserPhoto su foto. setChatPhoto cambia la foto del grupo (si el bot es admin);
setMyProfile y setMyPhoto cambian el nombre, la descripción y la foto del bot. Con bot.on('deleted')
sabes cuándo alguien borra un mensaje para todos (llega el número del mensaje y quién lo borró,
nunca sus palabras: tu bot puede volver a mostrarlo si lo guardó). Con bot.on('join_request') te
enteras de quién pide entrar a un grupo donde el bot es admin, y lo aceptas con ctx.approve() o lo
rechazas con ctx.decline().

```js
bot.command('perfil', async (ctx) => {
  const [id] = ctx.message.mentions;
  const p = await bot.getUser({ userId: id || ctx.from.id });
  const texto = `${p.name} (@${p.handle})\n${p.bio || 'Sin descripción'}\n${p.friends} amigos`;
  if (p.hasPhoto) await ctx.replyPhoto(await bot.getUserPhoto({ userId: p.id }), { caption: texto });
  else await ctx.reply(texto);
});

// Antidelete: guarda lo que llega y muéstralo si lo borran
const guardados = new Map();
bot.use(async (ctx, next) => {
  // bot.use ve todos los mensajes, también los comandos
  if (ctx.is('message')) guardados.set(ctx.chatId + ':' + ctx.message.seq, ctx.text);
  await next();
});
bot.on('deleted', (ctx) => {
  const texto = guardados.get(ctx.chatId + ':' + ctx.deleted.seq);
  if (texto) return ctx.reply(`@${ctx.from.handle} borró: ${texto}`);
});

// Aceptar a todos los que piden entrar
bot.on('join_request', (ctx) => ctx.approve());
```

Un programa hecho con la versión 1.1.0 sigue funcionando igual: los avisos nuevos (`deleted` y
`join_request`) solo le llegan a quien los pide con `allowedUpdates`.

ORBITX SPACE: un espacio sin límite.

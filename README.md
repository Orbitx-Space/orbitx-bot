<div align="center">

# 🤖 orbitx-bot

**La librería oficial para programar bots en el chat de ORBITX SOCIAL.**

![versión](https://img.shields.io/badge/versión-1.3.0-7c3aed)
![node](https://img.shields.io/badge/node-%E2%89%A518-339933?logo=node.js&logoColor=white)
![dependencias](https://img.shields.io/badge/dependencias-0-success)
![módulos](https://img.shields.io/badge/ESM-only-f7df1e)

[Documentación completa](./ORBITX-BOT-es.md) · [Panel de bots](https://ctrl.orbitxspace.com/bots?tab=docs) · [English](https://ctrl.orbitxspace.com/downloads/sdk/ORBITX-BOT-en.md)

</div>

---

## ✨ Características

- **Cero dependencias**: un solo archivo, solo Node.js 18+.
- **Sin webhooks ni IP pública**: el bot pregunta por mensajes nuevos (long polling).
- **Comandos, botones y menús desplegables** con pocas líneas.
- **Multimedia**: fotos, video, audio, notas de voz, documentos y stickers (con sonido).
- **Administración de grupos**: abrir/cerrar, expulsar, silenciar, promover, solicitudes de ingreso.

## 📦 Instalación

```json
{
  "type": "module",
  "dependencies": {
    "orbitx-bot": "https://ctrl.orbitxspace.com/downloads/sdk/orbitx-bot-1.3.0.tgz"
  }
}
```

```bash
npm install
```

O directo desde GitHub:

```bash
npm install github:Orbitx-Space/orbitx-bot
```

En los servidores Node.js de ORBITX SPACE el `npm install` corre solo al encender.

## 🚀 Inicio rápido

1. En **Bot ORBITX** crea tu bot y copia la clave `oxb_…` (se muestra una sola vez).
2. Guárdala como variable de entorno:

```bash
export ORBITX_BOT_KEY=oxb_...
```

3. Crea `index.js`:

```js
import { OrbitxBot } from 'orbitx-bot';

const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY);

bot.command('menu', (ctx) =>
  ctx.reply('Elige una opción:', {
    buttons: [[OrbitxBot.button('🏓 Ping', 'ping'), OrbitxBot.button('❓ Ayuda', 'help')]],
  }),
);

bot.command('ping', (ctx) => ctx.reply('pong'));
bot.action('ping', (ctx) => ctx.reply('pong'));
bot.action('help', (ctx) => ctx.reply('Comandos: /menu, /ping'));

bot.start();
```

4. Ejecútalo y escríbele `/menu`:

```bash
node index.js
```

> [!WARNING]
> La clave da control total del bot. No la subas a ningún repositorio. Si se filtra, genera una nueva.

## ⚙️ Configuración

```js
const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY, {
  prefixes: ['.', '/'],
  owners: ['@ana'],
});
```

| Opción | Por defecto | Descripción |
|---|---|---|
| `prefixes` | `['/', '.', '!', '#']` | Qué inicia un comando. `['']` = sin prefijo. |
| `owners` | `[]` | `@usuarios` o ids que activan `ctx.isOwner`. |
| `pollSeconds` | `50` | Espera máxima de cada petición de mensajes. |
| `baseUrl` | `https://ctrl.orbitxspace.com` | Servidor de la API. |

## 🧩 API

### Manejadores

| Método | Se ejecuta cuando… |
|---|---|
| `bot.command(nombres, fn)` | llega un comando (acepta uno o varios nombres) |
| `bot.hears(texto \| RegExp, fn)` | el mensaje coincide |
| `bot.action(dato \| RegExp, fn)` | se toca un botón u opción de menú |
| `bot.on(tipo, fn)` | `message`, `callback`, `join`, `leave`, `event`, `deleted`, `join_request`, `image`… |
| `bot.use((ctx, next) => …)` | antes de todos (filtros, logs, permisos) |
| `bot.catch((error, ctx) => …)` | algo falla |

> [!IMPORTANT]
> Solo corre **el primer manejador que coincida**, en orden de registro. Pon `bot.on('message')` al final, y usa `bot.use` para lo que deba ver todos los mensajes.
> Los avisos se procesan **uno por uno**: una tarea lenta con `await` retrasa a las siguientes.

### Contexto (`ctx`)

| Grupo | Disponible |
|---|---|
| Mensaje | `text`, `command`, `args`, `argText`, `message`, `data`, `event` |
| Quién y dónde | `from`, `chat`, `chatId`, `isGroup`, `isPrivate`, `isAdmin`, `isOwner`, `mentionsMe` |
| Responder | `reply`, `replyPhoto`, `replyVideo`, `replyAudio`, `replyVoice`, `replyDocument`, `replySticker`, `replyPoll`, `replyCode`, `react`, `edit`, `delete` |
| Archivos | `download`, `downloadQuoted` |
| Grupo | `openGroup`, `closeGroup`, `kick`, `promote`, `demote`, `mute`, `unmute`, `inviteLink`, `approve`, `decline` |

### Errores

Los fallos de la API lanzan `OrbitxBotError` con `code`, `status` y `message`.

```js
bot.catch((error, ctx) => console.error(error.code, error.message, ctx?.chatId));
```

La lista de códigos, métodos HTTP y límites está en la [documentación completa](./ORBITX-BOT-es.md).

## 📏 Límites principales

| Recurso | Límite |
|---|---|
| Bots por cuenta | 5 |
| Peticiones | 3000 / minuto |
| Mensajes | 300 cada 10 s |
| Fotos · audio/video · documentos | 10 MB · 50 MB · 100 MB |
| Botones | 8 filas × 4 |

---

<div align="center">

**ORBITX SPACE** — un espacio sin límite.

</div>

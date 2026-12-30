# Bot ORBITX — full documentation

> Library version: 1.3.0 · Site: https://ctrl.orbitxspace.com · Page: Bot ORBITX
> You can give this file to any AI (Claude, ChatGPT…) so it helps you program your bot.

## Contents

- [1. What it is](#1-what-it-is)
- [2. Create the bot and its key](#2-create-the-bot-and-its-key)
- [3. Install the library (it downloads by itself)](#3-install-the-library-it-downloads-by-itself)
- [4. Your first bot](#4-your-first-bot)
- [5. Prefixes and commands](#5-prefixes-and-commands)
- [6. Owners in your code](#6-owners-in-your-code)
- [7. Buttons](#7-buttons)
- [8. Groups and admin mode](#8-groups-and-admin-mode)
- [9. Photos, music, videos and documents](#9-photos-music-videos-and-documents)
- [10. Bot settings (on the Bot ORBITX page)](#10-bot-settings-on-the-bot-orbitx-page)
- [11. What your bot gets](#11-what-your-bot-gets)
- [12. The API from any language (HTTP)](#12-the-api-from-any-language-http)
- [13. All the methods](#13-all-the-methods)
- [14. Common errors](#14-common-errors)
- [15. Limits and rules](#15-limits-and-rules)
- [16. What is new in 1.2.0 and 1.3.0](#16-what-is-new-in-120-and-130)

## 1. What it is

A **Bot ORBITX** is an account of the ORBITX SOCIAL chat run by a program of yours. Your program
connects with the **bot's key**, gets the messages people write to it (in private and in the
groups it is in) and answers: texts, buttons, photos, music, videos, voice notes, documents,
locations and polls. In groups it follows the same rules as anybody: make it an **admin** and it
can open and close the group, delete other people's messages, remove or silence someone.

- Your program runs wherever you want: an ORBITX SPACE Node.js server (recommended) or your
  computer. It needs no public address: it asks for new messages by itself.
- Each account can have **up to 5 bots**, each with its own key.
- Everything the bot does (prefixes, commands, menus, buttons, its own owners, economy, games,
  downloads…) is up to your code. The limit is your imagination.

## 2. Create the bot and its key

1. In the app or on the web open **Bot ORBITX** (Servers › «Create Bot ORBITX», You › «Bot ORBITX»
   or the robot in Chats).
2. Give it a name and a username ending in `bot` (for example `music_bot`) and tap **Create bot**.
3. Copy the **key** (`oxb_…`): it is shown **only once**. If you lose it, tap «New key» (the old
   one stops working at once).

Never put the key in code others can see. Keep it in the `ORBITX_BOT_KEY` environment variable.

## 3. Install the library (it downloads by itself)

In your bot's `package.json` add the library under `dependencies`, the same way Baileys is added:

```json
{
  "name": "my-bot",
  "type": "module",
  "main": "index.js",
  "dependencies": {
    "orbitx-bot": "https://ctrl.orbitxspace.com/downloads/sdk/orbitx-bot-1.3.0.tgz"
  }
}
```

ORBITX SPACE Node.js servers run `npm install` by themselves every time they start, so **the
library downloads by itself**: you only program your bot, put the key and start the server. On your
computer, run `npm install` once.

On the server, the key goes in its variables (or in a `.env` file your code reads). On your
computer: `export ORBITX_BOT_KEY=oxb_...` (Linux/Mac) or `set ORBITX_BOT_KEY=oxb_...` (Windows).

You can also install it straight from GitHub (needs `git`):
`npm install github:Orbitx-Space/orbitx-bot`.

It also works without npm: download `https://ctrl.orbitxspace.com/downloads/sdk/orbitx-bot.mjs`
next to your code and import it with `import { OrbitxBot } from './orbitx-bot.mjs'`.

## 4. Your first bot

```js
import { OrbitxBot } from 'orbitx-bot';

const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY);

bot.command('menu', (ctx) =>
  ctx.reply('Hi, I am your bot. Pick an option:', {
    buttons: [
      [OrbitxBot.button('Music', 'music'), OrbitxBot.button('Help', 'help')],
      [OrbitxBot.button('Our site', { url: 'https://orbitxspace.com' })],
    ],
  }),
);

bot.action('music', (ctx) => ctx.edit('Type /play and the name of the song.'));
bot.action('help', (ctx) => ctx.reply('Commands: /menu, /play, /ping'));
bot.command('ping', (ctx) => ctx.reply('pong'));

bot.start();
```

Then tap **Try it in the chat** in Bot ORBITX and write `/menu` to it.

## 5. Prefixes and commands

- By default a command starts with `/`, `.`, `!` or `#` (`/menu`, `.menu`, `!menu`).
- Use **any you want**: `new OrbitxBot(key, { prefixes: ['$', '-', '.'] })`.
- **No prefix**: `prefixes: ['']` (the first word of every message is the command).
- What comes after the command arrives in `ctx.args` (a list) and `ctx.argText` (text).
- One command with several names: `bot.command(['play', 'music', 'song'], handler)`.
- For your own rules (for example a different prefix in each group) read every message with
  `bot.on('message', handler)` or `bot.use(middleware)` and decide yourself what a command is.
- **Order matters**: only the first matching handler runs. Register `bot.on('message')` last, or it
  will block the ones after it.
- `bot.setCommands([{ command: 'menu', description: 'See the menu' }])` makes the chat suggest your
  commands when someone types `/`.

## 6. Owners in your code

You can have your own «owners» (people with special commands). It is part of your code, not of
ORBITX:

```js
const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY, { owners: ['@ana', '@beto'] });

bot.command('status', async (ctx) => {
  if (!ctx.isOwner) return ctx.reply('Only the owners can use this command.');
  const minutes = Math.round(process.uptime() / 60);
  await ctx.reply('Running for ' + minutes + ' minutes.');
});
```

`ctx.isOwner` is true when who wrote (or pressed a button) is in `owners` (by their `@` or id). You
can also compare `ctx.from.handle` or `ctx.from.id` yourself.

Apart from that, **Bot ORBITX › Bot owners** gives other people access to run the bot from the app
(profile, chats, settings or key). That does not change your code.

## 7. Buttons

- Up to **8 rows** of **4 buttons**. You decide the order and position: each row is a list.
- Each button does one thing:
  - `OrbitxBot.button('Text', 'data')`: sends `'data'` to your bot (you get it with `bot.action`).
  - `OrbitxBot.button('Text', { url: 'https://…' })`: opens a link (`https` only; the app asks
    before opening it).
  - `OrbitxBot.button('Text', { copy: 'text' })`: copies a text.
- Limits: button text up to 40 letters, data up to 64.
- `ctx.edit(text, { buttons })` changes the bot's message and its buttons (menus with pages).
- A bot can edit its messages for 48 hours.

```js
bot.command('shop', (ctx) =>
  ctx.reply('What do you want to see?', {
    buttons: [
      [OrbitxBot.button('Plans', 'plans'), OrbitxBot.button('Deals', 'offers')],
      [OrbitxBot.button('Copy coupon', { copy: 'ORBITX10' })],
    ],
  }),
);

bot.action(/^(plans|offers)$/, (ctx) =>
  ctx.edit(ctx.data === 'plans' ? 'These are the plans…' : "Today's deals…", {
    buttons: [[OrbitxBot.button('Back', 'back')]],
  }),
);
```

## 8. Groups and admin mode

Add your bot to a group from the group info › **Add bot**. To open/close the group, delete other
people's messages, remove or silence someone, **the bot must be an admin**.

With every message you know who wrote and their role: `ctx.from.role` is `owner`, `admin` or
`member`, and `ctx.isAdmin` is true for the owner and the admins of the group.

```js
let adminsOnly = false;

// Admin mode: in groups, the bot answers only the admins.
bot.use(async (ctx, next) => {
  if (adminsOnly && ctx.isGroup && !ctx.isAdmin) return;
  await next();
});

// Anti-links: deletes the links of anyone who is not an admin (the bot must be an admin).
bot.use(async (ctx, next) => {
  if (ctx.isGroup && !ctx.isAdmin && /https?:\/\//i.test(ctx.text)) return ctx.delete();
  await next();
});

bot.command('adminmode', async (ctx) => {
  if (!ctx.isAdmin) return ctx.reply('Only admins can use this command.');
  adminsOnly = !adminsOnly;
  await ctx.reply(adminsOnly ? 'Admin mode on.' : 'Admin mode off.');
});

bot.command('closegroup', async (ctx) => {
  if (!ctx.isAdmin) return;
  await ctx.closeGroup();
  await ctx.reply('Group closed: only admins write.');
});

bot.command('opengroup', async (ctx) => {
  if (!ctx.isAdmin) return;
  await ctx.openGroup();
  await ctx.reply('Group open: everyone can write.');
});

// /kick @user  (mentions carries the ids of the people named with @)
bot.command('kick', async (ctx) => {
  const [person] = ctx.message.mentions;
  if (ctx.isAdmin && person) await ctx.kick(person);
});

bot.on('join', (ctx) => ctx.reply('Welcome to the group. Read the rules with /rules.'));
bot.on('leave', (ctx) => ctx.reply('Someone left the group. See you soon.'));
```

Group shortcuts on `ctx`: `closeGroup()`, `openGroup()`, `kick(id)`, `promote(id)`, `demote(id)`,
`mute(id, minutes)`, `unmute(id)`, `inviteLink()`, `delete()`.

## 9. Photos, music, videos and documents

Send a file from your disk (a path), from a link (`{ url }`, your program downloads it) or from a
`Buffer`:

```js
bot.command('photo', (ctx) => ctx.replyPhoto('./banner.png', { caption: 'Our banner' }));

bot.command('play', async (ctx) => {
  if (!ctx.argText) return ctx.reply('Type /play and the name of the song.');
  await ctx.reply('Looking for: ' + ctx.argText);
  const file = await findSong(ctx.argText); // your function or the API you use
  await ctx.replyAudio(file, { name: ctx.argText + '.mp3' });
});

bot.command('video', (ctx) =>
  ctx.replyVideo({ url: 'https://example.com/video.mp4' }, { caption: 'Your video' }),
);

// What people send to your bot: download it (a Buffer).
bot.on('image', async (ctx) => {
  const photo = await ctx.download();
  await ctx.reply('Got your photo: ' + photo.length + ' bytes.');
});
```

Sizes: photos up to 10 MB, music and videos up to 50 MB (videos up to 10 minutes), documents up to
100 MB. Bots have no daily cap on what they send.

The files of the chat are kept on each person's phone (like WhatsApp) and stay on the server for
**30 days**; after that, `getFile` of that message answers `CHAT_MEDIA_EXPIRED`.

## 10. Bot settings (on the Bot ORBITX page)

- **Who writes to it in private**: Everyone · Only its owners · Nobody.
- **Who adds it to groups**: Anyone · On request (a request reaches you and you accept or decline)
  · Only its owners.
- **Replies a day in private** (to each person) and **in each group**: empty = no limit.
- **Reply speed**: at once, 1, 2, 3, 5 or 10 seconds between two messages of the bot in the same
  chat. If your program answers faster, the server sends them in order with that gap; none is lost.
- **Repository**: the public repository the bot's profile shows.
- **Groups**: where your bot is; take it out of one or open it as the bot.
- **Bot owners**: other people allowed to run its profile, chats, settings or key.
- **Use as the bot**: use the app as the bot to post photos, videos and clips on its profile,
  change its picture, cover and description, and see and answer its chats.

## 11. What your bot gets

The library asks for updates by itself (`bot.start()`). Each update brings the chat, who wrote
(with their role in the group) and the message:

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

- `kind`: `text`, `image`, `video`, `file`, `sticker`, `poll`, `location`, `code` or `system`.
- Photos: `photos: [{ index, width, height }]`. Video: `video: { durationMs, width, height, gif }`.
  File: `file: { kind (document|audio|voice), name, mime, bytes, durationMs }`.
- People joining or leaving a group: `kind: "system"` with `event: { type, actorId, targetIds }`
  (`member_added`, `member_joined`, `member_left`, `member_removed`…). With the library:
  `bot.on('join')` and `bot.on('leave')`.
- A pressed button arrives as `{ "type": "callback", "callback": { "id", "from", "data", "message" } }`
  (with the library: `bot.action`).

On `ctx` you have: `ctx.text`, `ctx.command`, `ctx.args`, `ctx.argText`, `ctx.from`, `ctx.chat`,
`ctx.chatId`, `ctx.isGroup`, `ctx.isPrivate`, `ctx.isAdmin`, `ctx.isOwner`, `ctx.mentionsMe`,
`ctx.message`, `ctx.data` (buttons) and `ctx.event` (joins and leaves).

## 12. The API from any language (HTTP)

The library is optional: Python, PHP, Go or any language can use the API.

- Each method is a `POST https://ctrl.orbitxspace.com/apiuser/bot/v1/<method>` with the header
  `Authorization: Bearer <key>` and a JSON body (`Content-Type: application/json`).
- Answer: `{ "ok": true, "result": … }` or `{ "ok": false, "error": { "code", "message" } }`.
- `getUpdates` waits up to 50 seconds for something to arrive. Ask again with
  `offset = last updateId + 1` (that confirms the earlier ones). Updates not asked for are deleted
  after 24 hours.
- Sending files: the file is the **body** (`Content-Type: application/octet-stream`) and the data go
  in the address (`?chatId=…&caption=…&buttons=<JSON>`).

```bash
# Get messages (waits up to 50 seconds)
curl -X POST https://ctrl.orbitxspace.com/apiuser/bot/v1/getUpdates \
  -H "Authorization: Bearer $ORBITX_BOT_KEY" -H "Content-Type: application/json" \
  -d '{"timeout": 50}'

# Answer with buttons
curl -X POST https://ctrl.orbitxspace.com/apiuser/bot/v1/sendMessage \
  -H "Authorization: Bearer $ORBITX_BOT_KEY" -H "Content-Type: application/json" \
  -d '{"chatId": "CHAT-ID", "text": "Hi", "buttons": [[{"text": "See more", "data": "more"}]]}'

# Send a photo
curl -X POST "https://ctrl.orbitxspace.com/apiuser/bot/v1/sendPhoto?chatId=CHAT-ID&caption=Hi" \
  -H "Authorization: Bearer $ORBITX_BOT_KEY" -H "Content-Type: application/octet-stream" \
  --data-binary @photo.png
```

## 13. All the methods

| Method | Data | What it does |
|---|---|---|
| `getMe` | — | Your bot: id, username, name, commands. |
| `getUpdates` | `offset?`, `limit?` (1–100), `timeout?` (0–50 s), `allowedUpdates?` | New messages and buttons; with `allowedUpdates` also `deleted` and `join_request` (the library 1.2.0 asks for them by itself). |
| `setCommands` | `commands: [{command, description}]` | The commands the chat suggests when typing `/`. |
| `getChats` | — | The bot's chats and groups. |
| `getChat` | `chatId` | Name, settings, the bot's role and members. |
| `getChatMembers` | `chatId`, `cursor?`, `filter?` (all, admins, silenced) | Members with their role, page by page. |
| `sendMessage` | `chatId`, `text`, `replyTo?`, `buttons?` | A text (up to 4000 letters). |
| `sendCode` | `chatId`, `code`, `lang?`, `replyTo?`, `buttons?` | A code block. |
| `sendPhoto` | file + `chatId`, `caption?`, `replyTo?`, `buttons?` | A photo. |
| `sendVideo` | file + `chatId`, `caption?`, `gif?`, `buttons?` | A video (also as a GIF). |
| `sendAudio` | file + `chatId`, `name?`, `durationMs?`, `caption?` | Music. |
| `sendVoice` | file + `chatId`, `durationMs?` | A voice note. |
| `sendDocument` | file + `chatId`, `name?`, `caption?` | A document. |
| `sendLocation` | `chatId`, `lat`, `lng` | A location. |
| `sendPoll` | `chatId`, `question`, `options`, `multiple?`, `anonymous?` | A poll. |
| `editMessage` | `chatId`, `seq`, `text`, `buttons?` (null removes them) | Changes a message of the bot. |
| `deleteMessage` | `chatId`, `seq`, `forEveryone?` | Deletes a message (other people's when admin). |
| `react` | `chatId`, `seq`, `emoji` (null removes it) | Reacts with an emoji. |
| `pinMessage` | `chatId`, `seq` (null unpins) | Pins a message on top of the chat. |
| `getFile` | `chatId`, `seq`, `index?` | Downloads the file of a message (answers the bytes). |
| `setChatSettings` | `chatId`, `sendMode?` (all/admins), `slowModeSeconds?`, `whoCanEdit?`, `whoCanAdd?`, `joinMode?`, `historyForNew?` | Opens/closes the group and other settings (admin). |
| `setChatInfo` | `chatId`, `name?`, `description?` | The group's name and description (admin). |
| `removeMember` | `chatId`, `userId` | Removes someone (admin). |
| `setMemberRole` | `chatId`, `userId`, `role` (admin/member) | Gives or takes admin (group owner). |
| `muteMember` | `chatId`, `userId`, `minutes` (null lifts it) | Silences someone (admin). |
| `getInviteLink` | `chatId` | The link to join the group. |
| `resetInviteLink` | `chatId` | A new link (the old one stops working). |
| `leaveChat` | `chatId` | The bot leaves the group. |
| `sendSticker` | file + `chatId`, `shape?`, `border?`, `replyTo?`, `audioId?` | A sticker from a picture or an animated GIF/WebP (1.2.0); with `audioId`, with sound (1.3.0). |
| `uploadStickerAudio` | file + `durationMs` | The sound of a sticker (MP3, M4A, Ogg, WAV…, up to 60 s and 3 MB). Gives `{ audioId, durationMs }`; use it with `sendSticker` within 24 hours (1.3.0). |
| `getUser` | `userId` or `handle` | A person's public profile (1.2.0). |
| `getUserPhoto` | `userId` or `handle`, `kind?` (photo/cover) | Their profile picture or cover (the bytes) (1.2.0). |
| `setChatPhoto` | file + `chatId` | The group's picture (admin) (1.2.0). |
| `setMyProfile` | `name?`, `description?` | The bot's name and description (1.2.0). |
| `setMyPhoto` | file | The bot's profile picture (1.2.0). |
| `getJoinRequests` | `chatId` | Who asked to join the group (admin) (1.2.0). |
| `decideJoinRequest` | `chatId`, `userId`, `approve` | Accepts or refuses whoever asked to join (1.2.0). |

Also, since 1.2.0: `sendMessage`, `sendCode`, the file sends and `editMessage` take `menu` (the
drop-down menu) and each button takes `style` (`primary` or `danger`); `getFile` takes `format`
(`original`, `jpeg` or `png`) for pictures and stickers.

## 14. Common errors

| Code | What happened |
|---|---|
| `API_KEY_INVALID` | The key is wrong or was replaced by a new one. |
| `API_RATE_LIMITED` | Too many requests (more than 3000 a minute). Wait the seconds of `retry-after`. |
| `CHAT_RATE_LIMITED` | More than 300 messages in 10 seconds. |
| `CHAT_BOT_DAILY_LIMIT` | It reached the replies a day you set in its settings. |
| `BOT_TOO_FAST` | More than 30 messages wait their turn in one chat (reply speed). |
| `CHAT_ANNOUNCEMENTS_ONLY` | The group is closed and the bot is not an admin. |
| `CHAT_FORBIDDEN` | The bot is not an admin for that. |
| `CHAT_CONVERSATION_NOT_FOUND` | The bot is not in that chat. |
| `CHAT_MEDIA_EXPIRED` | The file of that message is no longer on the server (30 days). |
| `BOT_BAD_REQUEST` | Data missing or in another format (the message says which). |
| `BOT_USER_NOT_FOUND` | Nobody with that id or @ (getUser, getUserPhoto). |
| `BOT_NO_FILE` | That message has no file, or the person has no picture. |
| `STICKERS_SLOW_DOWN` | More than 600 stickers in an hour. |

## 15. Limits and rules

- Up to 5 bots per account, each with its own key.
- 3000 requests a minute per bot and up to 300 messages every 10 seconds (about 30 a second).
- A bot cannot start a chat: the person writes first.
- In a group, the owner and the admins decide who adds bots («Members can add bots»). Up to 10 bots
  per group. A bot can be an admin, never the group owner.
- Updates your bot does not ask for within a day are deleted.
- If someone sees your key, create a new one: the old one stops working at once.

## 16. What is new in 1.2.0 and 1.3.0

### Drop-down menu and button styles (1.2.0)

Like WhatsApp's list: one button under the message opens the options in sections (each with its
title, a line under it and a short tag). The chosen option reaches your bot like a button
(bot.action). Up to 10 sections and 30 options. Also, a button can have a color: { style: 'primary'
} or { style: 'danger' }.

```js
bot.command('play', (ctx) =>
  ctx.reply('Result found', {
    menu: OrbitxBot.menu('Download menu', [
      OrbitxBot.section('Audio', [
        OrbitxBot.option('MP3 audio', 'dl:mp3', { description: 'Voice note', tag: 'MP3' }),
        OrbitxBot.option('Audio as a document', 'dl:mp3doc'),
      ]),
      OrbitxBot.section('Video', [
        OrbitxBot.option('Video 360p', 'dl:360', { tag: '360p' }),
        OrbitxBot.option('Video 720p', 'dl:720', { description: 'HD' }),
      ]),
    ], { title: 'Choose the quality' }),
    buttons: [[OrbitxBot.button('Cancel', 'dl:no', { style: 'danger' })]],
  }),
);

bot.action(/^dl:/, (ctx) => ctx.reply('You chose ' + ctx.data));
```

### Stickers (1.2.0) and stickers with sound (1.3.0)

Your bot makes stickers: give it a picture (PNG, JPG, WebP) or an animated GIF or WebP (up to 10
seconds) and it arrives as a sticker, like people's; whoever gets it may keep it in their stickers.
Turn a video into an animated GIF or WebP first (for example with ffmpeg). The pictures and stickers
sent to you come as JPG or PNG with { format: 'jpeg' } or { format: 'png' } (they are kept as WebP).

```js
bot.command('s', async (ctx) => {
  // The picture or sticker of the message being answered
  const image = await ctx.downloadQuoted(0, { format: 'png' });
  if (!image) return ctx.reply('Answer a picture with .s');
  await ctx.replySticker(image); // { shape: 'circle', border: true } to change its shape
});
```

**Stickers with sound (1.3.0).** Like WhatsApp's: the sticker carries a sound that plays when
tapped. Pass `{ audio: { file, durationMs } }` (MP3, M4A, Ogg, WAV…, up to 60 seconds and 3 MB);
`durationMs` is how long it lasts, in milliseconds. Stickers with sound sent to you carry
`sticker.audio.durationMs`.

```js
bot.command('ss', async (ctx) => {
  const image = await ctx.downloadQuoted(0, { format: 'png' });
  if (!image) return ctx.reply('Reply to a picture with .ss');
  await ctx.replySticker(image, { audio: { file: './laugh.mp3', durationMs: 4200 } });
});
```

### Profiles, pictures, deleted messages and requests (1.2.0)

getUser gives a person's public profile (name, @, description, verified, friends, followers, posts)
and getUserPhoto their picture. setChatPhoto changes the group's picture (when the bot is an admin);
setMyProfile and setMyPhoto change the bot's name, description and picture. With bot.on('deleted')
you know when someone deletes a message for everyone (you get the message's number and who deleted
it, never its words: your bot can show it again if it kept it). With bot.on('join_request') you hear
who asks to join a group where the bot is an admin, and accept them with ctx.approve() or refuse
with ctx.decline().

```js
bot.command('profile', async (ctx) => {
  const [id] = ctx.message.mentions;
  const p = await bot.getUser({ userId: id || ctx.from.id });
  const text = `${p.name} (@${p.handle})\n${p.bio || 'No description'}\n${p.friends} friends`;
  if (p.hasPhoto) await ctx.replyPhoto(await bot.getUserPhoto({ userId: p.id }), { caption: text });
  else await ctx.reply(text);
});

// Antidelete: keep what arrives and show it again when deleted
const kept = new Map();
bot.use(async (ctx, next) => {
  // bot.use sees every message, commands too
  if (ctx.is('message')) kept.set(ctx.chatId + ':' + ctx.message.seq, ctx.text);
  await next();
});
bot.on('deleted', (ctx) => {
  const text = kept.get(ctx.chatId + ':' + ctx.deleted.seq);
  if (text) return ctx.reply(`@${ctx.from.handle} deleted: ${text}`);
});

// Let in everyone who asks
bot.on('join_request', (ctx) => ctx.approve());
```

A program made with the version 1.1.0 keeps working the same: the new updates (`deleted` and
`join_request`) only reach whoever asks for them with `allowedUpdates`.

ORBITX SPACE: a space without limits.

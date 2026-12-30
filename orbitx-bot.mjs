// ORBITX Bot: the library to program bots for the chat of ORBITX SOCIAL.
// No other packages: Node.js 18 or newer. In package.json (npm installs it by itself when the
// server starts):
//   "dependencies": { "orbitx-bot": "https://ctrl.orbitxspace.com/downloads/sdk/orbitx-bot-1.2.0.tgz" }
//
//   import { OrbitxBot } from 'orbitx-bot';
//   const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY);
//   bot.command('menu', (ctx) =>
//     ctx.reply('Hola', { buttons: [[OrbitxBot.button('Musica', 'music')]] }),
//   );
//   bot.action('music', (ctx) => ctx.reply('Escribe /play y el nombre de la cancion'));
//   bot.start();
//
// Documentation: https://ctrl.orbitxspace.com/bots?tab=docs

import { readFile } from 'node:fs/promises';
import { basename } from 'node:path';

export const VERSION = '1.3.0';

/** The kinds of updates this library understands (getUpdates sends only these). */
export const UPDATE_KINDS = ['message', 'callback', 'deleted', 'join_request'];

export class OrbitxBotError extends Error {
  constructor(code, status, message) {
    super(message || code);
    this.name = 'OrbitxBotError';
    this.code = code;
    this.status = status;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Bytes from a Buffer, a Uint8Array, a path on disk or { url } (downloaded here). */
async function bytesOf(file) {
  if (file instanceof Uint8Array) return { data: file, name: null };
  if (typeof file === 'string') return { data: await readFile(file), name: basename(file) };
  if (file && typeof file === 'object' && typeof file.url === 'string') {
    const res = await fetch(file.url);
    if (!res.ok)
      throw new OrbitxBotError('BOT_DOWNLOAD_FAILED', res.status, `could not download ${file.url}`);
    const name = basename(new URL(file.url).pathname) || null;
    return { data: new Uint8Array(await res.arrayBuffer()), name };
  }
  throw new OrbitxBotError('BOT_FILE_INVALID', 400, 'a file is a Buffer, a path or { url }');
}

export class OrbitxBot {
  /**
   * @param {string} key the key of the bot (oxb_…), from «Bot ORBITX» in ORBITX SPACE
   * @param {{ baseUrl?: string, prefixes?: string[], pollSeconds?: number, owners?: string[] }} [options]
   *   prefixes: what starts a command (any text, even '' for no prefix);
   *   owners: @handles (or ids) of the people your code treats as owners (ctx.isOwner)
   */
  constructor(key, options = {}) {
    if (!key || !/^oxb_[a-z0-9]{10}_[A-Za-z0-9]{40}$/.test(key)) {
      throw new OrbitxBotError('BOT_KEY_MISSING', 0, 'pass the key of the bot (oxb_...)');
    }
    this.key = key;
    this.baseUrl = (options.baseUrl || 'https://ctrl.orbitxspace.com').replace(/\/+$/, '');
    this.prefixes = options.prefixes || ['/', '.', '!', '#'];
    this.owners = new Set(
      (options.owners || []).map((o) => String(o).replace(/^@/, '').toLowerCase()),
    );
    this.pollSeconds = options.pollSeconds ?? 50;
    this.me = null;
    this.running = false;
    this.offset = 0;
    this.middlewares = [];
    this.handlers = [];
    this.errorHandler = (error) => console.error('[orbitx-bot]', error);
  }

  /**
   * A button: `data` comes back to the bot (bot.action), or { url } / { copy }. 1.2.0: a third
   * argument { style: 'primary' | 'danger' } colors it.
   */
  static button(text, value, extra = {}) {
    const style = extra.style ? { style: extra.style } : {};
    if (typeof value === 'string') return { text, data: value, ...style };
    return { text, ...value, ...style };
  }

  /**
   * 1.2.0 — a menu like WhatsApp's list: one button under the message (`button`, its words)
   * opens the options in sections; the chosen one comes back like a button (bot.action).
   *   OrbitxBot.menu('📥 Menú de descarga', [
   *     OrbitxBot.section('🎵 Audio', [OrbitxBot.option('Audio MP3', 'mp3', { tag: 'MP3' })]),
   *   ], { title: 'Elige la calidad' })
   */
  static menu(button, sections, extra = {}) {
    return { button, ...(extra.title ? { title: extra.title } : {}), sections };
  }
  static section(title, options) {
    return title ? { title, options } : { options };
  }
  /** One option of a menu: its words, its data, and { description, tag } if wanted. */
  static option(title, data, extra = {}) {
    return {
      data,
      title,
      ...(extra.description ? { description: extra.description } : {}),
      ...(extra.tag ? { tag: extra.tag } : {}),
    };
  }

  // ── The API ──────────────────────────────────────────────────────────────────

  /** Calls one method of the bot API with JSON and answers its result. */
  async call(method, params = {}) {
    const res = await fetch(`${this.baseUrl}/apiuser/bot/v1/${method}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/json' },
      body: JSON.stringify(params),
    });
    return this.#answer(res);
  }

  /** sendPhoto, sendVideo, sendAudio, sendVoice, sendDocument: the file is the body. */
  async upload(method, params, file) {
    const { data, name } = await bytesOf(file);
    const query = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, name: params.name || name || undefined })) {
      if (v === undefined || v === null) continue;
      query.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
    }
    const res = await fetch(`${this.baseUrl}/apiuser/bot/v1/${method}?${query}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/octet-stream' },
      body: data,
    });
    return this.#answer(res);
  }

  /**
   * The bytes of the picture, video, audio, document or sticker of a message. 1.2.0:
   * { format: 'jpeg' | 'png' } gives a picture or a sticker as a JPG or a PNG (they are kept as
   * WebP).
   */
  async download(chatId, seq, index = 0, options = {}) {
    return this.#bytes('getFile', { chatId, seq, index, ...options });
  }

  /** 1.2.0 — a person's profile picture (or { kind: 'cover' }), by { userId } or { handle }. */
  async getUserPhoto(who, options = {}) {
    return this.#bytes('getUserPhoto', { ...who, ...options });
  }

  async #bytes(method, params) {
    const res = await fetch(`${this.baseUrl}/apiuser/bot/v1/${method}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.key}`, 'content-type': 'application/json' },
      body: JSON.stringify(params),
    });
    if (!res.ok) await this.#answer(res);
    return Buffer.from(await res.arrayBuffer());
  }

  async #answer(res) {
    let body = null;
    try {
      body = await res.json();
    } catch {
      throw new OrbitxBotError(
        `HTTP_${res.status}`,
        res.status,
        `unexpected answer (${res.status})`,
      );
    }
    if (!body.ok) {
      const error = body.error || {};
      throw new OrbitxBotError(error.code || `HTTP_${res.status}`, res.status, error.message);
    }
    return body.result;
  }

  // Short names for the methods.
  getMe() {
    return this.call('getMe');
  }
  setCommands(commands) {
    return this.call('setCommands', { commands });
  }
  getChats() {
    return this.call('getChats');
  }
  getChat(chatId) {
    return this.call('getChat', { chatId });
  }
  getChatMembers(chatId, options = {}) {
    return this.call('getChatMembers', { chatId, ...options });
  }
  sendMessage(chatId, text, options = {}) {
    return this.call('sendMessage', { chatId, text, ...options });
  }
  sendCode(chatId, code, lang = 'plaintext', options = {}) {
    return this.call('sendCode', { chatId, code, lang, ...options });
  }
  sendPhoto(chatId, file, options = {}) {
    return this.upload('sendPhoto', { chatId, ...options }, file);
  }
  sendVideo(chatId, file, options = {}) {
    return this.upload('sendVideo', { chatId, ...options }, file);
  }
  sendAudio(chatId, file, options = {}) {
    return this.upload('sendAudio', { chatId, ...options }, file);
  }
  sendVoice(chatId, file, options = {}) {
    return this.upload('sendVoice', { chatId, ...options }, file);
  }
  sendDocument(chatId, file, options = {}) {
    return this.upload('sendDocument', { chatId, ...options }, file);
  }
  sendLocation(chatId, lat, lng) {
    return this.call('sendLocation', { chatId, lat, lng });
  }
  sendPoll(chatId, question, options, extra = {}) {
    return this.call('sendPoll', { chatId, question, options, ...extra });
  }
  editMessage(chatId, seq, text, options = {}) {
    return this.call('editMessage', { chatId, seq, text, ...options });
  }
  deleteMessage(chatId, seq, forEveryone = true) {
    return this.call('deleteMessage', { chatId, seq, forEveryone });
  }
  react(chatId, seq, emoji) {
    return this.call('react', { chatId, seq, emoji });
  }
  pinMessage(chatId, seq) {
    return this.call('pinMessage', { chatId, seq });
  }
  setChatSettings(chatId, settings) {
    return this.call('setChatSettings', { chatId, ...settings });
  }
  setChatInfo(chatId, info) {
    return this.call('setChatInfo', { chatId, ...info });
  }
  closeGroup(chatId) {
    return this.setChatSettings(chatId, { sendMode: 'admins' });
  }
  openGroup(chatId) {
    return this.setChatSettings(chatId, { sendMode: 'all' });
  }
  removeMember(chatId, userId) {
    return this.call('removeMember', { chatId, userId });
  }
  setMemberRole(chatId, userId, role) {
    return this.call('setMemberRole', { chatId, userId, role });
  }
  muteMember(chatId, userId, minutes) {
    return this.call('muteMember', { chatId, userId, minutes });
  }
  getInviteLink(chatId) {
    return this.call('getInviteLink', { chatId });
  }
  resetInviteLink(chatId) {
    return this.call('resetInviteLink', { chatId });
  }
  leaveChat(chatId) {
    return this.call('leaveChat', { chatId });
  }
  /**
   * 1.2.0 — a sticker from a picture (PNG, JPG, WebP) or an animated GIF/WebP (10 s at most).
   * Options: { replyTo, shape: 'original' | 'square' | 'rounded' | 'circle' | 'heart' | 'star' |
   * 'cloud', border: true }.
   * 1.3.0 — with sound, like WhatsApp's: { audio: { file, durationMs } } (MP3, M4A, Ogg/Opus,
   * WAV…, 60 s and 3 MB at most; it plays when the sticker is tapped), or { audioId } from
   * uploadStickerAudio.
   */
  async sendSticker(chatId, file, options = {}) {
    const { audio, ...rest } = options;
    if (audio) {
      const { audioId } = await this.uploadStickerAudio(audio.file, {
        durationMs: audio.durationMs,
      });
      rest.audioId = audioId;
    }
    return this.upload('sendSticker', { chatId, ...rest }, file);
  }
  /**
   * 1.3.0 — uploads the sound of a sticker first: { durationMs } is how long it lasts (200 to
   * 60 000). Answers { audioId, durationMs }; send it with sendSticker in the next 24 hours.
   */
  uploadStickerAudio(file, { durationMs }) {
    return this.upload('uploadStickerAudio', { durationMs: Math.round(durationMs) }, file);
  }
  /** 1.2.0 — a person's public profile, by { userId } or { handle }. */
  getUser(who) {
    return this.call('getUser', who);
  }
  /** 1.2.0 — the group's picture (the bot must be an admin). */
  setChatPhoto(chatId, file) {
    return this.upload('setChatPhoto', { chatId }, file);
  }
  /** 1.2.0 — the bot's own { name, description }. */
  setMyProfile(profile) {
    return this.call('setMyProfile', profile);
  }
  /** 1.2.0 — the bot's own profile picture. */
  setMyPhoto(file) {
    return this.upload('setMyPhoto', {}, file);
  }
  /** 1.2.0 — who asked to join a group (the bot must be an admin). */
  getJoinRequests(chatId) {
    return this.call('getJoinRequests', { chatId });
  }
  /** 1.2.0 — accepts (true) or refuses (false) a request to join. */
  decideJoinRequest(chatId, userId, approve) {
    return this.call('decideJoinRequest', { chatId, userId, approve });
  }

  // ── Handlers ─────────────────────────────────────────────────────────────────

  /** Runs before every handler: (ctx, next) => …; skip `next()` to stop there. */
  use(middleware) {
    this.middlewares.push(middleware);
    return this;
  }

  /** «/menu», «.menu», «!menu»… (case does not matter). `names`: one or a list. */
  command(names, handler) {
    const list = [].concat(names).map((n) =>
      String(n)
        .toLowerCase()
        .replace(/^[/.!#]/, ''),
    );
    this.handlers.push({
      match: (ctx) => ctx.command !== null && list.includes(ctx.command),
      handler,
    });
    return this;
  }

  /** A text that matches (a RegExp or the exact words, without caring about case). */
  hears(pattern, handler) {
    const test =
      pattern instanceof RegExp
        ? (text) => pattern.test(text)
        : (text) => text.trim().toLowerCase() === String(pattern).toLowerCase();
    this.handlers.push({
      match: (ctx) => ctx.type === 'message' && ctx.text !== '' && test(ctx.text),
      handler,
    });
    return this;
  }

  /** A button pressed (its data: a text or a RegExp). */
  action(data, handler) {
    const test = data instanceof RegExp ? (d) => data.test(d) : (d) => d === data;
    this.handlers.push({ match: (ctx) => ctx.type === 'callback' && test(ctx.data), handler });
    return this;
  }

  /**
   * 'message' (anything written), 'callback' (any button), 'join' and 'leave' (people that came
   * or went in a group), 'event' (anything the group did). 1.2.0: 'deleted' (a message deleted
   * for everyone) and 'join_request' (someone asked to join a group where the bot is an admin).
   */
  on(type, handler) {
    this.handlers.push({ match: (ctx) => ctx.is(type), handler });
    return this;
  }

  /** What to do with an error of a handler (by default it is printed). */
  catch(handler) {
    this.errorHandler = handler;
    return this;
  }

  /** Starts asking for updates (stops with bot.stop()). */
  async start() {
    this.me = await this.getMe();
    this.running = true;
    let wait = 1000;
    while (this.running) {
      let updates;
      try {
        updates = await this.call('getUpdates', {
          offset: this.offset,
          timeout: this.pollSeconds,
          allowedUpdates: UPDATE_KINDS,
        });
        wait = 1000;
      } catch (error) {
        if (error instanceof OrbitxBotError && error.status === 401) throw error;
        this.errorHandler(error);
        await sleep(wait);
        wait = Math.min(wait * 2, 30_000);
        continue;
      }
      for (const update of updates) {
        this.offset = update.updateId + 1;
        await this.handle(update);
      }
    }
  }

  stop() {
    this.running = false;
  }

  /** Runs the middlewares and the first handler that matches (also for tests). */
  async handle(update) {
    const ctx = new OrbitxContext(this, update);
    if (ctx.from && this.me && ctx.from.id === this.me.id) return;
    const chain = [
      ...this.middlewares,
      async (c) => {
        for (const { match, handler } of this.handlers) {
          if (match(c)) {
            await handler(c);
            return;
          }
        }
      },
    ];
    const run = async (i) => {
      const step = chain[i];
      if (step) await step(ctx, () => run(i + 1));
    };
    try {
      await run(0);
    } catch (error) {
      this.errorHandler(error, ctx);
    }
  }
}

/** What a handler gets: the update, who, where, and short ways to answer. */
export class OrbitxContext {
  constructor(bot, update) {
    this.bot = bot;
    this.update = update;
    this.type = update.type;
    this.message = update.type === 'callback' ? update.callback.message : update.message || null;
    this.callback = update.callback || null;
    this.data = update.callback ? update.callback.data : null;
    /** 1.2.0 — a message deleted for everyone: { chat, seq, by } (its words are gone). */
    this.deleted = update.deleted || null;
    /** 1.2.0 — someone asked to join a group where the bot is an admin: { chat, from }. */
    this.joinRequest = update.joinRequest || null;
    this.chat = this.message
      ? this.message.chat
      : (this.deleted || this.joinRequest)?.chat || { id: '', type: 'group', name: null };
    this.from =
      update.type === 'callback'
        ? update.callback.from
        : this.message
          ? this.message.from
          : this.deleted
            ? this.deleted.by
            : this.joinRequest
              ? this.joinRequest.from
              : null;
    this.event = this.message?.event || null;
    this.text = update.type === 'message' ? this.message.text || '' : '';
    this.command = null;
    this.args = [];
    // The longest prefix first (so «!!» wins over «!»); '' means «no prefix».
    const prefix = [...bot.prefixes]
      .sort((a, b) => b.length - a.length)
      .find((p) => this.text.startsWith(p));
    if (prefix !== undefined && this.text.trim().length > prefix.length) {
      const [head, ...rest] = this.text.slice(prefix.length).trim().split(/\s+/);
      this.command = (head || '').toLowerCase().replace(/@[\w.]+$/, '') || null;
      this.args = rest;
    }
  }

  get chatId() {
    return this.chat.id;
  }
  get isGroup() {
    return this.chat.type === 'group';
  }
  get isPrivate() {
    return this.chat.type === 'dm';
  }
  /** In a group: the owner or an admin of it wrote or pressed. */
  get isAdmin() {
    return this.from?.role === 'owner' || this.from?.role === 'admin';
  }
  /** One of the owners you listed in `new OrbitxBot(key, { owners: [...] })` wrote or pressed. */
  get isOwner() {
    const from = this.from;
    if (!from) return false;
    return (
      this.bot.owners.has(String(from.id).toLowerCase()) ||
      (from.handle !== null && this.bot.owners.has(String(from.handle).toLowerCase()))
    );
  }
  /** The bot was named with its @handle. */
  get mentionsMe() {
    return Boolean(this.bot.me && this.message?.mentions.includes(this.bot.me.id));
  }
  /** What is written after the command («/play hello» → «hello»). */
  get argText() {
    return this.args.join(' ');
  }

  is(type) {
    if (type === 'message') return this.type === 'message' && !this.event;
    if (type === 'callback') return this.type === 'callback';
    if (type === 'deleted') return this.type === 'deleted';
    if (type === 'join_request') return this.type === 'join_request';
    if (type === 'event') return Boolean(this.event);
    if (type === 'join')
      return ['member_added', 'member_joined', 'member_readmitted'].includes(this.event?.type);
    if (type === 'leave') return ['member_left', 'member_removed'].includes(this.event?.type);
    return Boolean(this.message) && this.message.kind === type;
  }

  /** Answers in the same chat, quoting the message (pass { quote: false } not to). */
  reply(text, options = {}) {
    const { quote = this.type === 'message' && this.isGroup, ...rest } = options;
    return this.bot.sendMessage(this.chatId, text, {
      ...(quote && !this.event && this.message ? { replyTo: this.message.seq } : {}),
      ...rest,
    });
  }
  /**
   * 1.2.0 — answers with a sticker made from a picture or an animated GIF/WebP (1.3.0: with
   * { audio: { file, durationMs } }, a sticker with sound).
   */
  replySticker(file, options = {}) {
    return this.bot.sendSticker(this.chatId, file, options);
  }
  /** 1.2.0 — on a join request: lets them in (approve) or not (decline). */
  approve() {
    return this.bot.decideJoinRequest(this.chatId, this.joinRequest.from.id, true);
  }
  decline() {
    return this.bot.decideJoinRequest(this.chatId, this.joinRequest.from.id, false);
  }
  replyCode(code, lang = 'plaintext', options = {}) {
    return this.bot.sendCode(this.chatId, code, lang, options);
  }
  replyPhoto(file, options = {}) {
    return this.bot.sendPhoto(this.chatId, file, options);
  }
  replyVideo(file, options = {}) {
    return this.bot.sendVideo(this.chatId, file, options);
  }
  replyAudio(file, options = {}) {
    return this.bot.sendAudio(this.chatId, file, options);
  }
  replyVoice(file, options = {}) {
    return this.bot.sendVoice(this.chatId, file, options);
  }
  replyDocument(file, options = {}) {
    return this.bot.sendDocument(this.chatId, file, options);
  }
  replyPoll(question, options, extra = {}) {
    return this.bot.sendPoll(this.chatId, question, options, extra);
  }
  react(emoji) {
    return this.bot.react(this.chatId, this.message.seq, emoji);
  }
  /** Deletes the message (for everyone: the bot must be an admin to delete someone else's). */
  delete() {
    return this.bot.deleteMessage(this.chatId, this.message.seq, true);
  }
  /** On a button: changes the bot's message that has it (text and buttons). */
  edit(text, options = {}) {
    return this.bot.editMessage(this.chatId, this.message.seq, text, options);
  }
  /** The file of the message (a Buffer); { format: 'jpeg' | 'png' } for a picture (1.2.0). */
  download(index = 0, options = {}) {
    return this.bot.download(this.chatId, this.message.seq, index, options);
  }
  /** 1.2.0 — the file of the message this one answers (a Buffer), or null when none. */
  downloadQuoted(index = 0, options = {}) {
    const quoted = this.message?.replyTo;
    if (!quoted) return Promise.resolve(null);
    return this.bot.download(this.chatId, quoted.seq, index, options);
  }
  closeGroup() {
    return this.bot.closeGroup(this.chatId);
  }
  openGroup() {
    return this.bot.openGroup(this.chatId);
  }
  kick(userId) {
    return this.bot.removeMember(this.chatId, userId);
  }
  promote(userId) {
    return this.bot.setMemberRole(this.chatId, userId, 'admin');
  }
  demote(userId) {
    return this.bot.setMemberRole(this.chatId, userId, 'member');
  }
  mute(userId, minutes = 60) {
    return this.bot.muteMember(this.chatId, userId, minutes);
  }
  unmute(userId) {
    return this.bot.muteMember(this.chatId, userId, null);
  }
  inviteLink() {
    return this.bot.getInviteLink(this.chatId);
  }
}

export default OrbitxBot;

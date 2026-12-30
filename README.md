# orbitx-bot 1.2.0

The library to program Bot ORBITX bots for the ORBITX SOCIAL chat.

    import { OrbitxBot } from 'orbitx-bot';
    const bot = new OrbitxBot(process.env.ORBITX_BOT_KEY);
    bot.command('ping', (ctx) => ctx.reply('pong'));
    bot.start();

Documentation: https://ctrl.orbitxspace.com/bots?tab=docs
Full documentation to read or to give to an AI: https://ctrl.orbitxspace.com/downloads/sdk/ORBITX-BOT-es.md
(English: ORBITX-BOT-en.md).

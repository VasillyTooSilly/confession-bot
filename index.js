require('dotenv').config();
const fs = require('fs');
const {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require('discord.js');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Load or create config file
let config = {};
if (fs.existsSync('./config.json')) {
  config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));
} else {
  fs.writeFileSync('./config.json', JSON.stringify({}, null, 2));
}

// Slash commands
const commands = [
  new SlashCommandBuilder()
    .setName('setconfessionchannel')
    .setDescription('Set the confession channel for this server')
    .addChannelOption(option =>
      option
        .setName('channel')
        .setDescription('Select the confession channel')
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild), // only admins can run this

  new SlashCommandBuilder()
    .setName('confess')
    .setDescription('Send an anonymous confession')
    .addStringOption(option =>
      option
        .setName('message')
        .setDescription('Write your confession')
        .setRequired(true)
    ),
].map(command => command.toJSON());

/* Register commands globally
const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
(async () => {
  try {
    console.log('Registering slash commands...');
    await rest.put(
      Routes.applicationCommands(process.env.CLIENT_ID),
      { body: commands }
    );
    console.log('✅ Commands registered globally');
  } catch (error) {
    console.error('❌ Error registering commands:', error);
  }
})();

*/


// When bot is online
client.once('ready', () => {
  console.log(`🤖 Logged in as ${client.user.tag}`);
});

// Command handler
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const guildId = interaction.guild.id;

  // /setconfessionchannel
  if (interaction.commandName === 'setconfessionchannel') {
    const channel = interaction.options.getChannel('channel');
    config[guildId] = channel.id;

    fs.writeFileSync('./config.json', JSON.stringify(config, null, 2));

    await interaction.reply({
      content: `✅ Confession channel set to ${channel}.`,
      ephemeral: true,
    });
    return;
  }

  // /confess
  if (interaction.commandName === 'confess') {
    const confession = interaction.options.getString('message');

    if (!config[guildId]) {
      await interaction.reply({
        content:
          '❌ Confession channel not set! Ask an admin to use `/setconfessionchannel` first.',
        ephemeral: true,
      });
      return;
    }

    const confessionChannel = await client.channels.fetch(config[guildId]);
    await confessionChannel.send(`💬 **Anonymous confession:** ${confession}`);

    await interaction.reply({
      content: '✅ Your confession has been sent anonymously!',
      ephemeral: true,
    });
  }
});

client.login(process.env.TOKEN);

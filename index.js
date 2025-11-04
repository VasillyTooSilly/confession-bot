require('dotenv').config();
const fs = require('fs');
const {
  Client,
  GatewayIntentBits,
  SlashCommandBuilder,
  PermissionFlagsBits,
} = require('discord.js');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Load config file
let config = {};
if (fs.existsSync('./config.json')) {
  config = JSON.parse(fs.readFileSync('./config.json', 'utf8'));
} else {
  fs.writeFileSync('./config.json', JSON.stringify({}, null, 2));
}

// Define slash commands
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
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder()
    .setName('setadminlogchannel')
    .setDescription('Set the admin log channel for confessions')
    .addChannelOption(option =>
      option
        .setName('channel')
        .setDescription('Select the admin log channel')
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),

  new SlashCommandBuilder()
    .setName('confess')
    .setDescription('Send an anonymous confession')
    .addStringOption(option =>
      option
        .setName('message')
        .setDescription('Write your confession')
        .setRequired(true)
    ),
];

// Register commands once when bot is ready
client.once('ready', async () => {
  console.log(`🤖 Logged in as ${client.user.tag}`);
  const data = commands.map(c => c.toJSON());
  await client.application.commands.set(data);
  console.log('✅ Slash commands synced.');
});

// Handle commands
client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const guildId = interaction.guild.id;
  if (!config[guildId]) config[guildId] = {};

  // /setconfessionchannel
  if (interaction.commandName === 'setconfessionchannel') {
    const channel = interaction.options.getChannel('channel');
    config[guildId].confessionChannel = channel.id;
    fs.writeFileSync('./config.json', JSON.stringify(config, null, 2));

    await interaction.reply({
      content: `✅ Confession channel set to ${channel}.`,
      ephemeral: true,
    });
  }

  // /setadminlogchannel
  else if (interaction.commandName === 'setadminlogchannel') {
    const channel = interaction.options.getChannel('channel');
    config[guildId].adminLogChannel = channel.id;
    fs.writeFileSync('./config.json', JSON.stringify(config, null, 2));

    await interaction.reply({
      content: `✅ Admin log channel set to ${channel}.`,
      ephemeral: true,
    });
  }

  // /confess
    else if (interaction.commandName === 'confess') {
      
        // 🕒 Tell Discord you're working on it (prevents timeout)
    await interaction.deferReply({ ephemeral: true });
  
      const confession = interaction.options.getString('message');
      const confessionChannelId = config[guildId].confessionChannel;
      const adminLogChannelId = config[guildId].adminLogChannel;

    if (!confessionChannelId) {
      await interaction.reply({
        content:
          '❌ Confession channel not set! Ask an admin to use `/setconfessionchannel` first.',
        ephemeral: true,
      });
      return;
    }

    // Generate confession number
    if (!config[guildId].counter) config[guildId].counter = 1;
    const number = config[guildId].counter++;

    fs.writeFileSync('./config.json', JSON.stringify(config, null, 2));

    const confessionChannel = await client.channels.fetch(confessionChannelId);
    await confessionChannel.send(
      `💬 **Anonymous confession #${number}:** ${confession}`
    );

   const { EmbedBuilder } = require('discord.js');

// ...

// Send log to admins
if (adminLogChannelId) {
  const logChannel = await client.channels.fetch(adminLogChannelId);

  const logEmbed = new EmbedBuilder()
    .setTitle(`🕵️ Confession #${number}`)
    .addFields(
      { name: 'Sender', value: `${interaction.user.tag}`, inline: true },
      { name: 'Message', value: confession }
    )
    .setColor('Random')
    .setTimestamp();

  await logChannel.send({ embeds: [logEmbed] });
}

  // ✅ Add this reply so the interaction closes properly
  await interaction.reply({
    content: `✅ Your confession #${number} has been sent anonymously.`,
    ephemeral: true,
  });
}
});

client.login(process.env.TOKEN);

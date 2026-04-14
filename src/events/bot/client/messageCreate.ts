import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  type GuildTextBasedChannel,
} from "discord.js";
import { ensureMessageContent, getPrefixCommand } from "@/utils/commands";
import { buildTopggVoteButton, panelMessage } from "@/utils/discord";
import { hasTopggVote } from "@/utils/topgg";
import type { AradhyahClient } from "@/types";

function buildMentionButtons(client: AradhyahClient) {
  return [
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("Invite")
        .setStyle(ButtonStyle.Link)
        .setURL(
          `https://discord.com/oauth2/authorize?client_id=${client.user?.id}&permissions=8&scope=bot%20applications.commands`,
        )
        .setEmoji({ id: "1492972435308548157" }),
      new ButtonBuilder()
        .setLabel("Support")
        .setStyle(ButtonStyle.Link)
        .setURL("https://discord.gg/YOUR_SERVER")
        .setEmoji({ id: "1491915204999778364" }),
    ),
  ];
}

export default function registerMessageCreate(client: AradhyahClient): void {
  client.on("messageCreate", async (message) => {
    try {
      if (!message.guild || message.author.bot || !client.user) {
        return;
      }

      const botWasMentioned = message.mentions.users.has(client.user.id);

      if (botWasMentioned) {
        await message.reply(
          panelMessage({
            panel: {
              eyebrow: "Aradhyah Music",
              title: `Welcome to ${client.user.username} ✨`,
              description:
                "Engineered for excellence — I provide high-quality audio with advanced controls.",

              lines: [
                `Quick Startup: \`${client.config.prefix}play <song>\` to begin`,
                `Want to view all commands? use \`${client.config.prefix}help\``,
                ``,
                `Most used commands`,
                `\`/play\` • \`/autoplay\` • \`/247\``,
                `Prefix: \`${client.config.prefix}\``,
                ``,
                `Add me to more servers if you enjoy Aradhyah Music.`,
              ],

              imageUrl:
                "https://cdn.discordapp.com/attachments/1472498552214388748/1490651242618163200/standard_1.gif?ex=69dd6667&is=69dc14e7&hm=80769517d746b6e1bc343c1e0642e76953da60a8f2b94a7f85f543f6dfbdecb8&",
            },
            components: buildMentionButtons(client),
          }),
        );
        return;
      }

      const args = ensureMessageContent(message, client.config.prefix);
      if (!args) {
        return;
      }

      const commandName = args.shift()?.toLowerCase();
      if (!commandName) {
        return;
      }

      const command = getPrefixCommand(client, commandName);
      if (!command) {
        return;
      }

      const permissionChannel = message.channel as GuildTextBasedChannel;

      if (command.developerOnly && !client.config.developers.includes(message.author.id)) {
        await message.channel.send(
          panelMessage({
            panel: {
              eyebrow: "Restricted",
              title: "Developer only",
              description: `${command.name} is reserved for developers.`,
            },
          }),
        );
        return;
      }

      if (command.voteOnly) {
        const voted = await hasTopggVote(client, message.author.id);
        if (!voted) {
          const voteButton = buildTopggVoteButton(client.config.clientid);
          await message.channel.send(
            panelMessage({
              panel: {
                eyebrow: "Vote required",
                title: "Top.gg vote required",
                description: "Vote for the bot on Top.gg to unlock this command.",
              },
              components: voteButton ? [voteButton] : undefined,
            }),
          );
          return;
        }
      }

      if (command.userPermissions?.length && message.member) {
        const permissions = PermissionsBitField.resolve(command.userPermissions);
        if (!permissionChannel.permissionsFor(message.member)?.has(permissions)) {
          await message.channel.send(
            panelMessage({
              panel: {
                eyebrow: "Permissions",
                title: "Missing permissions",
                description: `You need these permissions: ${command.userPermissions.join(", ")}.`,
              },
            }),
          );
          return;
        }
      }

      if (command.clientPermissions?.length && message.guild.members.me) {
        const permissions = PermissionsBitField.resolve(command.clientPermissions);
        if (!permissionChannel.permissionsFor(message.guild.members.me)?.has(permissions)) {
          await message.channel.send(
            panelMessage({
              panel: {
                eyebrow: "Permissions",
                title: "Bot permissions missing",
                description: `I need these permissions: ${command.clientPermissions.join(", ")}.`,
              },
            }),
          );
          return;
        }
      }

      if (command.category === "music" && message.guild.members.me) {
        const me = message.guild.members.me;
        const voicePermissions = message.member?.voice.channel?.permissionsFor(me);
        const textPermissions = permissionChannel.permissionsFor(me);

        const missingVoice = !voicePermissions?.has([
          PermissionsBitField.Flags.Connect,
          PermissionsBitField.Flags.Speak,
          PermissionsBitField.Flags.ViewChannel,
        ]);

        const missingText = !textPermissions?.has([
          PermissionsBitField.Flags.ViewChannel,
          PermissionsBitField.Flags.SendMessages,
          PermissionsBitField.Flags.EmbedLinks,
        ]);

        if (missingVoice || missingText) {
          await message.channel.send(
            panelMessage({
              panel: {
                eyebrow: "Permissions",
                title: "Missing music permissions",
                description:
                  "I need ViewChannel, SendMessages, EmbedLinks, Connect, and Speak permissions to run music commands.",
              },
            }),
          );
          return;
        }
      }

      await command.run(client, message, args);
    } catch (error) {
      const messageText = error instanceof Error ? error.message : String(error);
      await message.channel.send(
        panelMessage({
          panel: {
            eyebrow: "Runtime error",
            title: "Message command failed",
            description: messageText,
          },
        }),
      );
    }
  });
}
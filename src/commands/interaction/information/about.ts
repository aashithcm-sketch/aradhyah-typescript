import { panelReply } from "@/utils/discord";
import type { SlashCommand } from "@/types";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";

const command: SlashCommand = {
  name: "about",
  description: "Show an overview of the bot and its current reach.",

  async run(client, interaction) {
    const guilds = client.guilds.cache.size;
    const users = client.guilds.cache.reduce((total, guild) => total + guild.memberCount, 0);
    const players = client.riffy.players.size;

    const runtimeNodes = Array.from(((client.riffy as typeof client.riffy & {
      nodeMap?: Map<string, { connected?: boolean; isConnected?: boolean }>;
    }).nodeMap ?? new Map()).values());

    const connectedNodes = runtimeNodes.filter((node) => node.connected ?? node.isConnected).length;

    const uptime = process.uptime();
    const days = Math.floor(uptime / 86400);
    const hours = Math.floor((uptime % 86400) / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setLabel("Invite Bot")
        .setStyle(ButtonStyle.Link)
        .setURL("https://discord.com/oauth2/authorize?client_id=1490601119850696716&permissions=2595924945140976&integration_type=0&scope=bot+applications.commands")
        .setEmoji({ id: "1492972435308548157" }),

      new ButtonBuilder()
        .setLabel("Support Server")
        .setStyle(ButtonStyle.Link)
        .setURL("https://discord.gg/qnsPnTv68T")
        .setEmoji({ id: "1492972934787108945" }),
    );

    const replyData = panelReply({
      panel: {
        eyebrow: "",
        title: "<:aradhyah:1492143666041720832> **Aradhyah Music**",
        imageUrl: "https://cdn.discordapp.com/attachments/1472498552214388748/1490651242618163200/standard_1.gif?ex=69dd6667&is=69dc14e7&hm=80769517d746b6e1bc343c1e0642e76953da60a8f2b94a7f85f543f6dfbdecb8&",
        lines: [
          "**Aradhyah** — designed for those who demand nothing but the finest sound.",
          "",
          `<:connected:1492970391604428860> **Servers connected:** ${guilds}`,
          `<:user:1492970391604428860> **Users reached:** ${users}`,
          `<:connected:1492970391604428860> **Active players:** ${players}`,
          `<:connected:1492970391604428860> **Connected nodes:** ${connectedNodes}`,
          `<:uptime:1492970391604428860> **Uptime:** ${days}d ${hours}h ${minutes}m`,
          `<:minnal:1492970391604428860> **Gateway latency:** ${client.ws.ping}ms`,
          `<:minnal:1492970391604428860> **Runtime:** ${process.version}`,
          "",
          "**Quick Links**",
          "Use the buttons below to invite Aradhyah or join the support server.",
        ],
      },
    });

    await interaction.reply({
      ...replyData,
      components: [...(replyData.components ?? []), row],
    });
  },
};

export default command;
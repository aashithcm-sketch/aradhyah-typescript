import { panelReply } from "@/utils/discord";
import type { SlashCommand } from "@/types";

function formatDuration(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

function formatRelative(totalSeconds: number) {
  const days = Math.floor(totalSeconds / 86400);
  if (days > 0) return `${days} day${days === 1 ? "" : "s"} ago`;

  const hours = Math.floor(totalSeconds / 3600);
  if (hours > 0) return `${hours} hour${hours === 1 ? "" : "s"} ago`;

  const minutes = Math.floor(totalSeconds / 60);
  if (minutes > 0) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;

  return "just now";
}

const command: SlashCommand = {
  name: "uptime",
  description: "Show bot uptime.",

  async run(_client, interaction) {
    const uptimeSeconds = Math.floor(process.uptime());
    const startedAt = new Date(Date.now() - uptimeSeconds * 1000);

    await interaction.reply(
      panelReply({
        panel: {
          eyebrow: "",
          title: "<:minnal:1491916560791634130> Aradhyah Uptime",
          imageUrl:
            "https://cdn.discordapp.com/attachments/1472498552214388748/1490651242618163200/standard_1.gif?ex=69dd6667&is=69dc14e7&hm=80769517d746b6e1bc343c1e0642e76953da60a8f2b94a7f85f543f6dfbdecb8&",
          description:
            `<:dot:1492970391604428860> **System Uptime:**\n` +
            `\`${formatDuration(uptimeSeconds)}\`\n\n` +
            `<:dot:1492970416720052407> **Started:**\n` +
            `\`${formatRelative(uptimeSeconds)}\``,
          lines: [
            `Aradhyah has been live and operational since \`${startedAt.toLocaleString("en-GB", {
              weekday: "long",
              day: "2-digit",
              month: "long",
              year: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}\``,
          ],
        },
      }),
    );
  },
};

export default command;
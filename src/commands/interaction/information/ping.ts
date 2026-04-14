import { panelReply } from "@/utils/discord";
import type { SlashCommand } from "@/types";

function formatRelativeUptime(totalSeconds: number): string {
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  if (days > 0) return `${days} day${days === 1 ? "" : "s"} ago`;
  if (hours > 0) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  if (minutes > 0) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  return "just now";
}

const command: SlashCommand = {
  name: "ping",
  description: "Show current latency and process uptime.",

  async run(client, interaction) {
    const uptimeSeconds = Math.floor(process.uptime());

    const shardId = interaction.guild?.shardId ?? 0;
    const shardCount = client.shard?.count ?? 1;

    await interaction.reply(
      panelReply({
        panel: {
          eyebrow: "",
          title: "<:minal:1491916560791634130> Connection Latency",
          description:
            "Displaying Aradhyah’s current network latency and shard performance metrics",
          imageUrl:
            "https://cdn.discordapp.com/attachments/1472498552214388748/1490651242618163200/standard_1.gif?ex=69dd6667&is=69dc14e7&hm=80769517d746b6e1bc343c1e0642e76953da60a8f2b94a7f85f543f6dfbdecb8&",
          lines: [
            `<:dot:1492970391604428860> **Shard:** \`${shardId}\``,
            `<:dot:1492970416720052407> **Gateway:** \`${client.ws.ping}ms\``,
            `<:dot:1492970416720052407> **Shards:** \`${shardCount} shard${shardCount === 1 ? "" : "s"}\``,
            `<:dot:1492970416720052407> **Up since:** \`${formatRelativeUptime(uptimeSeconds)}\``,
            `<:dot:1492970416720052407> **Node.js:** \`${process.version}\``,
          ],
        },
      }),
    );
  },
};

export default command;
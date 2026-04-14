import { panelReply } from "@/utils/discord";
import type { SlashCommand } from "@/types";

const command: SlashCommand = {
  name: "shards",
  description: "Show shard information.",
  developerOnly: true,

  async run(client, interaction) {
    const shardId = client.shard?.ids.join(", ") ?? "0";
    const shardCount = client.shard?.count ?? 1;

    await interaction.reply(panelReply({
      panel: {
        eyebrow: "Developer",
        title: "<:shards:1492502494486593566> Shard status",
        lines: [
          `<:gear:1492502860993138861>Current shard ids: ${shardId}`,
          `<:gear:1492502860993138861>Total shards: ${shardCount}`,
          `<:guild:1492503353463275630>Guilds on this shard: ${client.guilds.cache.size}`,
          `<:usert:1491916058788102337>Users cached on this shard: ${client.users.cache.size}`,
        ],
      },
    }));
  },
};

export default command;

import { getPlayer } from "@/utils/commands";
import { formatDuration, panelReply } from "@/utils/discord";
import type { SlashCommand } from "@/types";

const command: SlashCommand = {
  name: "queue",
  description: "Show the active queue and the next tracks.",
  inVoice: true,
  sameVoice: true,
  player: true,
  current: true,

  async run(client, interaction) {
    const player = getPlayer(client, interaction.guildId)!;
    const queue = player.queue.length > 10 ? player.queue.slice(0, 10) : player.queue;
    const upcoming = queue.length > 0
      ? queue.map((track, index) => `${index + 1}. ${track.info.title} - ${track.info.author}`).join("\n")
      : "No tracks are waiting in the queue.";

    await interaction.reply(panelReply({
      panel: {
        eyebrow: "",
        title: "Playback queue",
        imageUrl: player.current?.info.thumbnail,
        lines: [
          `<a:play:1492981750232780810>Now playing: ${player.current!.info.title}`,
          `<:line:1492970416720052407>Duration: ${formatDuration(player.current!.info.length)}`,
          `<:line:1492970416720052407>Queue size: ${player.queue.length}`,
          `<:line:1492970416720052407>Loop mode: ${player.loop}`,
          "Upcoming tracks",
          upcoming,
        ],
      },
    }));
  },
};

export default command;

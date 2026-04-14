import { getPlayer } from "@/utils/commands";
import { formatDuration, panelReply, progressBar, requesterName } from "@/utils/discord";
import type { SlashCommand } from "@/types";

const command: SlashCommand = {
  name: "nowplaying",
  description: "Show the current track and playback progress.",
  inVoice: true,
  sameVoice: true,
  player: true,
  current: true,

  async run(client, interaction) {
    const player = getPlayer(client, interaction.guildId)!;
    const track = player.current!;

    await interaction.reply(panelReply({
      panel: {
        eyebrow: "",
        title: "<:now:1492970442351317002>Now playing",
        imageUrl: track.info.thumbnail,
        lines: [
          `[${track.info.title}](${track.info.uri})`,
          `<:artist:1492979468917280861>Artist: ${track.info.author}`,
          `<:line:1492970416720052407>Progress: ${formatDuration(player.position)} ${progressBar(player.position, track.info.length)} ${formatDuration(track.info.length)}`,
          `<:line:1492970416720052407>Requested by: ${requesterName(track)}`,
          `<:line:1492970416720052407>Loop mode: ${player.loop}`,
          `<:line:1492970416720052407>Autoplay: ${player.isAutoplay ? "enabled" : "disabled"}`,
        ],
      },
    }));
  },
};

export default command;

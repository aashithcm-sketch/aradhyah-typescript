import { ApplicationCommandOptionType, type GuildMember } from "discord.js";
import { ensurePlayerConnection } from "@/utils/commands";
import { panelEdit, panelReply } from "@/utils/discord";
import type { ExtendedTrack, SlashCommand } from "@/types";

const command: SlashCommand = {
  name: "play",
  description: "Search for a track or playlist and add it to the queue.",
  inVoice: true,
  options: [
    {
      name: "query",
      description: "A search term or direct URL",
      type: ApplicationCommandOptionType.String,
      required: true,
    },
  ],

  async run(client, interaction) {
    if (!interaction.inGuild()) {
      await interaction.reply(
        panelReply({
          ephemeral: true,
          panel: {
            eyebrow: "Voice required",
            title: "Server only",
            description: "This command can only be used in a server.",
          },
        }),
      );
      return;
    }

    const query = interaction.options.getString("query", true);
    const member = interaction.member as GuildMember;
    const voiceChannel = member.voice.channel;

    if (!voiceChannel) {
      await interaction.reply(
        panelReply({
          ephemeral: true,
          panel: {
            eyebrow: "Voice required",
            title: "Join a voice channel",
            description: "You must join a voice channel before playing music.",
          },
        }),
      );
      return;
    }

    await interaction.deferReply();

    const player = await ensurePlayerConnection(
      client,
      interaction.guildId,
      voiceChannel.id,
      interaction.channelId,
    );

    const resolve = await client.riffy.resolve({ query, requester: member });
    const tracks = resolve.tracks as ExtendedTrack[];

    if (tracks.length === 0) {
      await interaction.editReply(
        panelEdit({
          panel: {
            eyebrow: "Search",
            title: "No results found",
            description: "No tracks matched your request.",
          },
        }),
      );
      return;
    }

    if (resolve.loadType === "playlist") {
      for (const track of tracks) {
        track.info.requester = member;
        player.queue.add(track);
      }

      await interaction.editReply(
        panelEdit({
          panel: {
            eyebrow: "",
            title: "<a:tick:1492980370633658530>Playlist added",
            lines: [
              `<:dot:1492970391604428860>Playlist: ${resolve.playlistInfo.name ?? "Unnamed playlist"}`,
              `<:dot:1492970391604428860>Tracks queued: ${tracks.length}`,
              `<:dot:1492970391604428860>Queue size: ${player.queue.size}`,
            ],
          },
        }),
      );
    } else {
      const track = tracks.shift();

      if (!track) {
        await interaction.editReply(
          panelEdit({
            panel: {
              eyebrow: "Search",
              title: "No results found",
              description: "No tracks matched your request.",
            },
          }),
        );
        return;
      }

      track.info.requester = member;
      player.queue.add(track);

      await interaction.editReply(
        panelEdit({
          panel: {
            eyebrow: "Queue",
            title: "Track added",
            imageUrl: track.info.thumbnail,
            lines: [
              `[${track.info.title}](${track.info.uri})`,
              `Artist: ${track.info.author}`,
              `Position: ${player.queue.size}`,
            ],
          },
        }),
      );
    }

    try {
      if (player.paused) {
        await player.pause(false);
      }

      if (!player.playing) {
        player.current = undefined;
        await player.play();
      }
    } catch (error) {
      await interaction.followUp(
        panelReply({
          ephemeral: true,
          panel: {
            eyebrow: "Playback",
            title: "Player start failed",
            description: error instanceof Error ? error.message : String(error),
          },
        }),
      );
    }
  },
};

export default command;
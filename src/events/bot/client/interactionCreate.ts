/**
 * Project: Aradhyah Music
 * Author: KoDdy, Razi
 * Organization: Infinity
 *
 * This project is open-source and free to use, modify, and distribute.
 * If you encounter any issues, errors, or have questions,
 * please contact us through the official support server:
 * https://discord.gg/fbu64BmPFD
 */

import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionsBitField,
  type GuildTextBasedChannel,
  type GuildMember,
} from "discord.js";
import { getActivePlayer, hasCurrentTrack } from "@/utils/commands";
import {
  buildPanel,
  buildTopggVoteButton,
  formatTrackDuration,
  panelReply,
  truncate,
} from "@/utils/discord";
import { hasTopggVote } from "@/utils/topgg";
import { clearVoiceChannelStatus } from "@/utils/voiceStatus";
import type { AradhyahClient } from "@/types";

type PlayerFilterMethods = {
  clearFilters: () => Promise<unknown> | unknown;
  setBassboost: (enabled: boolean, options?: { value?: number }) => Promise<unknown> | unknown;
  setNightcore: (enabled: boolean, options?: { rate?: number }) => Promise<unknown> | unknown;
  setVaporwave: (enabled: boolean, options?: { pitch?: number }) => Promise<unknown> | unknown;
  set8D: (enabled: boolean, options?: { rotationHz?: number }) => Promise<unknown> | unknown;
  setKaraoke: (
    enabled: boolean,
    options?: {
      level?: number;
      monoLevel?: number;
      filterBand?: number;
      filterWidth?: number;
    },
  ) => Promise<unknown> | unknown;
  setTremolo: (
    enabled: boolean,
    options?: {
      frequency?: number;
      depth?: number;
    },
  ) => Promise<unknown> | unknown;
  setVibrato: (
    enabled: boolean,
    options?: {
      frequency?: number;
      depth?: number;
    },
  ) => Promise<unknown> | unknown;
};

type PlayerWithFilterState = {
  filter?: string;
  filters: PlayerFilterMethods;
};

function canUseFilters(player: unknown): player is PlayerWithFilterState {
  return (
    typeof player === "object" &&
    player !== null &&
    "filters" in player &&
    typeof (player as { filters?: unknown }).filters === "object" &&
    (player as { filters?: unknown }).filters !== null
  );
}

function getFilterName(player: unknown): string {
  if (typeof player === "object" && player !== null && "filter" in player) {
    const value = (player as { filter?: string }).filter;
    return value && value.length > 0 ? value : "None";
  }

  return "None";
}

function controlsRows(paused = false) {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("player_previous")
      .setEmoji("⏮️")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_rewind")
      .setEmoji("⏪")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_toggle_pause")
      .setEmoji(paused ? "▶️" : "⏸️")
      .setStyle(ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId("player_forward")
      .setEmoji("⏩")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_skip")
      .setEmoji("⏭️")
      .setStyle(ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("player_volume_down")
      .setEmoji("🔉")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_filter")
      .setEmoji("🎛️")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_stop")
      .setEmoji("⏹️")
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId("player_shuffle")
      .setEmoji("🔀")
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_volume_up")
      .setEmoji("🔊")
      .setStyle(ButtonStyle.Secondary),
  );

  return [row1, row2];
}

function buildFilterRows(activeFilter: string) {
  const current = activeFilter.toLowerCase();

  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("filter_bass")
      .setLabel("Bass")
      .setStyle(current === "bass boost" ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("filter_nightcore")
      .setLabel("Nightcore")
      .setStyle(current === "nightcore" ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("filter_vaporwave")
      .setLabel("Vapor")
      .setStyle(current === "vaporwave" ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("filter_8d")
      .setLabel("8D")
      .setStyle(current === "8d" ? ButtonStyle.Primary : ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("filter_karaoke")
      .setLabel("Karaoke")
      .setStyle(current === "karaoke" ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("filter_tremolo")
      .setLabel("Tremolo")
      .setStyle(current === "tremolo" ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("filter_vibrato")
      .setLabel("Vibrato")
      .setStyle(current === "vibrato" ? ButtonStyle.Primary : ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("filter_reset")
      .setLabel("Reset")
      .setStyle(current === "none" ? ButtonStyle.Success : ButtonStyle.Danger),
  );

  return [row1, row2];
}

async function updateNowPlayingMessage(player: any): Promise<void> {
  if (!player?.message || !player?.current) {
    return;
  }

  const track = player.current;

  const panel = buildPanel({
    eyebrow: "Aradhyah Music",
    title: "Now Playing",
    imageUrl: track.info.thumbnail,
    lines: [
      `[${truncate(track.info.title || "Unknown title", 60)}](${track.info.uri})`,
      `${truncate(track.info.author || "Unknown artist", 40)}`,
      "",
      `Duration: ${formatTrackDuration(track)}`,
      `Volume: ${player.volume}%`,
      `Loop: ${player.loop || "off"}`,
      `Autoplay: ${player.autoplay ? "On" : "Off"}`,
      `Filter: ${getFilterName(player)}`,
      "",
      `Requested by: ${track.info.requester?.user.username ?? "Unknown user"}`,
    ],
  });

  await player.message
    .edit({
      components: [panel, ...controlsRows(player.paused)] as any,
    })
    .catch(() => undefined);
}

export default function registerInteractionCreate(client: AradhyahClient): void {
  client.on("interactionCreate", async (interaction) => {
    if (!interaction.inGuild()) {
      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith("player_")) {
      const member = interaction.member as GuildMember;
      const guild = interaction.guild!;
      const player = getActivePlayer(client, interaction.guildId);

      if (!player) {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "No active player",
              description: "There is no active player in this server.",
            },
          }),
        );
        return;
      }

      const memberChannelId = member.voice.channelId;
      const botChannelId = guild.members.me?.voice.channelId ?? null;

      if (!memberChannelId || (botChannelId && memberChannelId !== botChannelId)) {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Voice required",
              title: "Wrong voice channel",
              description: "You must be in the same voice channel as the bot to use player controls.",
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_toggle_pause") {
        if (!hasCurrentTrack(player)) {
          await interaction.reply(
            panelReply({
              ephemeral: true,
              panel: {
                eyebrow: "Playback",
                title: "Nothing is playing",
                description: "Start playback before using player controls.",
              },
            }),
          );
          return;
        }

        await player.pause(!player.paused);
        await updateNowPlayingMessage(player);

        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: player.paused ? "Playback paused" : "Playback resumed",
              description: player.paused ? "The current track is paused." : "The current track resumed.",
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_rewind") {
        if (!hasCurrentTrack(player)) {
          await interaction.reply(
            panelReply({
              ephemeral: true,
              panel: {
                eyebrow: "Playback",
                title: "Nothing is playing",
                description: "Start playback before using controls.",
              },
            }),
          );
          return;
        }

        const current = Number(player.position ?? 0);
        const seekTo = Math.max(0, current - 10000);

        await player.seek(seekTo);
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Rewind",
              description: "Moved back 10 seconds.",
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_forward") {
        if (!hasCurrentTrack(player)) {
          await interaction.reply(
            panelReply({
              ephemeral: true,
              panel: {
                eyebrow: "Playback",
                title: "Nothing is playing",
                description: "Start playback before using controls.",
              },
            }),
          );
          return;
        }

        const current = Number(player.position ?? 0);
        const duration = Number(player.current?.info.length ?? 0);
        const seekTo = Math.min(duration, current + 10000);

        await player.seek(seekTo);
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Forward",
              description: "Skipped forward 10 seconds.",
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_skip") {
        if (!hasCurrentTrack(player)) {
          await interaction.reply(
            panelReply({
              ephemeral: true,
              panel: {
                eyebrow: "Playback",
                title: "Nothing is playing",
                description: "Start playback before using player controls.",
              },
            }),
          );
          return;
        }

        const skippedTitle = player.current?.info.title ?? "current track";
        await player.stop();
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Track skipped",
              description: `Skipped ${skippedTitle}.`,
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_stop") {
        const voiceChannelId = player.voiceChannel ?? null;

        player.queue.clear();

        if (voiceChannelId) {
          await clearVoiceChannelStatus(client, voiceChannelId);
        }

        if (player.message) {
          await player.message.delete().catch(() => undefined);
          player.message = null as never;
        }

        await player.destroy();

        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Playback stopped",
              description: "Stopped playback, cleared the queue, cleared voice status, and disconnected from voice.",
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_queue") {
        const lines =
          player.queue.length > 0
            ? player.queue
              .slice(0, 10)
              .map((track: any, index: number) => `${index + 1}. ${track.info.title} - ${track.info.author}`)
            : ["No tracks are waiting in the queue."];

        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Queue",
              title: "Current Queue",
              lines: [`Now playing: ${player.current?.info.title ?? "Nothing"}`, `Queue size: ${player.queue.length}`, ...lines],
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_filter") {
        await interaction
          .reply({
            ephemeral: true,
            components: buildFilterRows(getFilterName(player)) as any,
          })
          .catch(() => undefined);
        return;
      }

      if (interaction.customId === "player_volume_up") {
        const nextVolume = Math.min(200, Number(player.volume ?? 100) + 10);
        await player.setVolume(nextVolume);
        await updateNowPlayingMessage(player);

        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Volume increased",
              description: `Volume is now ${nextVolume}%.`,
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_volume_down") {
        const nextVolume = Math.max(0, Number(player.volume ?? 100) - 10);
        await player.setVolume(nextVolume);
        await updateNowPlayingMessage(player);

        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Volume decreased",
              description: `Volume is now ${nextVolume}%.`,
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_shuffle") {
        if (player.queue.length < 2) {
          await interaction.reply(
            panelReply({
              ephemeral: true,
              panel: {
                eyebrow: "Queue",
                title: "Not enough tracks",
                description: "Add more tracks to the queue before shuffling.",
              },
            }),
          );
          return;
        }

        player.queue.shuffle();

        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Queue",
              title: "Queue shuffled",
              description: "The upcoming tracks were shuffled.",
            },
          }),
        );
        return;
      }

      if (interaction.customId === "player_previous") {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Previous unavailable",
              description: "Previous track is not set up in this build yet.",
            },
          }),
        );
        return;
      }

      return;
    }

    if (interaction.isButton() && interaction.customId.startsWith("filter_")) {
      const member = interaction.member as GuildMember;
      const guild = interaction.guild!;
      const player = getActivePlayer(client, interaction.guildId);

      if (!player || !hasCurrentTrack(player)) {
        await interaction.deferUpdate().catch(() => undefined);
        return;
      }

      const memberChannelId = member.voice.channelId;
      const botChannelId = guild.members.me?.voice.channelId ?? null;

      if (!memberChannelId || (botChannelId && memberChannelId !== botChannelId)) {
        await interaction.deferUpdate().catch(() => undefined);
        return;
      }

      if (!canUseFilters(player)) {
        await interaction.deferUpdate().catch(() => undefined);
        return;
      }

      await interaction.deferUpdate().catch(() => undefined);

      try {
        await player.filters.clearFilters();

        switch (interaction.customId) {
          case "filter_bass":
            await player.filters.setBassboost(true, { value: 2 });
            (player as any).filter = "Bass Boost";
            break;

          case "filter_nightcore":
            await player.filters.setNightcore(true, { rate: 1.5 });
            (player as any).filter = "Nightcore";
            break;

          case "filter_vaporwave":
            await player.filters.setVaporwave(true, { pitch: 0.5 });
            (player as any).filter = "Vaporwave";
            break;

          case "filter_8d":
            await player.filters.set8D(true, { rotationHz: 0.2 });
            (player as any).filter = "8D";
            break;

          case "filter_karaoke":
            await player.filters.setKaraoke(true, {
              level: 1,
              monoLevel: 1,
              filterBand: 220,
              filterWidth: 100,
            });
            (player as any).filter = "Karaoke";
            break;

          case "filter_tremolo":
            await player.filters.setTremolo(true, { frequency: 4, depth: 0.75 });
            (player as any).filter = "Tremolo";
            break;

          case "filter_vibrato":
            await player.filters.setVibrato(true, { frequency: 4, depth: 0.75 });
            (player as any).filter = "Vibrato";
            break;

          case "filter_reset":
            (player as any).filter = "None";
            break;

          default:
            (player as any).filter = "None";
            break;
        }

        await updateNowPlayingMessage(player);

        await interaction
          .editReply({
            components: buildFilterRows(getFilterName(player)) as any,
          })
          .catch(() => undefined);
      } catch {
        await interaction
          .editReply({
            components: buildFilterRows(getFilterName(player)) as any,
          })
          .catch(() => undefined);
      }

      return;
    }

    if (!interaction.isChatInputCommand()) {
      return;
    }

    const command = client.slashCommands.get(interaction.commandName);
    if (!command) {
      await interaction.reply(
        panelReply({
          ephemeral: true,
          panel: {
            eyebrow: "Request rejected",
            title: "Unknown command",
            description: `The command ${interaction.commandName} is not available in this build.`,
          },
        }),
      );
      return;
    }

    try {
      const guild = interaction.guild!;
      const member = interaction.member as GuildMember;
      const player = getActivePlayer(client, interaction.guildId);
      const memberChannelId = member.voice.channelId;
      const botChannelId = guild.members.me?.voice.channelId ?? null;
      const permissionChannel = interaction.channel as GuildTextBasedChannel | null;

      if (command.developerOnly && !client.config.developers.includes(interaction.user.id)) {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Restricted",
              title: "Developer only",
              description: `/${interaction.commandName} is reserved for bot developers.`,
            },
          }),
        );
        return;
      }

      if (command.voteOnly) {
        const voted = await hasTopggVote(client, interaction.user.id);
        if (!voted) {
          const voteButton = buildTopggVoteButton(client.config.clientid);
          await interaction.reply(
            panelReply({
              ephemeral: true,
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

      if (command.userPermissions?.length) {
        const permissions = PermissionsBitField.resolve(command.userPermissions);
        if (!permissionChannel?.permissionsFor(member)?.has(permissions)) {
          await interaction.reply(
            panelReply({
              ephemeral: true,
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

      if (command.clientPermissions?.length) {
        const permissions = PermissionsBitField.resolve(command.clientPermissions);
        const me = guild.members.me;
        if (!me || !permissionChannel?.permissionsFor(me)?.has(permissions)) {
          await interaction.reply(
            panelReply({
              ephemeral: true,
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

      if (command.category === "music") {
        const me = guild.members.me;
        const voicePermissions = member.voice.channel && me ? member.voice.channel.permissionsFor(me) : null;
        const textPermissions = permissionChannel && me ? permissionChannel.permissionsFor(me) : null;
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
          await interaction.reply(
            panelReply({
              ephemeral: true,
              panel: {
                eyebrow: "Permissions",
                title: "Missing music permissions",
                description: "I need ViewChannel, SendMessages, EmbedLinks, Connect, and Speak permissions to run music commands.",
              },
            }),
          );
          return;
        }
      }

      if (command.inVoice && !memberChannelId) {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Voice required",
              title: "Join a voice channel",
              description: "You must be in a voice channel before using this command.",
            },
          }),
        );
        return;
      }

      if (command.sameVoice && botChannelId && memberChannelId !== botChannelId) {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Voice required",
              title: "Wrong voice channel",
              description: "You must join the same voice channel as the bot.",
            },
          }),
        );
        return;
      }

      if (command.player && !player) {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "No active player",
              description: "There is no active player in this server.",
            },
          }),
        );
        return;
      }

      if (command.current && !hasCurrentTrack(player)) {
        await interaction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Playback",
              title: "Nothing is playing",
              description: "Start playback before using this command.",
            },
          }),
        );
        return;
      }

      await command.run(client, interaction);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);

      if (interaction.deferred || interaction.replied) {
        await interaction.followUp(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Runtime error",
              title: "Command failed",
              description: message,
            },
          }),
        );
        return;
      }

      await interaction.reply(
        panelReply({
          ephemeral: true,
          panel: {
            eyebrow: "Runtime error",
            title: "Command failed",
            description: message,
          },
        }),
      );
    }
  });
}
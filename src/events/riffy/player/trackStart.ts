import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  type Message,
} from "discord.js";
import { buildPanel, formatTrackDuration, truncate, isSendableChannel } from "@/utils/discord";
import { buildTrackVoiceStatus, setVoiceChannelStatus } from "@/utils/voiceStatus";
import type { ExtendedPlayer, ExtendedTrack, AradhyahClient } from "@/types";

type PlayerWithFilterState = ExtendedPlayer & {
  filter?: string;
};

function getActiveFilter(player: ExtendedPlayer): string {
  return (player as PlayerWithFilterState).filter ?? "None";
}

/* ===================== CONTROLS (UPDATED WITH CUSTOM EMOJIS) ===================== */
function controlsRows(paused = false) {
  const row1 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("player_previous")
      .setEmoji({ id: "1493003758572011541", name: "previous" })
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_rewind")
      .setEmoji({ id: "1493008005485170799", name: "rewind" })
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_toggle_pause")
      .setEmoji(
        paused
          ? { id: "1493003785361166426", name: "play" }
          : { id: "1493003654498750495", name: "pause" },
      )
      .setStyle(ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId("player_forward")
      .setEmoji({ id: "1493003818453962993", name: "forward" })
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_skip")
      .setEmoji({ id: "1493003876847325254", name: "skip" })
      .setStyle(ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId("player_volume_down")
      .setEmoji({ id: "1493003612346122322", name: "volume_down" })
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_filter")
      .setEmoji({ id: "1493003673763188766", name: "filter" })
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_stop")
      .setEmoji({ id: "1493003898468958299", name: "stop" })
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId("player_shuffle")
      .setEmoji({ id: "1493003855489925336", name: "shuffle" })
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId("player_volume_up")
      .setEmoji({ id: "1493003633430630611", name: "volume_up" })
      .setStyle(ButtonStyle.Secondary),
  );

  return [row1, row2];
}
/* ===================== END CONTROLS ===================== */

function buildNowPlayingComponents(player: ExtendedPlayer, track: ExtendedTrack) {
  const panel = buildPanel({
    eyebrow: "",
    title: "<a:cd:1491913022682435665>Now Playing",
    imageUrl: track.info.thumbnail,
    lines: [
      `[${truncate(track.info.title || "Unknown title", 60)}](${track.info.uri})`,
      `${truncate(track.info.author || "Unknown artist", 40)}`,
      "",
      `Duration: ${formatTrackDuration(track)}`,
      `Volume: ${player.volume}%`,
      `Loop: ${player.loop || "off"}`,
      `Autoplay: ${player.autoplay ? "On" : "Off"}`,
      `Filter: ${getActiveFilter(player)}`,
      "",
      `Requested by: ${track.info.requester?.user.username ?? "Unknown user"}`,
    ],
  });

  return [panel, ...controlsRows(player.paused)] as any;
}

async function safeDeleteMessage(message: Message | null | undefined) {
  if (!message) return;

  try {
    await message.delete();
  } catch {
    return;
  }
}

export default function registerTrackStart(client: AradhyahClient): void {
  client.riffy.on("trackStart", async (rawPlayer, rawTrack) => {
    const player = rawPlayer as ExtendedPlayer;
    const track = rawTrack as ExtendedTrack;
    const channel = client.channels.cache.get(player.textChannel);

    if (player.voiceChannel) {
      await setVoiceChannelStatus(
        client,
        player.voiceChannel,
        buildTrackVoiceStatus(track.info.title || "Unknown Track"),
      );
    }

    if (!isSendableChannel(channel)) return;

    const oldMessage = (player.message as Message | null | undefined) ?? null;

    if (oldMessage) {
      await safeDeleteMessage(oldMessage);
      player.message = null as never;
    }

    const message = await channel.send({
      flags: MessageFlags.IsComponentsV2,
      components: buildNowPlayingComponents(player, track),
    });

    player.message = message as never;
  });
}
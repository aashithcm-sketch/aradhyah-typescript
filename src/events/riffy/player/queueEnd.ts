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

import { panelMessage } from "@/utils/discord";
import { is247Enabled } from "@/storage/guildSettings";
import {
  buildIdleVoiceStatus,
  clearVoiceChannelStatus,
  setVoiceChannelStatus,
} from "@/utils/voiceStatus";
import type { ExtendedPlayer, AradhyahClient } from "@/types";

export default function registerQueueEnd(client: AradhyahClient): void {
  client.riffy.on("queueEnd", async (rawPlayer) => {
    const initialPlayer = rawPlayer as ExtendedPlayer;

    await new Promise((resolve) => setTimeout(resolve, 1200));

    const player =
      (client.riffy.players.get(initialPlayer.guildId) as ExtendedPlayer | undefined) ??
      initialPlayer;

    const channel = client.channels.cache.get(player.textChannel);

    if (!channel || !("send" in channel) || typeof channel.send !== "function") {
      return;
    }

    if (player.paused || player.playing || player.queue.length > 0) {
      return;
    }

    if (player.isAutoplay && typeof player.autoplay === "function") {
      player.current = undefined;
      await player.autoplay(player);
      return;
    }

    if (is247Enabled(player.guildId)) {
      try {
        player.current = undefined;
      } catch {
        // ignore
      }

      try {
        if (typeof player.stop === "function") {
          await player.stop();
        }
      } catch {
        // ignore
      }

      try {
        await player.pause(false);
      } catch {
        // ignore
      }

      if (player.voiceChannel) {
        await setVoiceChannelStatus(
          client,
          player.voiceChannel,
          buildIdleVoiceStatus(),
        );
      }

      await channel
        .send(
          panelMessage({
            panel: {
              eyebrow: "Aradhyah Music",
              title: "Queue Ended",
              description:
                "24/7 mode is enabled, so I will stay connected and wait for new tracks.",
            },
          }),
        )
        .catch(() => undefined);

      return;
    }

    if (player.voiceChannel) {
      await clearVoiceChannelStatus(client, player.voiceChannel);
    }

    if (player.message) {
      await player.message.delete().catch(() => undefined);
      player.message = null as never;
    }

    await player.destroy();

    await channel
      .send(
        panelMessage({
          panel: {
            eyebrow: "Aradhyah Music",
            title: "Queue Ended",
            description: "The queue finished and the player disconnected.",
          },
        }),
      )
      .catch(() => undefined);
  });
}
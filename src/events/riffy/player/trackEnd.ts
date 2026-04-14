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
import type { ExtendedPlayer, ExtendedTrack, AradhyahClient } from "@/types";

export default function registerTrackEnd(client: AradhyahClient): void {
  client.riffy.on("trackEnd", async (rawPlayer, rawTrack, rawReason) => {
    const player = rawPlayer as ExtendedPlayer;
    const track = rawTrack as ExtendedTrack | undefined;
    const reason = typeof rawReason === "string" ? rawReason : "finished";
    const channel = client.channels.cache.get(player.textChannel);

    if (!channel || !("send" in channel) || typeof channel.send !== "function") {
      return;
    }

    await channel.send(
      panelMessage({
        panel: {
          eyebrow: "Aradhyah Music",
          title: "Track Ended",
          lines: [
            `Track: ${track?.info.title ?? "Unknown track"}`,
            `Reason: ${reason}`,
            `Remaining queue: ${player.queue.length}`,
          ],
          subtle: true,
        },
      }),
    ).catch(() => undefined);
  });
}


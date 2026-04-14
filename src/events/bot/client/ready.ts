import { ActivityType, Events } from "discord.js";
import type { AradhyahClient } from "@/types";
import { log } from "@/utils/logger";
import { postTopggStats } from "@/utils/topgg";

export default function registerReady(client: AradhyahClient): void {
  client.on(Events.ClientReady, async (readyClient) => {
    client.riffy.init(readyClient.user.id);

    let index = 0;

    const updateStatus = () => {
      const statuses = [
        {
          type: ActivityType.Playing,
          text: "High Quality Music",
        },
        {
          type: ActivityType.Watching,
          text: "Aradhyah Servers",
        },
        {
          type: ActivityType.Listening,
          text: `${client.guilds.cache.size} Servers`,
        },
      ];

      const status = statuses[index];

      readyClient.user.setPresence({
        status: "online",
        activities: [
          {
            name: status.text,
            type: status.type,
          },
        ],
      });

      index = (index + 1) % statuses.length;
    };

    updateStatus();
    setInterval(updateStatus, 15000);

    await postTopggStats(client);
    log("success", "client", `Logged in as ${readyClient.user.tag}`);
  });
}
import { GatewayDispatchEvents } from "discord.js";
import type { AradhyahClient } from "@/types";

interface RawVoicePayload {
  t?: string;
}

export default function registerRaw(client: AradhyahClient): void {
  client.on("raw", (payload: RawVoicePayload) => {
    const type = payload.t as GatewayDispatchEvents | undefined;

    if (!type || ![GatewayDispatchEvents.VoiceStateUpdate, GatewayDispatchEvents.VoiceServerUpdate].includes(type)) {
      return;
    }

    client.riffy.updateVoiceState(payload);
  });
}

import type { AradhyahClient } from "@/types";

export async function setVoiceChannelStatus(
    client: AradhyahClient,
    channelId: string,
    status: string,
): Promise<void> {
    try {
        await client.rest.put(`/channels/${channelId}/voice-status` as `/${string}`, {
            body: { status },
        });
    } catch {
        return;
    }
}

export async function clearVoiceChannelStatus(
    client: AradhyahClient,
    channelId: string,
): Promise<void> {
    try {
        await client.rest.put(`/channels/${channelId}/voice-status` as `/${string}`, {
            body: { status: "" },
        });
    } catch {
        return;
    }
}

export function buildTrackVoiceStatus(title: string): string {
    const clean = title?.trim() || "Unknown Track";
    return `<a:aradhyah:1491913022682435665> ${clean.slice(0, 100)}`;
}

export function buildIdleVoiceStatus(): string {
    return "<a:aradhyah:1491913022682435665> Idle • Waiting for songs";
}
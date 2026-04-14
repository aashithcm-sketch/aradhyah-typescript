import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MessageFlags,
  StringSelectMenuOptionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  type InteractionReplyOptions,
  type InteractionUpdateOptions,
  type MessageActionRowComponentBuilder,
  type MessageEditOptions,
  type MessageReplyOptions,
  type Snowflake,
} from "discord.js";
import type { ExtendedTrack } from "@/types";

export interface PanelOptions {
  eyebrow?: string;
  title: string;
  description?: string;
  lines?: string[];
  imageUrl?: string;
  subtle?: boolean;
}

export interface PanelMessageOptions {
  panel: PanelOptions;
  components?: ActionRowBuilder<MessageActionRowComponentBuilder>[];
  ephemeral?: boolean;
}

export interface PanelEditOptions {
  panel: PanelOptions;
  components?: ActionRowBuilder<MessageActionRowComponentBuilder>[];
}

export function formatTrackDuration(track: ExtendedTrack): string {
  return track.info.isStream ? "Live stream" : formatDuration(track.info.length);
}

export function formatDuration(durationMs: number): string {
  const totalSeconds = Math.floor(durationMs / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
  }

  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function progressBar(currentMs: number, totalMs: number, size = 18): string {
  if (totalMs <= 0) {
    return `[${"-".repeat(size)}]`;
  }

  const ratio = Math.max(0, Math.min(1, currentMs / totalMs));
  const headIndex = Math.min(size - 1, Math.max(0, Math.round(size * ratio)));

  return `[${Array.from({ length: size }, (_, index) => {
    if (index < headIndex) {
      return "=";
    }

    if (index === headIndex) {
      return ">";
    }

    return "-";
  }).join("")}]`;
}

export function truncate(value: string, maxLength: number): string {
  return value.length > maxLength ? `${value.slice(0, maxLength - 3)}...` : value;
}

export function buildPanel(options: PanelOptions): ContainerBuilder {
  const container = new ContainerBuilder();
  const bodyLines = options.lines?.filter((line) => line !== undefined && line !== null && line !== "") ?? [];

  const headerParts: string[] = [];
  if (options.eyebrow?.trim()) {
    headerParts.push(options.eyebrow.trim());
  }
  if (options.title?.trim()) {
    headerParts.push(options.title.trim());
  }

  const header = headerParts.join("\n");

  if (header) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(header),
    );
  }

  if (!options.subtle) {
    container.addSeparatorComponents(
      new SeparatorBuilder()
        .setDivider(true)
        .setSpacing(SeparatorSpacingSize.Small),
    );
  }

  if (options.imageUrl?.trim()) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: {
          url: options.imageUrl.trim(),
        },
      }),
    );
  }

  const contentParts = [options.description, ...bodyLines]
    .filter((value) => typeof value === "string" && value.length > 0);

  const mainText = contentParts.join("\n");

  if (mainText) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(mainText),
    );
  }

  return container;
}

export function panelReply(options: PanelMessageOptions): InteractionReplyOptions {
  return {
    flags: options.ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    components: [buildPanel(options.panel), ...(options.components ?? [])] as any,
  };
}

export function panelEdit(options: PanelEditOptions): InteractionUpdateOptions & MessageEditOptions {
  return {
    flags: MessageFlags.IsComponentsV2,
    components: [buildPanel(options.panel), ...(options.components ?? [])] as any,
  };
}

export function panelMessage(options: PanelMessageOptions): MessageReplyOptions {
  return {
    flags: options.ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    components: [buildPanel(options.panel), ...(options.components ?? [])] as any,
  };
}

export function buildCommandMenu(commandNames: string[], disabled = false): ActionRowBuilder<StringSelectMenuBuilder> {
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("help_select")
      .setPlaceholder("Select a command")
      .setDisabled(disabled)
      .addOptions(
        commandNames.length > 0
          ? commandNames.map((name) =>
            new StringSelectMenuOptionBuilder()
              .setLabel(name)
              .setValue(name)
              .setDescription(`Open /${name}`.slice(0, 100)),
          )
          : [
            new StringSelectMenuOptionBuilder()
              .setLabel("No commands available")
              .setValue("no_commands")
              .setDescription("No commands found in this category"),
          ],
      ),
  );
}

export function buildCategoryMenu(categoryNames: string[], disabled = false): ActionRowBuilder<StringSelectMenuBuilder> {
  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("help_category")
      .setPlaceholder("Select a category")
      .setDisabled(disabled)
      .addOptions(
        categoryNames.map((name) =>
          new StringSelectMenuOptionBuilder()
            .setLabel(name)
            .setValue(name)
            .setDescription(`Browse ${name} commands`.slice(0, 100)),
        ),
      ),
  );
}

export function buildTopggVoteButton(botId?: string): ActionRowBuilder<ButtonBuilder> | undefined {
  if (!botId?.trim()) {
    return undefined;
  }

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel("Vote Now")
      .setStyle(ButtonStyle.Link)
      .setURL(`https://top.gg/bot/${botId.trim()}/vote`),
  );
}

export function isSendableChannel(channel: unknown): channel is { send: (options: object) => Promise<unknown> } {
  return typeof channel === "object" && channel !== null && "send" in channel && typeof channel.send === "function";
}

export function requesterName(track: ExtendedTrack): string {
  return track.info.requester?.user.username ?? "Unknown user";
}

export function voiceMention(channelId: Snowflake): string {
  return `<#${channelId}>`;
}
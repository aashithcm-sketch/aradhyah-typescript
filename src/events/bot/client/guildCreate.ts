import {
    ActionRowBuilder,
    AuditLogEvent,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    EmbedBuilder,
    Events,
    PermissionFlagsBits,
    type Guild,
    type GuildBasedChannel,
    type NewsChannel,
    type TextChannel,
    type User,
} from "discord.js";
import type { AradhyahClient } from "@/types";
import { log } from "@/utils/logger";

const SUPPORT_SERVER_URL = "https://discord.gg/MDde6Vfm7S";
const BANNER_IMAGE =
    "https://cdn.discordapp.com/attachments/1472498552214388748/1490651242618163200/standard_1.gif";

type WelcomeChannel = TextChannel | NewsChannel;

function isWelcomeChannel(channel: GuildBasedChannel): channel is WelcomeChannel {
    return (
        channel.type === ChannelType.GuildText ||
        channel.type === ChannelType.GuildAnnouncement
    );
}

function getChannel(guild: Guild): WelcomeChannel | null {
    const me = guild.members.me;
    if (!me) return null;

    const systemChannel = guild.systemChannel;
    if (systemChannel && isWelcomeChannel(systemChannel)) {
        const perms = systemChannel.permissionsFor(me);
        if (
            perms?.has(PermissionFlagsBits.ViewChannel) &&
            perms.has(PermissionFlagsBits.SendMessages) &&
            perms.has(PermissionFlagsBits.EmbedLinks)
        ) {
            return systemChannel;
        }
    }

    for (const channel of guild.channels.cache.values()) {
        if (!isWelcomeChannel(channel)) continue;

        const perms = channel.permissionsFor(me);
        if (
            perms?.has(PermissionFlagsBits.ViewChannel) &&
            perms.has(PermissionFlagsBits.SendMessages) &&
            perms.has(PermissionFlagsBits.EmbedLinks)
        ) {
            return channel;
        }
    }

    return null;
}

async function getInviter(
    client: AradhyahClient,
    guild: Guild,
): Promise<User | null> {
    const me = guild.members.me;
    if (!me?.permissions.has(PermissionFlagsBits.ViewAuditLog)) {
        return null;
    }

    try {
        const logs = await guild.fetchAuditLogs({
            type: AuditLogEvent.BotAdd,
            limit: 5,
        });

        const entry = logs.entries.find((auditEntry) => {
            const target = auditEntry.target;
            const targetId = target && "id" in target ? target.id : null;

            return (
                targetId === client.user?.id &&
                Date.now() - auditEntry.createdTimestamp < 5 * 60 * 1000
            );
        });

        const executor = entry?.executor;

        if (!executor || executor.partial) return null;

        return executor;
    } catch (error) {
        log("warn", "guildCreate", `Failed to fetch inviter for ${guild.id}`, error);
        return null;
    }
}

function createButtons(client: AradhyahClient) {
    return [
        new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
                .setLabel("Invite Me")
                .setStyle(ButtonStyle.Link)
                .setURL(
                    `https://discord.com/oauth2/authorize?client_id=${client.user?.id}&permissions=8&scope=bot%20applications.commands`,
                )
                .setEmoji({ id: "1492972435308548157" }),
            new ButtonBuilder()
                .setLabel("Support Server")
                .setStyle(ButtonStyle.Link)
                .setURL(SUPPORT_SERVER_URL)
                .setEmoji({ id: "1492972934787108945" }),
        ),
    ];
}

function createEmbed(client: AradhyahClient, guild: Guild): EmbedBuilder {
    const totalUsers = client.guilds.cache.reduce(
        (total, g) => total + g.memberCount,
        0,
    );

    return new EmbedBuilder()
        .setColor("#0b0f14")
        .setAuthor({
            name: "Aradhyah Music",
            iconURL: client.user?.displayAvatarURL() ?? undefined,
        })
        .setTitle("Aradhyah Music is now live in your server.")
        .setDescription(
            "Aradhyah is now ready — delivering a premium music experience with flawless playback and advanced controls.",
        )
        .setImage(BANNER_IMAGE)
        .setThumbnail(client.user?.displayAvatarURL({ size: 1024 }) ?? null)
        .addFields(
            {
                name: "Startup Instructions",
                value: [
                    "`/play <song>` — Play music instantly",
                    "`/queue` — View queue",
                    "`/skip` — Skip track",
                    "`/help` — Show commands",
                    "",
                    `Prefix: ${client.config.prefix}`,
                ].join("\n"),
            },
            {
                name: "About Aradhyah!",
                value: [
                    `Bot Joined: ${guild.name}`,
                    `Ping: ${client.ws.ping}ms`,
                    `Users: ${totalUsers}`,
                    `Servers: ${client.guilds.cache.size}`,
                    "",
                    "✨ If you like Aradhyah, add me to more servers and share the experience!",
                ].join("\n"),
            },
        )
        .setFooter({
            text: "Aradhyah Music",
            iconURL: client.user?.displayAvatarURL() ?? undefined,
        })
        .setTimestamp();
}

export default function registerGuildCreate(client: AradhyahClient): void {
    client.on(Events.GuildCreate, async (guild: Guild) => {
        const channel = getChannel(guild);
        const inviter = await getInviter(client, guild);
        const embed = createEmbed(client, guild);
        const components = createButtons(client);

        if (channel) {
            try {
                await channel.send({
                    embeds: [embed],
                    components,
                });
            } catch (error) {
                log("warn", "guildCreate", `Failed in ${guild.name}`, error);
            }
        }

        if (inviter) {
            try {
                await inviter.send({
                    embeds: [embed],
                    components,
                });
            } catch (error) {
                log("warn", "guildCreate", `Failed DM to ${inviter.tag}`, error);
            }
        }

        log("success", "guildCreate", `Joined ${guild.name}`);
    });
}
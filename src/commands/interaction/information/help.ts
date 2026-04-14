import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { buildCategoryMenu, panelEdit, panelReply } from "@/utils/discord";
import type { SlashCommand } from "@/types";

const HELP_THUMBNAIL_URL =
  "https://cdn.discordapp.com/attachments/1472498552214388748/1490651242618163200/standard_1.gif";

function formatCategoryName(value: string): string {
  return value
    .split(/[_-\s]+/g)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const command: SlashCommand = {
  name: "help",
  description: "Open the Aradhyah Music help center.",

  async run(client, interaction) {
    const commands = [...client.slashCommands.values()]
      .filter(
        (cmd) =>
          !cmd.developerOnly &&
          (cmd.category ?? "other").toLowerCase() !== "developer",
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    const byCategory = new Map<string, SlashCommand[]>();

    for (const cmd of commands) {
      const category = (cmd.category ?? "other").toLowerCase();
      const list = byCategory.get(category) ?? [];
      list.push(cmd);
      byCategory.set(category, list);
    }

    const categories = [...byCategory.keys()].sort((a, b) => a.localeCompare(b));
    let selectedCategory = categories[0] ?? "other";
    let currentView: "home" | "category" = "home";

    const buildLinkRow = (locked = false) =>
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setLabel("Support")
          .setStyle(ButtonStyle.Link)
          .setURL("https://discord.gg/FuXzEgvfE3")
          .setEmoji({ id: "1492972934787108945" })
          .setDisabled(locked),
        new ButtonBuilder()
          .setLabel("Invite")
          .setStyle(ButtonStyle.Link)
          .setURL(
            `https://discord.com/oauth2/authorize?client_id=${client.user?.id}&scope=bot%20applications.commands&permissions=8`,
          )
          .setEmoji({ id: "1492972435308548157" })
          .setDisabled(locked),
      );

    const renderData = (locked = false) => {
      const categoryCommands = byCategory.get(selectedCategory) ?? [];
      const categoryName = formatCategoryName(selectedCategory);

      if (currentView === "home") {
        return {
          panel: {
            eyebrow: "Aradhyah help menu",
            title: "",
            description:
              "<a:love:1491915204999778364>Welcome! **Aradhyah Music** helps you manage and enjoy music in your server effortlessly.\n\n> Navigate through commands, system modules, and core features using the dropdown below.",
            imageUrl: HELP_THUMBNAIL_URL,
            lines: [],
          },
          components: [
            buildCategoryMenu(categories, locked),
            buildLinkRow(locked),
          ],
        };
      }

      const commandLines =
        categoryCommands.length > 0
          ? categoryCommands.slice(0, 20).map((cmd) => `• \`/${cmd.name}\` — ${cmd.description}`)
          : ["No commands found in this category."];

      const extraCount = categoryCommands.length > 20
        ? [``, `And ${categoryCommands.length - 20} more command(s)...`]
        : [];

      return {
        panel: {
          eyebrow: "Aradhyah Help Menu",
          title: categoryName,
          description:
            `Here are the available commands in **${categoryName}**.\n\n` +
            `Want to explore more? Use the dropdown to switch modules.`,
          imageUrl: HELP_THUMBNAIL_URL,
          lines: [
            `Total Commands: ${categoryCommands.length}`,
            "",
            ...commandLines,
            ...extraCount,
          ],
        },
        components: [
          buildCategoryMenu(categories, locked),
          buildLinkRow(locked),
        ],
      };
    };

    await interaction.reply(panelReply(renderData(false)));

    const response = await interaction.fetchReply();

    const collector = response.createMessageComponentCollector({
      time: 120_000,
    });

    collector.on("collect", async (componentInteraction) => {
      if (!componentInteraction.isStringSelectMenu()) {
        return;
      }

      if (componentInteraction.user.id !== interaction.user.id) {
        await componentInteraction.reply(
          panelReply({
            ephemeral: true,
            panel: {
              eyebrow: "Restricted",
              title: "This help panel is locked",
              description:
                "Only the user who opened this help panel can use it.",
            },
          }),
        );
        return;
      }

      if (componentInteraction.customId === "help_category") {
        selectedCategory = componentInteraction.values[0];
        currentView = "category";
        await componentInteraction.update(panelEdit(renderData(false)));
      }
    });

    collector.on("end", async () => {
      await response.edit(panelEdit(renderData(true))).catch(() => undefined);
    });
  },
};

export default command;
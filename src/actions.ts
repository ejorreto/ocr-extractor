import { Menu, Platform, TFile, TFolder } from "obsidian";
import { isMarkdown } from "./utils/file";
import OcrExtractorPlugin from "../main";
import { t } from "./i18n";

const PLUGIN_ICON = "scan-text";

export function registerActions(plugin: OcrExtractorPlugin) {
  addExtractEmbeddedTextActiveNoteCommand(plugin);
  addOcrActiveNoteCommand(plugin);
  addDeprecatedExtractCurrentNoteCommand(plugin);
  addExtractFolderCommand(plugin);
  addExtractAllNotesCommand(plugin);
  addCancelExtractionCommand(plugin);

  addExtractNoteMenuItems(plugin);
  addExtractFolderMenuItem(plugin);

  addRibbonIcon(plugin);
}

function addExtractEmbeddedTextActiveNoteCommand(plugin: OcrExtractorPlugin) {
  plugin.addCommand({
    id: "extract-embedded-text-active-note",
    name: t("commands.extractEmbeddedTextActiveNote"),
    checkCallback: (checking: boolean) => {
      if (plugin.extractor.canProcessActiveFile()) {
        if (!checking) {
          plugin.extractor.processActiveFile(true);
        }

        return true;
      }

      return false;
    },
  });
}

function addOcrActiveNoteCommand(plugin: OcrExtractorPlugin) {
  plugin.addCommand({
    id: "ocr-active-note",
    name: t("commands.ocrActiveNote"),
    checkCallback: (checking: boolean) => {
      if (plugin.extractor.canProcessActiveFile()) {
        if (!checking) {
          plugin.extractor.processActiveFile(false);
        }

        return true;
      }

      return false;
    },
  });
}

// Deprecated alias for backward compatibility. This command ID was previously
// the default "extract current note" action and may be bound to user hotkeys.
// It maps to the OCR behavior to match the old default.
function addDeprecatedExtractCurrentNoteCommand(plugin: OcrExtractorPlugin) {
  plugin.addCommand({
    id: "extract-current-note",
    name: t("commands.ocrActiveNote"),
    checkCallback: (checking: boolean) => {
      if (plugin.extractor.canProcessActiveFile()) {
        if (!checking) {
          plugin.extractor.processActiveFile(false);
        }

        return true;
      }

      return false;
    },
  });
}

function addExtractFolderCommand(plugin: OcrExtractorPlugin) {
  plugin.addCommand({
    id: "extract-folder",
    name: t("commands.extractFolder"),
    checkCallback: (checking: boolean) => {
      if (plugin.extractor.canProcessMultipleFiles()) {
        if (!checking) {
          plugin.extractor.processFolder();
        }

        return true;
      }

      return false;
    },
  });
}

function addExtractAllNotesCommand(plugin: OcrExtractorPlugin) {
  plugin.addCommand({
    id: "extract-all-notes",
    name: t("commands.extractAllNotes"),
    checkCallback: (checking: boolean) => {
      if (plugin.extractor.canProcessMultipleFiles()) {
        if (!checking) {
          plugin.extractor.processAllFiles();
        }

        return true;
      }

      return false;
    },
  });
}

function addCancelExtractionCommand(plugin: OcrExtractorPlugin) {
  plugin.addCommand({
    id: "cancel-extraction",
    name: t("commands.cancelExtraction"),
    checkCallback: (checking: boolean) => {
      if (plugin.statusManager.isProcessing()) {
        if (!checking) {
          plugin.statusManager.setCanceling();
        }

        return true;
      }

      return false;
    },
  });
}

function addExtractNoteMenuItems(plugin: OcrExtractorPlugin) {
  plugin.registerEvent(
    plugin.app.workspace.on("file-menu", (menu, file) => {
      if (!(file instanceof TFile) || !isMarkdown(file)) return;
      if (!plugin.extractor.canProcessSingleFile()) return;

      menu.addItem((item) =>
        item
          .setTitle(t("commands.extractEmbeddedTextNote"))
          .setIcon(PLUGIN_ICON)
          .onClick(() => plugin.extractor.processSingleFile(file, true)),
      );

      menu.addItem((item) =>
        item
          .setTitle(t("commands.ocrNote"))
          .setIcon(PLUGIN_ICON)
          .onClick(() => plugin.extractor.processSingleFile(file, false)),
      );
    }),
  );
}

function addExtractFolderMenuItem(plugin: OcrExtractorPlugin) {
  plugin.registerEvent(
    plugin.app.workspace.on("file-menu", (menu, file) => {
      if (!(file instanceof TFolder)) return;
      if (!plugin.extractor.canProcessMultipleFiles()) return;

      menu.addItem((item) =>
        item
          .setTitle(t("commands.extractFolder"))
          .setIcon(PLUGIN_ICON)
          .onClick(() => plugin.extractor.processFolder(file)),
      );
    }),
  );
}

function addRibbonIcon(plugin: OcrExtractorPlugin) {
  plugin.addRibbonIcon(PLUGIN_ICON, t("pluginName"), (event) => {
    const menu = new Menu();

    if (!(event.currentTarget instanceof Element)) {
      throw new Error("Unexpected ribbon click currentTarget");
    }

    menu.addItem((item) =>
      item
        .setTitle(t("commands.extractEmbeddedTextActiveNote"))
        .setDisabled(!plugin.extractor.canProcessActiveFile())
        .onClick(() => plugin.extractor.processActiveFile(true)),
    );

    menu.addItem((item) =>
      item
        .setTitle(t("commands.ocrActiveNote"))
        .setDisabled(!plugin.extractor.canProcessActiveFile())
        .onClick(() => plugin.extractor.processActiveFile(false)),
    );

    if (Platform.isDesktop) {
      menu.addItem((item) =>
        item
          .setTitle(t("commands.extractFolder"))
          .setDisabled(!plugin.extractor.canProcessMultipleFiles())
          .onClick(() => plugin.extractor.processFolder()),
      );

      menu.addItem((item) =>
        item
          .setTitle(t("commands.extractAllNotes"))
          .setDisabled(!plugin.extractor.canProcessMultipleFiles())
          .onClick(() => plugin.extractor.processAllFiles()),
      );
    }

    const rect = event.currentTarget.getBoundingClientRect();
    menu.showAtPosition({ x: rect.right + 2, y: rect.top + 7 });
  });
}

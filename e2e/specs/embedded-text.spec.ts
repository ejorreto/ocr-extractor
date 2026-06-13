import { MOCK_OCR_OUTPUT, test } from "../fixtures";
import { openNote, seedNote } from "../helpers/obsidian";
import {
  expectCallout,
  extractEmbeddedTextActiveNote,
  ocrActiveNote,
} from "../helpers/plugin";

test("explicit OCR command ignores embedded text", async ({ page }) => {
  await seedNote(page, "Note", { content: "![[attachments/sample.pdf]]" });
  await openNote(page, "Note");
  await ocrActiveNote(page);

  await expectCallout(page, MOCK_OCR_OUTPUT);
});

test("explicit embedded text command uses embedded text when available", async ({
  page,
}) => {
  await seedNote(page, "Note", { content: "![[attachments/sample.pdf]]" });
  await openNote(page, "Note");
  await extractEmbeddedTextActiveNote(page);

  await expectCallout(page, "Sample PDF");
});

test("explicit embedded text command falls back to OCR when no embedded text", async ({
  page,
}) => {
  await seedNote(page, "Note", { content: "![[attachments/no_text.pdf]]" });
  await openNote(page, "Note");
  await extractEmbeddedTextActiveNote(page);

  await expectCallout(page, MOCK_OCR_OUTPUT);
});

test.describe("setting on (batch behavior)", () => {
  test.use({ settings: { useEmbeddedText: true } });

  test("explicit OCR command still ignores embedded text", async ({ page }) => {
    await seedNote(page, "Note", { content: "![[attachments/sample.pdf]]" });
    await openNote(page, "Note");
    await ocrActiveNote(page);

    await expectCallout(page, MOCK_OCR_OUTPUT);
  });
});

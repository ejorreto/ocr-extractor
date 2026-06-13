import { beforeEach, describe, expect, it, vi } from "vitest";
import { OcrService } from "./ocr-service";
import type { PluginSettings } from "../settings";
import type { SecretStorage } from "obsidian";

vi.mock("file-type", () => ({
  fileTypeFromBuffer: vi.fn(),
}));

vi.mock("../utils/pdf", () => ({
  isPdf: vi.fn((mimeType: string) => mimeType === "application/pdf"),
  getPdfTextContent: vi.fn(),
}));

import { fileTypeFromBuffer } from "file-type";
import { getPdfTextContent } from "../utils/pdf";

const mockSettings: PluginSettings = {
  ocrService: "tesseract",
  mistralSecret: "",
  customCommand: "",
  customCommandConvertPdfs: false,
  useEmbeddedText: false,
  autoExtractAttachments: false,
};

const mockSecretStorage = {
  getSecret: vi.fn(),
  setSecret: vi.fn(),
  deleteSecret: vi.fn(),
} as unknown as SecretStorage;

class TestOcrService extends OcrService {
  extractPagesMock = vi.fn();

  protected isMimeTypeSupported() {
    return true;
  }

  protected async extractPages(
    data: Uint8Array,
    _mimeType: string,
    _filename: string,
    _signal: AbortSignal,
  ): Promise<string[] | null> {
    return (await this.extractPagesMock(data)) as string[] | null;
  }
}

function makeSignal() {
  return new AbortController().signal;
}

describe("ocr-service.ts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("processOcr", () => {
    it("uses getPdfTextContent when override is true on a PDF", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue({
        mime: "application/pdf",
      } as Awaited<ReturnType<typeof fileTypeFromBuffer>>);
      vi.mocked(getPdfTextContent).mockResolvedValue(["embedded text"]);

      const service = new TestOcrService(mockSettings, mockSecretStorage);
      const result = await service.processOcr(
        new Uint8Array(0),
        "test.pdf",
        makeSignal(),
        true,
      );

      expect(getPdfTextContent).toHaveBeenCalledOnce();
      expect(service.extractPagesMock).not.toHaveBeenCalled();
      expect(result).toBe("embedded text");
    });

    it("falls through to extractPages when override is true but no embedded text", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue({
        mime: "application/pdf",
      } as Awaited<ReturnType<typeof fileTypeFromBuffer>>);
      vi.mocked(getPdfTextContent).mockResolvedValue([]);
      const service = new TestOcrService(mockSettings, mockSecretStorage);
      service.extractPagesMock.mockResolvedValue(["ocr text"]);

      const result = await service.processOcr(
        new Uint8Array(0),
        "test.pdf",
        makeSignal(),
        true,
      );

      expect(getPdfTextContent).toHaveBeenCalledOnce();
      expect(service.extractPagesMock).toHaveBeenCalledOnce();
      expect(result).toBe("ocr text");
    });

    it("skips getPdfTextContent when override is false on a PDF", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue({
        mime: "application/pdf",
      } as Awaited<ReturnType<typeof fileTypeFromBuffer>>);
      const service = new TestOcrService(mockSettings, mockSecretStorage);
      service.extractPagesMock.mockResolvedValue(["ocr text"]);

      const result = await service.processOcr(
        new Uint8Array(0),
        "test.pdf",
        makeSignal(),
        false,
      );

      expect(getPdfTextContent).not.toHaveBeenCalled();
      expect(service.extractPagesMock).toHaveBeenCalledOnce();
      expect(result).toBe("ocr text");
    });

    it("uses setting when override is omitted and useEmbeddedText is true", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue({
        mime: "application/pdf",
      } as Awaited<ReturnType<typeof fileTypeFromBuffer>>);
      vi.mocked(getPdfTextContent).mockResolvedValue(["embedded text"]);

      const service = new TestOcrService(
        { ...mockSettings, useEmbeddedText: true },
        mockSecretStorage,
      );
      const result = await service.processOcr(
        new Uint8Array(0),
        "test.pdf",
        makeSignal(),
      );

      expect(getPdfTextContent).toHaveBeenCalledOnce();
      expect(service.extractPagesMock).not.toHaveBeenCalled();
      expect(result).toBe("embedded text");
    });

    it("uses setting when override is omitted and useEmbeddedText is false", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue({
        mime: "application/pdf",
      } as Awaited<ReturnType<typeof fileTypeFromBuffer>>);
      const service = new TestOcrService(
        { ...mockSettings, useEmbeddedText: false },
        mockSecretStorage,
      );
      service.extractPagesMock.mockResolvedValue(["ocr text"]);

      const result = await service.processOcr(
        new Uint8Array(0),
        "test.pdf",
        makeSignal(),
      );

      expect(getPdfTextContent).not.toHaveBeenCalled();
      expect(service.extractPagesMock).toHaveBeenCalledOnce();
      expect(result).toBe("ocr text");
    });

    it("always uses extractPages for non-PDF files regardless of override", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue({
        mime: "image/png",
      } as Awaited<ReturnType<typeof fileTypeFromBuffer>>);
      const service = new TestOcrService(mockSettings, mockSecretStorage);
      service.extractPagesMock.mockResolvedValue(["ocr text"]);

      const result = await service.processOcr(
        new Uint8Array(0),
        "test.png",
        makeSignal(),
        true,
      );

      expect(getPdfTextContent).not.toHaveBeenCalled();
      expect(service.extractPagesMock).toHaveBeenCalledOnce();
      expect(result).toBe("ocr text");
    });

    it("returns null when extractPages returns null", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue({
        mime: "image/png",
      } as Awaited<ReturnType<typeof fileTypeFromBuffer>>);
      const service = new TestOcrService(mockSettings, mockSecretStorage);
      service.extractPagesMock.mockResolvedValue(null);

      const result = await service.processOcr(
        new Uint8Array(0),
        "test.png",
        makeSignal(),
      );

      expect(result).toBeNull();
    });

    it("returns null when file type is unsupported", async () => {
      vi.mocked(fileTypeFromBuffer).mockResolvedValue(undefined);
      const service = new TestOcrService(mockSettings, mockSecretStorage);
      service.extractPagesMock.mockResolvedValue(["ocr text"]);

      const result = await service.processOcr(
        new Uint8Array(0),
        "test.unknown",
        makeSignal(),
      );

      expect(service.extractPagesMock).not.toHaveBeenCalled();
      expect(result).toBeNull();
    });
  });
});

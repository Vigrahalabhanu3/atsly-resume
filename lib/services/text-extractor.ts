import mammoth from "mammoth";
import { extractText } from "unpdf";

export async function extractTextFromPDF(buffer: Buffer): Promise<string> {
  try {
    const uint8Array = new Uint8Array(buffer);
    const result = await extractText(uint8Array, { mergePages: true });

    let rawText = "";
    if (typeof result.text === "string") {
      rawText = result.text;
    } else if (Array.isArray(result.text)) {
      rawText = (result.text as string[]).join("\n\n");
    }

    const cleaned = cleanExtractedText(rawText);
    if (!cleaned) {
      if (result.totalPages && result.totalPages > 0) {
        throw new Error(
          "The PDF does not contain selectable text (it may be a scanned image or photo). Please upload a text-based PDF or DOCX file."
        );
      }
      throw new Error("The PDF document is empty or unreadable.");
    }

    return cleaned;
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : String(error);
    if (
      errMessage.includes("No password given") ||
      errMessage.toLowerCase().includes("password")
    ) {
      throw new Error(
        "Failed to extract text from PDF: The PDF file is password protected. Please remove the password and try again."
      );
    }
    throw new Error(
      `Failed to extract text from PDF: ${errMessage || "Invalid or unreadable PDF document"}`
    );
  }
}

export async function extractTextFromDOCX(buffer: Buffer): Promise<string> {
  try {
    const result = await mammoth.extractRawText({ buffer });
    return cleanExtractedText(result.value || "");
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to extract text from DOCX: ${errMessage || "Invalid DOCX document"}`);
  }
}

export async function extractResumeText(
  buffer: Buffer,
  fileType: string
): Promise<string> {
  const normType = fileType.trim().toUpperCase();
  if (normType === "PDF") {
    return extractTextFromPDF(buffer);
  } else if (normType === "DOCX" || normType === "DOC") {
    return extractTextFromDOCX(buffer);
  }
  throw new Error(`Unsupported resume file format: ${fileType}. Only PDF and DOCX are supported.`);
}

export function cleanExtractedText(rawText: string): string {
  if (!rawText) return "";

  return (
    rawText
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
      .replace(/[ \t]+/g, " ")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

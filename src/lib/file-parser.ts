import fs from "fs";

export async function parseFile(
  filePath: string,
  fileType: string
): Promise<{ text: string; metadata: Record<string, unknown> }> {
  const buffer = fs.readFileSync(filePath);

  switch (fileType) {
    case "pdf":
      return parsePDF(buffer);
    case "docx":
      return parseDOCX(buffer);
    case "xlsx":
      return parseXLSX(buffer);
    case "csv":
      return parseCSV(buffer);
    default:
      throw new Error(`Unsupported file type: ${fileType}`);
  }
}

async function parsePDF(buffer: Buffer): Promise<{ text: string; metadata: Record<string, unknown> }> {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const pdfParse = require("pdf-parse");
  const data = await pdfParse(buffer);
  return {
    text: data.text,
    metadata: {
      page_count: data.numpages,
      word_count: data.text.split(/\s+/).length,
    },
  };
}

async function parseDOCX(buffer: Buffer): Promise<{ text: string; metadata: Record<string, unknown> }> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ buffer });
  return {
    text: result.value,
    metadata: {
      word_count: result.value.split(/\s+/).length,
    },
  };
}

async function parseXLSX(buffer: Buffer): Promise<{ text: string; metadata: Record<string, unknown> }> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(buffer, { type: "buffer" });

  const texts: string[] = [];
  let totalRows = 0;

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { header: 1 });
    totalRows += rows.length;

    texts.push(`--- Sheet: ${sheetName} ---`);
    for (const row of rows) {
      const values = Object.values(row).filter((v) => v !== null && v !== undefined);
      if (values.length > 0) {
        texts.push(values.join(" | "));
      }
    }
  }

  return {
    text: texts.join("\n"),
    metadata: {
      sheet_count: workbook.SheetNames.length,
      total_rows: totalRows,
    },
  };
}

async function parseCSV(buffer: Buffer): Promise<{ text: string; metadata: Record<string, unknown> }> {
  const text = buffer.toString("utf-8");
  const lines = text.split("\n").filter((l) => l.trim());
  return {
    text,
    metadata: {
      row_count: lines.length,
      word_count: text.split(/\s+/).length,
    },
  };
}

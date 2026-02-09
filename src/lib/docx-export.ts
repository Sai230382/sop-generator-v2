import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  TableRow,
  TableCell,
  Table,
  WidthType,
  BorderStyle,
  AlignmentType,
} from "docx";
import type { SOP, SOPSection } from "@/types";

export async function generateDOCX(sop: SOP): Promise<Buffer> {
  const sections: SOPSection[] = sop.sections || [];
  const children: (Paragraph | Table)[] = [];

  // Title
  children.push(
    new Paragraph({
      text: sop.title,
      heading: HeadingLevel.TITLE,
      alignment: AlignmentType.CENTER,
      spacing: { after: 200 },
    })
  );

  // Subtitle
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: `Version ${sop.version} · ${sop.source_process ? `Process: ${sop.source_process} · ` : ""}${new Date(sop.created_at).toLocaleDateString()}`,
          size: 20,
          color: "666666",
        }),
      ],
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
    })
  );

  // Confidence score
  if (sop.confidence_score > 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `Confidence Score: ${sop.confidence_score}%`,
            bold: true,
            size: 22,
          }),
          new TextRun({
            text: sop.confidence_reason ? ` — ${sop.confidence_reason}` : "",
            size: 20,
            color: "666666",
          }),
        ],
        alignment: AlignmentType.CENTER,
        spacing: { after: 600 },
      })
    );
  }

  // Sections
  for (const section of sections) {
    // Section heading
    children.push(
      new Paragraph({
        text: section.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
      })
    );

    // Parse markdown content into paragraphs
    const contentLines = section.content.split("\n");
    let inTable = false;
    const tableRows: string[][] = [];

    for (const line of contentLines) {
      const trimmed = line.trim();

      // Skip empty lines
      if (!trimmed) {
        if (inTable && tableRows.length > 0) {
          children.push(createTable(tableRows));
          tableRows.length = 0;
          inTable = false;
        }
        continue;
      }

      // Table detection
      if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
        if (trimmed.replace(/[|\s-]/g, "").length === 0) {
          // Separator row, skip
          continue;
        }
        inTable = true;
        const cells = trimmed
          .split("|")
          .filter((c) => c.trim())
          .map((c) => c.trim());
        tableRows.push(cells);
        continue;
      }

      // Flush table if we were in one
      if (inTable && tableRows.length > 0) {
        children.push(createTable(tableRows));
        tableRows.length = 0;
        inTable = false;
      }

      // Headers
      if (trimmed.startsWith("### ")) {
        children.push(
          new Paragraph({
            text: trimmed.replace(/^### /, "").replace(/\*\*/g, ""),
            heading: HeadingLevel.HEADING_3,
            spacing: { before: 200, after: 100 },
          })
        );
      } else if (trimmed.startsWith("## ")) {
        children.push(
          new Paragraph({
            text: trimmed.replace(/^## /, "").replace(/\*\*/g, ""),
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 300, after: 100 },
          })
        );
      }
      // Bullet points
      else if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
        const text = trimmed.replace(/^[-*] /, "");
        const runs = parseInlineFormatting(text);
        children.push(
          new Paragraph({
            children: runs,
            bullet: { level: 0 },
            spacing: { after: 50 },
          })
        );
      }
      // Checkbox
      else if (trimmed.startsWith("- [ ]") || trimmed.startsWith("- [x]")) {
        const checked = trimmed.startsWith("- [x]");
        const text = trimmed.replace(/^- \[.\] /, "");
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: checked ? "☑ " : "☐ " }),
              ...parseInlineFormatting(text),
            ],
            bullet: { level: 0 },
            spacing: { after: 50 },
          })
        );
      }
      // Numbered list
      else if (/^\d+\.\s/.test(trimmed)) {
        const text = trimmed.replace(/^\d+\.\s/, "");
        const runs = parseInlineFormatting(text);
        children.push(
          new Paragraph({
            children: runs,
            numbering: { reference: "default-numbering", level: 0 },
            spacing: { after: 50 },
          })
        );
      }
      // Regular paragraph
      else {
        const runs = parseInlineFormatting(trimmed);
        children.push(
          new Paragraph({
            children: runs,
            spacing: { after: 100 },
          })
        );
      }
    }

    // Flush any remaining table
    if (inTable && tableRows.length > 0) {
      children.push(createTable(tableRows));
    }
  }

  const doc = new Document({
    numbering: {
      config: [
        {
          reference: "default-numbering",
          levels: [
            {
              level: 0,
              format: "decimal",
              text: "%1.",
              alignment: AlignmentType.START,
            },
          ],
        },
      ],
    },
    sections: [
      {
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return Buffer.from(buffer);
}

function createTable(rows: string[][]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: rows.map(
      (cells, rowIndex) =>
        new TableRow({
          children: cells.map(
            (cell) =>
              new TableCell({
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: cell.replace(/\*\*/g, ""),
                        bold: rowIndex === 0,
                        size: 18,
                      }),
                    ],
                  }),
                ],
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1 },
                  bottom: { style: BorderStyle.SINGLE, size: 1 },
                  left: { style: BorderStyle.SINGLE, size: 1 },
                  right: { style: BorderStyle.SINGLE, size: 1 },
                },
              })
          ),
        })
    ),
  });
}

function parseInlineFormatting(text: string): TextRun[] {
  const runs: TextRun[] = [];
  // Simple bold detection
  const parts = text.split(/(\*\*[^*]+\*\*)/);
  for (const part of parts) {
    if (part.startsWith("**") && part.endsWith("**")) {
      runs.push(
        new TextRun({
          text: part.slice(2, -2),
          bold: true,
        })
      );
    } else if (part) {
      runs.push(new TextRun({ text: part }));
    }
  }
  return runs.length > 0 ? runs : [new TextRun({ text })];
}

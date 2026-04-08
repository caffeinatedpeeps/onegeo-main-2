
import { Las } from "las-js";

export interface ParsedData {
    header: string[];
    data: number[][];
    depth: number[];
    units: string[];
}

export async function parseLas(source: string | File): Promise<ParsedData> {
    let myLas: Las;
    let blob: string;

    if (source instanceof File) {
        myLas = new Las(source);
        blob = await source.text();
    } else {
        myLas = new Las(source, { loadFile: false });
        blob = source;
    }

    const rawData = await myLas.data();
    const header = await myLas.header();

    if (!rawData || !Array.isArray(rawData)) {
        throw new Error("Failed to parse data from LAS file");
    }

    // Force conversion to numbers
    const data: number[][] = rawData.map((row) =>
        row.map((val) => {
            const num = Number(val);
            return isNaN(num) ? -999.25 : num; // Handle implementation-specific nulls if needed, or just let Plotly handle NaN
        })
    );

    // Unit Extraction
    const curveSectionMatch = blob.match(/~[Cc].*?(\r\n|\n)([\s\S]*?)(~|$)/);
    const units: string[] = [];

    if (curveSectionMatch) {
        const curveLines = curveSectionMatch[2]
            .split(/\r\n|\n/)
            .filter((line) => line.trim() && !line.trim().startsWith("#"));

        // Attempt to match units to headers by index.
        // NOTE: This assumes the Curve Information section lines match the order of DATA columns.
        // This is standard for LAS 2.0 but robust parsing is hard without a full parser.
        // We'll stick to the existing logic but make it safer.

        // Create a map or just iterate? The original code iterated `curveLines`. 
        // If header has more columns than lines (unlikely) or vice versa.
        // Let's iterate header to match units.

        const extractedUnits: string[] = [];
        curveLines.forEach((line) => {
            const parts = line.split("."); // MNEM.UNIT  API CODE : DESCRIPTION
            if (parts.length > 1) {
                // parts[0] is mnemonic, parts[1] is unit + description
                const unitPart = parts[1].trim().split(/\s+/)[0];
                extractedUnits.push(unitPart);
            } else {
                extractedUnits.push("-");
            }
        });

        // Assign to units array
        units.push(...extractedUnits);

    } else {
        header.forEach(() => units.push("-"));
    }

    // Identify Depth Column
    const depthIndex = header.findIndex((h) => /dep/i.test(h));
    let depthColumn: number[] = [];

    if (depthIndex !== -1) {
        depthColumn = data.map((row) => row[depthIndex]);
    } else {
        depthColumn = data.map((_, i) => i * 0.5);
    }

    // Align units length with header
    while (units.length < header.length) {
        units.push("-");
    }

    return {
        header,
        data,
        depth: depthColumn,
        units: units.slice(0, header.length), // Ensure we don't return more units than headers
    };
}

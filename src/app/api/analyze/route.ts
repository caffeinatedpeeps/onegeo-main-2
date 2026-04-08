import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

import { auth } from '@clerk/nextjs/server';

export async function POST(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    try {
        if (!process.env.GEMINI_API_KEY) {
            return NextResponse.json(
                { error: "GEMINI_API_KEY is not configured on the server." },
                { status: 500 }
            );
        }

        const body = await req.json();
        const { fileContent, startDepth, endDepth, curves, question } = body;

        if (!fileContent) {
            return NextResponse.json({ error: "No file content provided" }, { status: 400 });
        }

        const dataSnippet = fileContent.substring(0, 150000);

        const model = genAI.getGenerativeModel({ model: "gemini-flash-latest" });

        let prompt = "";

        const systemContext = `
Role: Specialized Mud Log Geologist.
Task: Analyze the provided well log data.
Curves: ${curves?.join(', ') ?? 'N/A'}
Depth: ${startDepth}-${endDepth}

Data:
\`\`\`
${dataSnippet}
\`\`\`
`;

        if (question) {
            prompt = `
${systemContext}
User Query: "${question}"

Directives:
1. Answer strictly based on provided data.
2. Refuse non-geological queries.
3. SAFETY: Flag any "Kicks" (ROP break + Gas increase) immediately.
`;
        } else {
            prompt = `
${systemContext}
Analyze ROP and Gas Readings for reservoirs.
- Check for Drilling Breaks (High ROP + High Gas).
- Identify Gas Type (C1=Dry, C3/C4=Wet/Oil).
- Use GR for lithology if present.

Output: Concise summary of findings.
`;
        }

        let attempts = 0;
        while (attempts < 3) {
            try {
                const result = await model.generateContent(prompt);
                const text = result.response.text();
                return NextResponse.json({ analysis: text });
            } catch (e: any) {
                if (e.status === 429) {
                    attempts++;
                    await new Promise(r => setTimeout(r, 2000 * attempts));
                    continue;
                }
                throw e;
            }
        }
        throw new Error("Gemini API Rate Limit Exceeded");

    } catch (error: any) {
        console.error("AI Analysis Failed:", error);
        return NextResponse.json(
            { error: "Failed to generate analysis", details: error.message },
            { status: 500 }
        );
    }
}

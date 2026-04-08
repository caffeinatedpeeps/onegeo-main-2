import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3Client, BUCKET_NAME } from "@/lib/s3";
import dbConnect from "@/lib/db";
// import Log from "@/models/Log"; 

export async function GET(
    req: NextRequest,
    { params }: { params: Promise<{ id: string }> } // Params is a Promise in Next.js 15+ (App Router)
) {
    try {
        await dbConnect();
        const Log = (await import("@/models/Log")).default;
        const { id } = await params;

        const log = await Log.findById(id);
        if (!log) {
            return NextResponse.json({ error: "Log not found" }, { status: 404 });
        }

        // Fetch from S3
        const command = new GetObjectCommand({
            Bucket: BUCKET_NAME,
            Key: log.s3Key,
        });

        const s3Response = await s3Client.send(command);

        // Read stream to string
        const str = await s3Response.Body?.transformToString();

        if (!str) {
            return NextResponse.json({ error: "Empty file in S3" }, { status: 500 });
        }

        // Return as text/plain or application/json?
        // Let's return JSON with content field so client handles it easily
        return NextResponse.json({
            id: log._id,
            filename: log.originalFileName,
            content: str
        });

    } catch (error: any) {
        console.error("Fetch error:", error);
        return NextResponse.json({ error: error.message || "Fetch failed" }, { status: 500 });
    }
}

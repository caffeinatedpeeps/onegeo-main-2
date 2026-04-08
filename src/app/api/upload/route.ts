import { NextRequest, NextResponse } from "next/server";
import { Las } from "las-js";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { s3Client, BUCKET_NAME } from "@/lib/s3";
import dbConnect from "@/lib/db";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: NextRequest) {
    const { userId } = await auth();
    if (!userId) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.AWS_S3_BUCKET_NAME) {
        console.error("Missing AWS_S3_BUCKET_NAME");
        return NextResponse.json({ error: "Server configuration error: Missing AWS_S3_BUCKET_NAME" }, { status: 500 });
    }

    if (!process.env.MONGODB_URI) {
        console.error("Missing MONGODB_URI");
        return NextResponse.json({ error: "Server configuration error: Missing MONGODB_URI" }, { status: 500 });
    }

    try {
        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
        }

        const buffer = Buffer.from(await file.arrayBuffer());
        const content = buffer.toString("utf-8");

        const s3Key = `las-files/${Date.now()}_${file.name}`;
        await s3Client.send(
            new PutObjectCommand({
                Bucket: BUCKET_NAME,
                Key: s3Key,
                Body: buffer,
                ContentType: "application/octet-stream",
            })
        );

        // Connect to DB AFTER S3 upload to verify keys
        await dbConnect();
        const Well = (await import("@/models/Well")).default;
        const Log = (await import("@/models/Log")).default;

        const dataMatch = content.match(/~A/i);
        const headerContent = dataMatch && dataMatch.index ? content.slice(0, dataMatch.index) : content;

        const myLas = new Las(headerContent, { loadFile: false });
        const header = await myLas.header();
        const wellName = file.name.replace(".las", "");

        let well = await Well.findOne({ name: wellName });
        if (!well) {
            well = await Well.create({
                name: wellName,
                // uwi: ... extract if possible
            });
        }

        // 3. Save Log Metadata
        const curves = header.map(mnemonic => ({ mnemonic })); // Simplified curve objects

        const log = await Log.create({
            wellId: well._id,
            s3Key: s3Key,
            originalFileName: file.name,
            curves: curves
        });

        return NextResponse.json({ success: true, logId: log._id, wellId: well._id }, { status: 201 });

    } catch (error: any) {
        console.error("Upload error:", error);
        return NextResponse.json({ error: error.message || "Upload failed" }, { status: 500 });
    }
}

import React from 'react';
import LasViewer from '@/app/components/LasViewer';
import { Las } from 'las-js';
import { parseLas } from "@/lib/lasParser";
import dbConnect from '@/lib/db';
import { s3Client, BUCKET_NAME } from '@/lib/s3';
import { GetObjectCommand } from '@aws-sdk/client-s3';
// import Log from '@/models/Log'; // dynamic import to avoid build issues?
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function LogPage({ params }: { params: Promise<{ id: string }> }) {
    await dbConnect();
    const Log = (await import("@/models/Log")).default;
    const { id } = await params;

    const log = await Log.findById(id);

    if (!log) {
        notFound();
    }

    // Fetch from S3
    let parsedData: import('@/app/components/LasViewer').ParsedData | null = null;
    let error: string | null = null;

    try {
        const command = new GetObjectCommand({
            Bucket: BUCKET_NAME,
            Key: log.s3Key,
        });
        const s3Response = await s3Client.send(command);
        const content = await s3Response.Body?.transformToString() || "";

        if (content) {
            parsedData = await parseLas(content);
        }

    } catch (e) {
        console.error("S3 Fetch/Parse Error", e);
        error = "Error loading file from cloud storage.";
    }

    if (error) {
        return <div>{error}</div>;
    }


    return (
        <main className="flex h-screen flex-col overflow-hidden bg-gray-50">
            <div className="w-full flex-none p-6 pb-2">
                <a href="/" className="text-blue-500 hover:underline text-sm font-medium">← Back to Dashboard</a>
                <div className="flex items-baseline gap-4 mt-2">
                    <h1 className="text-2xl font-bold text-gray-900">{log.originalFileName}</h1>
                    <p className="text-sm text-gray-500">Uploaded on {new Date(log.uploadDate).toLocaleDateString()}</p>
                </div>
            </div>
            <LasViewer
                initialData={parsedData}
                fileName={log.originalFileName}
                readOnly={true}
                className="flex-1 min-h-0 border-t border-gray-200"
            />
        </main>
    );

}

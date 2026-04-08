import { NextResponse } from 'next/server';
import { HeadBucketCommand } from '@aws-sdk/client-s3';
import { s3Client } from '@/lib/s3';

export async function GET() {
    const bucketName = process.env.AWS_S3_BUCKET_NAME;

    if (!bucketName) {
        return NextResponse.json(
            { status: 'error', message: 'AWS_S3_BUCKET_NAME is not defined in environment variables.' },
            { status: 500 }
        );
    }

    try {
        const command = new HeadBucketCommand({ Bucket: bucketName });
        await s3Client.send(command);
        return NextResponse.json({ status: 'success', message: `Successfully connected to S3 bucket: ${bucketName}` });
    } catch (error) {
        console.error('S3 connection error:', error);
        return NextResponse.json(
            { status: 'error', message: 'Failed to connect to S3 bucket', error: error instanceof Error ? error.message : String(error) },
            { status: 500 }
        );
    }
}

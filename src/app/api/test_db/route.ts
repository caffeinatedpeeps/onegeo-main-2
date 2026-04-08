import { NextResponse } from 'next/server';
import dbConnect from '@/lib/db';

export async function GET() {
    try {
        await dbConnect();
        return NextResponse.json({ status: 'success', message: 'Connected to MongoDB successfully!' });
    } catch (error) {
        console.error('MongoDB connection error:', error);
        return NextResponse.json(
            { status: 'error', message: 'Failed to connect to MongoDB', error: error instanceof Error ? error.message : String(error) },
            { status: 500 }
        );
    }
}

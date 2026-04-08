import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
// import Log from "@/models/Log";

export const dynamic = 'force-dynamic'; // Ensure not cached as it changes

export async function GET(req: NextRequest) {
    try {
        await dbConnect();
        const Log = (await import("@/models/Log")).default;
        const Well = (await import("@/models/Well")).default; // Ensure models registered

        // Populate well info if needed, or just return basic log info
        const logs = await Log.find().sort({ uploadDate: -1 }).populate('wellId', 'name location');

        return NextResponse.json(logs);
    } catch (error: any) {
        console.error("List logs error:", error);
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}

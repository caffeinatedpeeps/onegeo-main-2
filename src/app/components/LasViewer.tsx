"use client";

import React, { useState, useEffect } from "react";
import { Las } from "las-js";
import { parseLas } from "@/lib/lasParser";
import LasPlot from "./LasPlot";
import LogList from "./LogList";
import AnalysisControls from "./AnalysisControls";
import { toast } from 'sonner';
import { UserButton, SignInButton, SignedIn, SignedOut } from "@clerk/nextjs";
import {
    Upload,
    Layers,
    Activity,
    FileText,
    ChevronRight,
    Check,
    Loader2,
    CloudIcon
} from "lucide-react";
import { cn } from "@/lib/utils";
export interface ParsedData {
    header: string[];
    data: number[][];
    depth: number[];
    units: string[];
}

interface LasViewerProps {
    initialLasContent?: string;
    initialData?: ParsedData | null;
    fileName?: string;
    readOnly?: boolean;
    className?: string;
}

const LasViewer: React.FC<LasViewerProps> = ({ initialLasContent, initialData, fileName, readOnly = false, className }) => {
    const [parsedData, setParsedData] = useState<ParsedData | null>(initialData || null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [availableCurves, setAvailableCurves] = useState<string[]>([]);
    const [selectedCurves, setSelectedCurves] = useState<string[]>([]);
    const [currentFile, setCurrentFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);

    // AI Analysis State
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analysisResult, setAnalysisResult] = useState<string | null>(null);
    const [highlightedZone, setHighlightedZone] = useState<{ start: number, end: number } | null>(null);
    const [chatResponse, setChatResponse] = useState<string | null>(null);
    const [isChatting, setIsChatting] = useState(false);

    useEffect(() => {
        if (initialData) {
            setParsedData(initialData);
            // Initialize curves if data provided
            const header = initialData.header;
            const depthIndex = header.findIndex(h => /dep/i.test(h));
            setAvailableCurves(header);
            const defaultCurves = header.filter((_, i) => i !== depthIndex).slice(0, 4);
            setSelectedCurves(defaultCurves);
            return;
        }

        if (initialLasContent) {
            parseLasContent(initialLasContent);
        }
    }, [initialLasContent, initialData]);

    const parseLasContent = async (content: string) => {
        setLoading(true);
        setError(null);
        setParsedData(null);
        try {
            const data = await parseLas(content);

            setAvailableCurves(data.header);
            const depthIndex = data.header.findIndex(h => /dep/i.test(h));
            const defaultCurves = data.header.filter((_, i) => i !== depthIndex).slice(0, 4);
            setSelectedCurves(defaultCurves);

            setParsedData(data);
        } catch (err) {
            console.error(err);
            setError("Failed to parse loaded LAS content.");
        } finally {
            setLoading(false);
        }
    };

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setCurrentFile(file);

        setLoading(true);
        setError(null);
        setParsedData(null);

        try {
            const data = await parseLas(file);

            setAvailableCurves(data.header);
            const depthIndex = data.header.findIndex(h => /dep/i.test(h));
            const defaultCurves = data.header.filter((_, i) => i !== depthIndex).slice(0, 4);
            setSelectedCurves(defaultCurves);

            setParsedData(data);

        } catch (err: unknown) {
            console.error(err);
            setError("Failed to parse LAS file. Please ensure it's a valid LAS file.");
        } finally {
            setLoading(false);
        }
    };

    // ...

    const handleUpload = async () => {
        if (!currentFile) return;
        setUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', currentFile);

            const res = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });

            if (!res.ok) {
                const errorData = await res.json().catch(() => ({}));
                throw new Error(errorData.error || 'Upload failed');
            }

            const data = await res.json();
            toast.success(`File saved to cloud! ID: ${data.logId}`);
        } catch (err: any) {
            console.error(err);
            toast.error(err.message || 'Failed to upload file');

        } finally {
            setUploading(false);
        }
    };

    const toggleCurve = (curve: string) => {
        setSelectedCurves((prev) =>
            prev.includes(curve) ? prev.filter((c) => c !== curve) : [...prev, curve]
        );
    };

    const handleSelectAll = () => {
        if (selectedCurves.length === availableCurves.length) {
            setSelectedCurves([]);
        } else {
            setSelectedCurves(availableCurves);
        }
    };

    const handleAnalyze = async (startDepth: number, endDepth: number, question?: string) => {
        if (!parsedData) return;

        // Highlight the zone
        setHighlightedZone({ start: Math.min(startDepth, endDepth), end: Math.max(startDepth, endDepth) });

        setIsAnalyzing(true);
        setAnalysisResult(null);

        try {
            // 1. Slice Data
            const startIndex = parsedData.depth.findIndex(d => d >= startDepth);
            const endIndex = parsedData.depth.findIndex(d => d >= endDepth);

            // Handle edge case where depth might be reversed or out of bounds
            // LAS depths can be descending or ascending. Implementation assumes ascending for findIndex > comparison structure or just finds closest range. 
            // To be robust:
            // Let's filter by range value.

            const indices: number[] = [];
            parsedData.depth.forEach((d, i) => {
                if (d >= Math.min(startDepth, endDepth) && d <= Math.max(startDepth, endDepth)) {
                    indices.push(i);
                }
            });

            if (indices.length === 0) throw new Error("No data in selected range");

            // 2. Format Data for LLM
            // Header: DEPT, GR(gAPI), NPHI(v/v)...
            // Rows: 100.5, 45, 0.2...

            // Downsample for performance (max 500 points)
            const step = Math.ceil(indices.length / 500);
            const csvData = indices
                .filter((_, i) => i % step === 0)
                .map(idx => parsedData.data[idx].join(','))
                .join('\n');

            const headerLine = parsedData.header
                .map((h, i) => parsedData.units[i] !== '-' ? `${h}(${parsedData.units[i]})` : h)
                .join(',');

            const params = {
                fileContent: [headerLine, csvData].join('\n'),
                startDepth,
                endDepth,
                curves: selectedCurves,
                question
            };

            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params)
            });

            const result = await res.json();

            if (!res.ok) {
                const errorMessage = result.details ? `${result.error}: ${result.details}` : (result.error || "Analysis request failed");
                throw new Error(errorMessage);
            }

            setAnalysisResult(result.analysis);

        } catch (err: any) {
            console.error(err);
            setAnalysisResult(`**Error**: ${err.message || "Failed to analyze data."}`);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleAskAI = async (question: string) => {
        if (!parsedData || !highlightedZone) {
            toast.error("Please analyze a zone first.");
            return;
        }

        setIsChatting(true);
        // setChatResponse(null); // Optional: Clear previous response or keep it? Keeping it allows context.

        try {
            const { start, end } = highlightedZone;
            const startDepth = Math.min(start, end);
            const endDepth = Math.max(start, end);

            // 1. Slice Data (Re-using logic)
            const indices: number[] = [];
            parsedData.depth.forEach((d, i) => {
                if (d >= startDepth && d <= endDepth) {
                    indices.push(i);
                }
            });

            if (indices.length === 0) throw new Error("No data in selected range");

            // Same logic: reduce resolution for AI context window
            const step = Math.ceil(indices.length / 500);
            const csvData = indices
                .filter((_, i) => i % step === 0)
                .map(idx => parsedData.data[idx].join(','))
                .join('\n');

            const headerLine = parsedData.header
                .map((h, i) => parsedData.units[i] !== '-' ? `${h}(${parsedData.units[i]})` : h)
                .join(',');

            const params = {
                fileContent: [headerLine, csvData].join('\n'),
                startDepth,
                endDepth,
                curves: selectedCurves,
                question
            };

            const res = await fetch('/api/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(params)
            });

            const result = await res.json();

            if (!res.ok) {
                const errorMessage = result.details ? `${result.error}: ${result.details}` : (result.error || "Chat request failed");
                throw new Error(errorMessage);
            }

            setChatResponse(result.analysis);

        } catch (err: any) {
            console.error(err);
            toast.error(err.message || "Failed to get answer");
        } finally {
            setIsChatting(false);
        }
    };

    return (
        <div className={cn("flex flex-col h-screen bg-gray-50 text-gray-900 font-sans", className)}>
            {/* Header / Top Bar */}
            {/* Premium Header */}
            <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 px-6 py-4 flex justify-between items-center shadow-sm sticky top-0 z-50">
                <div className="flex items-center gap-3">
                    <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-2.5 rounded-xl shadow-lg shadow-blue-500/20 text-white">
                        <Activity className="w-5 h-5" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-gray-900 leading-none">One-Geo</h1>
                        <p className="text-[10px] font-medium text-gray-500 uppercase tracking-wider mt-0.5">Deep Geological Intelligence</p>
                    </div>
                </div>

                {parsedData && (
                    <div className="flex items-center gap-4 bg-gray-50 p-1.5 rounded-full border border-gray-200 pr-4">
                        <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-full shadow-sm border border-gray-100">
                            <FileText className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-sm font-medium text-gray-700 max-w-[150px] truncate">
                                {fileName || currentFile?.name || "Loaded Log"}
                            </span>
                        </div>

                        {!readOnly && (
                            <button
                                onClick={handleUpload}
                                disabled={uploading}
                                className={cn(
                                    "flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-all",
                                    uploading
                                        ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                        : "bg-gray-900 text-white hover:bg-gray-800 hover:shadow-md active:scale-95"
                                )}
                            >
                                {uploading ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                        <span>Syncing...</span>
                                    </>
                                ) : (
                                    <>
                                        <CloudIcon className="w-3.5 h-3.5" />
                                        <span>Save</span>
                                    </>
                                )}
                            </button>
                        )}
                    </div>
                )}

                <div className="ml-4 pl-4 border-l border-gray-200 flex items-center">
                    <SignedOut>
                        <SignInButton mode="modal">
                            <button className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-all shadow-sm hover:shadow-blue-500/25">
                                Sign In
                            </button>
                        </SignInButton>
                    </SignedOut>
                    <SignedIn>
                        <UserButton afterSignOutUrl="/" appearance={{
                            elements: {
                                avatarBox: "w-9 h-9 border-2 border-white shadow-sm"
                            }
                        }} />
                    </SignedIn>
                </div>
            </header>

            <main className="flex-1 overflow-hidden relative bg-gray-50/50">
                {!parsedData ? (
                    <div className="flex flex-col md:flex-row items-start justify-center p-6 h-full overflow-y-auto scrollbar-hide gap-8">
                        <div className="w-full max-w-lg flex flex-col gap-8">
                            <div className="bg-white p-10 rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 text-center relative overflow-hidden">
                                {/* Decorative background blurs */}
                                <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-3xl -mr-16 -mt-16 opacity-50"></div>
                                <div className="absolute bottom-0 left-0 w-24 h-24 bg-purple-50 rounded-full blur-2xl -ml-12 -mb-12 opacity-50"></div>

                                <div className="mx-auto w-20 h-20 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl flex items-center justify-center mb-6 shadow-inner ring-1 ring-blue-100/50 relative z-10">
                                    <Upload className="w-8 h-8 text-blue-600" />
                                </div>
                                <h2 className="text-2xl font-bold text-gray-900 mb-2 relative z-10">Upload Well Log</h2>
                                <p className="text-gray-500 mb-8 max-w-sm mx-auto relative z-10">Drag and drop your <code className="bg-gray-100 px-1.5 py-0.5 rounded text-gray-700 font-mono text-sm">.LAS</code> file to unlock AI-powered geological insights.</p>

                                <SignedIn>
                                    <label className="block w-full cursor-pointer group relative z-10">
                                        <div className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-xl bg-gray-50/50 group-hover:bg-blue-50/50 group-hover:border-blue-400 transition-all duration-300">
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                <CloudIcon className="w-10 h-10 text-gray-300 mb-3 group-hover:text-blue-500 transition-colors" />
                                                <p className="mb-1 text-sm text-gray-600 group-hover:text-blue-700 font-medium">Click to upload or drag and drop</p>
                                                <p className="text-xs text-gray-400">Standard LAS 2.0 format supported</p>
                                            </div>
                                            <input
                                                type="file"
                                                accept=".las"
                                                className="hidden"
                                                onChange={handleFileChange}
                                            />
                                        </div>
                                    </label>
                                    {loading && (
                                        <div className="mt-6 flex items-center justify-center gap-3 text-sm text-blue-600 font-medium bg-blue-50 py-2 px-4 rounded-full border border-blue-100 animate-in fade-in slide-in-from-bottom-2">
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            Processing log data...
                                        </div>
                                    )}
                                    {error && (
                                        <div className="mt-6 p-4 text-sm text-red-600 bg-red-50 rounded-xl border border-red-100 flex items-center gap-3">
                                            <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                                            {error}
                                        </div>
                                    )}
                                </SignedIn>

                                <SignedOut>
                                    <div className="bg-gradient-to-b from-gray-50 to-white border border-gray-200 rounded-xl p-8 relative overflow-hidden group">
                                        <div className="absolute inset-0 bg-grid-slate-200 [mask-image:linear-gradient(0deg,white,rgba(255,255,255,0.6))] -z-10" />
                                        <p className="text-sm font-medium text-gray-900 mb-1">Authentication Required</p>
                                        <p className="text-xs text-gray-500 mb-6">Create an account to securely store and analyze your well data.</p>
                                        <SignInButton mode="modal">
                                            <button className="w-full px-4 py-2.5 bg-gray-900 text-white rounded-lg text-sm font-medium hover:bg-gray-800 transition-all shadow-lg shadow-gray-200 hover:shadow-xl active:scale-95 flex items-center justify-center gap-2">
                                                <span>Sign In to Continue</span>
                                                <ChevronRight className="w-4 h-4 opacity-70" />
                                            </button>
                                        </SignInButton>
                                    </div>
                                </SignedOut>
                            </div>
                        </div>

                        {/* Recent Logs Section */}
                        <SignedIn>
                            <div className="w-full max-w-md opacity-90 hover:opacity-100 transition-opacity mt-0">
                                <LogList />
                            </div>
                        </SignedIn>
                    </div>
                ) : (
                    // Dashboard Layout
                    <div className="flex h-full">
                        {/* Sidebar */}
                        <aside className="w-72 bg-white border-r border-gray-200 flex flex-col z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
                            <div className="p-5 border-b border-gray-100 bg-gray-50/30">
                                <div className="flex items-center justify-between mb-3">
                                    <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider flex items-center gap-2">
                                        <Layers className="w-3.5 h-3.5" />
                                        Active Curves
                                    </h3>
                                    <span className="text-[10px] font-medium px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full border border-gray-200">
                                        {selectedCurves.length}/{availableCurves.length}
                                    </span>
                                </div>
                                <button
                                    onClick={handleSelectAll}
                                    className="w-full py-1.5 text-xs font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors shadow-sm"
                                >
                                    {selectedCurves.length === availableCurves.length ? 'Deselect All' : 'Select All'}
                                </button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-gray-200 hover:scrollbar-thumb-gray-300">
                                <div className="space-y-1">
                                    {availableCurves.map((curve) => {
                                        const isSelected = selectedCurves.includes(curve);
                                        return (
                                            <label
                                                key={curve}
                                                className={cn(
                                                    "flex items-center gap-3 p-3 rounded-xl cursor-pointer text-sm font-medium transition-all duration-200 group relative overflow-hidden",
                                                    isSelected
                                                        ? "bg-blue-50/80 text-blue-700 shadow-sm ring-1 ring-blue-100"
                                                        : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                                                )}
                                            >
                                                <div className={cn(
                                                    "w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-200",
                                                    isSelected
                                                        ? "bg-blue-600 border-blue-600 scale-100"
                                                        : "border-gray-200 bg-white group-hover:border-gray-300 scale-95 group-hover:scale-100"
                                                )}>
                                                    {isSelected && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                                                </div>
                                                <input
                                                    type="checkbox"
                                                    className="hidden"
                                                    checked={isSelected}
                                                    onChange={() => toggleCurve(curve)}
                                                />
                                                <span className="truncate flex-1 relative z-10">{curve}</span>
                                                {/* Subtle hover effect */}
                                                {!isSelected && <div className="absolute inset-0 bg-gray-50 opacity-0 group-hover:opacity-100 transition-opacity -z-0" />}
                                            </label>
                                        );
                                    })}
                                </div>
                            </div>

                            <div className="p-4 border-t border-gray-200 bg-gray-50/50">
                                <div className="flex items-center justify-between text-xs text-gray-400">
                                    <span>{parsedData.data.length.toLocaleString()} points</span>
                                    <span>Depth: {parsedData.depth[0]} - {parsedData.depth[parsedData.depth.length - 1]}</span>
                                </div>
                            </div>
                        </aside>

                        {/* Main Content (Plot) */}
                        <div className="flex-1 bg-gray-50 p-4 overflow-hidden relative">
                            <div className="h-full bg-white rounded-xl shadow-sm border border-gray-200 overflow-x-auto relative">
                                <LasPlot data={parsedData} selectedCurves={selectedCurves} highlightedZone={highlightedZone} />
                            </div>
                        </div>

                        {/* Analysis Sidebar */}
                        <AnalysisControls
                            onAnalyze={handleAnalyze}
                            minDepth={parsedData.depth[0]}
                            maxDepth={parsedData.depth[parsedData.depth.length - 1]}
                            analysisResult={analysisResult}
                            isAnalyzing={isAnalyzing}
                            chatResponse={chatResponse}
                            isChatting={isChatting}
                            onChat={handleAskAI}
                        />
                    </div>
                )}
            </main>
        </div>
    );
};

export default LasViewer;

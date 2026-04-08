"use client";

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Activity, Layers, Loader2, ChevronRight, MessageSquare } from "lucide-react";
import { cn } from "@/lib/utils";

interface AnalysisControlsProps {
    onAnalyze: (startDepth: number, endDepth: number, question?: string) => void;
    minDepth: number;
    maxDepth: number;
    analysisResult: string | null;
    isAnalyzing: boolean;
    chatResponse: string | null;
    isChatting: boolean;
    onChat: (question: string) => void;
}

const AnalysisControls: React.FC<AnalysisControlsProps> = ({
    onAnalyze,
    minDepth,
    maxDepth,
    analysisResult,
    isAnalyzing,
    chatResponse,
    isChatting,
    onChat
}) => {
    const [startDepth, setStartDepth] = useState(minDepth);
    const [endDepth, setEndDepth] = useState(Math.min(minDepth + 50, maxDepth));
    const [questionInput, setQuestionInput] = useState("");

    const handleAnalyze = () => {
        onAnalyze(startDepth, endDepth);
    };

    const handleChatSubmit = () => {
        if (!questionInput.trim()) return;
        onChat(questionInput);
        setQuestionInput("");
    };

    const handleQuickAsk = (question: string) => {
        onChat(question);
    };


    return (
        <div className="flex flex-col h-full bg-white border-l border-gray-200 w-[400px] shadow-2xl shadow-gray-200/50 z-30">
            <div className="p-4 border-b border-gray-100 bg-white/80 backdrop-blur top-0 z-10">
                <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide flex items-center gap-2">
                    <div className="p-1.5 bg-purple-100 text-purple-600 rounded-lg">
                        <Activity className="w-4 h-4" />
                    </div>
                    AI Analysis
                </h3>
            </div>

            <div className="p-6 space-y-8 overflow-y-auto flex-1 scrollbar-thin scrollbar-thumb-gray-200">
                <div className="bg-gray-50/50 p-5 rounded-2xl border border-gray-100 space-y-4">
                    <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-gray-500 uppercase tracking-wider">Depth Range</label>
                        <span className="text-[10px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded-full font-medium">{minDepth} - {maxDepth} ft</span>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-medium text-gray-400">Start Depth</label>
                            <input
                                type="number"
                                value={startDepth}
                                onChange={(e) => setStartDepth(Number(e.target.value))}
                                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all outline-none"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-medium text-gray-400">End Depth</label>
                            <input
                                type="number"
                                value={endDepth}
                                onChange={(e) => setEndDepth(Number(e.target.value))}
                                className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex items-start gap-2 bg-blue-50/50 p-3 rounded-xl border border-blue-100/50">
                        <Layers className="w-4 h-4 text-blue-500 mt-0.5" />
                        <p className="text-xs text-blue-700 leading-relaxed">
                            <strong className="font-semibold">Pro Tip:</strong> Select <strong>ROP</strong> and <strong>Gas</strong> curves for optimal Mud Log analysis.
                        </p>
                    </div>

                    <button
                        onClick={handleAnalyze}
                        disabled={isAnalyzing}
                        className={cn(
                            "w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-all shadow-sm",
                            isAnalyzing
                                ? "bg-purple-50 text-purple-400 border border-purple-100 cursor-not-allowed"
                                : "bg-gray-900 text-white hover:bg-gray-800 hover:shadow-lg hover:shadow-purple-500/10 active:scale-[0.98]"
                        )}
                    >
                        {isAnalyzing ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>Analyzing...</span>
                            </>
                        ) : (
                            <>
                                <Activity className="w-4 h-4" />
                                <span>Run Analysis</span>
                            </>
                        )}
                    </button>
                </div>

                {analysisResult && (
                    <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-6">
                        <div className="prose prose-sm prose-purple max-w-none bg-white">
                            <ReactMarkdown
                                components={{
                                    h2: ({ node, ...props }) => <h2 className="text-lg font-bold text-gray-900 mt-6 mb-3 flex items-center gap-2" {...props} />,
                                    h3: ({ node, ...props }) => <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide mt-4 mb-2" {...props} />,
                                    ul: ({ node, ...props }) => <ul className="space-y-2 mb-4" {...props} />,
                                    li: ({ node, ...props }) => (
                                        <li className="flex items-start gap-2 text-sm text-gray-600 leading-relaxed">
                                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-purple-400 flex-shrink-0" />
                                            <span>{props.children}</span>
                                        </li>
                                    ),
                                    p: ({ node, ...props }) => <p className="text-sm text-gray-600 leading-relaxed mb-4" {...props} />,
                                    strong: ({ node, ...props }) => <strong className="font-semibold text-gray-900" {...props} />,
                                }}
                            >
                                {analysisResult}
                            </ReactMarkdown>
                        </div>

                        <div className="h-px bg-gray-100 w-full" />

                        <div className="space-y-4">
                            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                Expert Chat
                            </h3>

                            {chatResponse && (
                                <div className="flex gap-3 animate-in fade-in slide-in-from-bottom-2">
                                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center flex-shrink-0 shadow-sm border border-white/20">
                                        <Activity className="w-4 h-4 text-white" />
                                    </div>
                                    <div className="flex-1 bg-gray-50 p-4 rounded-2xl rounded-tl-none border border-gray-100 shadow-sm">
                                        <div className="prose prose-sm prose-purple max-w-none">
                                            <ReactMarkdown
                                                components={{
                                                    p: ({ node, ...props }) => <p className="text-sm text-gray-700 leading-relaxed mb-0" {...props} />
                                                }}
                                            >
                                                {chatResponse}
                                            </ReactMarkdown>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="flex flex-wrap gap-2">
                                {[
                                    { label: "Check for Kicks", query: "Are there signs of a Kick or influx? Check for ROP breaks and Gas increases.", color: "red" },
                                    { label: "Identify Lithology", query: "Identify the lithology. Is it Sand or Shale?", color: "gray" },
                                    { label: "Gas Ratios", query: "Analyze Gas Ratios (C1 vs C3/C4). Is it dry gas or oil?", color: "green" }
                                ].map((chip) => (
                                    <button
                                        key={chip.label}
                                        onClick={() => handleQuickAsk(chip.query)}
                                        disabled={isChatting}
                                        className={cn(
                                            "px-3 py-1.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border transition-all active:scale-95",
                                            chip.color === 'red' && "bg-red-50 text-red-600 border-red-100 hover:bg-red-100",
                                            chip.color === 'gray' && "bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100",
                                            chip.color === 'green' && "bg-green-50 text-green-600 border-green-100 hover:bg-green-100",
                                        )}
                                    >
                                        {chip.label}
                                    </button>
                                ))}
                            </div>

                            <div className="relative">
                                <input
                                    type="text"
                                    value={questionInput}
                                    onChange={(e) => setQuestionInput(e.target.value)}
                                    placeholder="Ask a question..."
                                    className="w-full pl-4 pr-12 py-3 bg-white border border-gray-200 rounded-xl text-sm shadow-sm focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-all outline-none"
                                    onKeyDown={(e) => e.key === 'Enter' && handleChatSubmit()}
                                />
                                <button
                                    onClick={handleChatSubmit}
                                    disabled={isChatting || !questionInput.trim()}
                                    className={cn(
                                        "absolute right-1.5 top-1.5 p-1.5 rounded-lg transition-all",
                                        isChatting || !questionInput.trim()
                                            ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                            : "bg-purple-600 text-white hover:bg-purple-700 shadow-sm active:scale-90"
                                    )}
                                >
                                    {isChatting ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <ChevronRight className="w-4 h-4" />
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default AnalysisControls;

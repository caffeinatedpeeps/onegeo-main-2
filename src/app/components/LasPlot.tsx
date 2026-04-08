"use client";

import React from "react";
import dynamic from "next/dynamic";
import { Layout, Data } from "plotly.js";
import { PlotParams } from "react-plotly.js";

// Dynamically import Plot with ssr: false to avoid server-side rendering issues with Plotly
const Plot = dynamic(() => import("react-plotly.js"), { ssr: false }) as React.ComponentType<PlotParams>;

interface LasPlotProps {
    data: {
        header: string[];
        data: number[][];
        depth: number[];
        units: string[];
    } | null;
    highlightedZone?: { start: number; end: number } | null;
    selectedCurves: string[];
}

const LasPlot: React.FC<LasPlotProps> = ({ data, selectedCurves, highlightedZone }) => {
    if (!data) {
        return <div className="text-gray-500">No data to display</div>;
    }

    const { header, data: curveData, depth, units } = data;

    // Filter indices based on selected curves
    const selectedIndices = header
        .map((name, index) => ({ name, index }))
        .filter((item) => selectedCurves.includes(item.name))
        .map((item) => item.index);

    if (selectedIndices.length === 0) {
        return <div className="text-gray-500 flex items-center justify-center h-full">Select curves to view plot</div>;
    }

    // Helper to get curve styling - expanded palette
    const getCurveStyle = (mnemonic: string, index: number) => {
        const name = mnemonic.toUpperCase();
        // Industry Standard Colors
        if (name.includes("GR") || name.includes("GAMMA")) return { color: "#16a34a", fill: "tozerox" }; // Green
        if (name.includes("RHO") || name.includes("DEN")) return { color: "#dc2626", fill: "none" }; // Red
        if (name.includes("NPHI") || name.includes("NEUT")) return { color: "#2563eb", fill: "none", dash: "dashdot" }; // Blue
        if (name.includes("RES") || name.includes("RT") || name.includes("ILD")) return { color: "#9333ea", fill: "none" }; // Purple
        if (name.includes("DT") || name.includes("SONIC")) return { color: "#db2777", fill: "none" }; // Pink
        if (name.includes("CAL") || name.includes("CALI")) return { color: "#374151", fill: "tozerox" }; // Dark Gray
        if (name.includes("SP")) return { color: "#059669", fill: "none" }; // Emerald

        // Fallback cyclic palette for unknown curves
        const palette = ["#0891b2", "#d97706", "#7c3aed", "#c026d3", "#4f46e5"];
        return { color: palette[index % palette.length], fill: "none" };
    };

    // Transpose data for Plotly
    const tracks = selectedIndices.map((colIndex, i) => {
        const colName = header[colIndex];
        const unit = units[colIndex] || "";
        const style = getCurveStyle(colName, i);

        return {
            x: curveData.map((row) => {
                const val = row[colIndex];
                // Filter null values commonly found in LAS files
                if (val <= -999.0) return null;
                return val;
            }),
            y: depth, // Use actual depth array
            type: "scatter" as const,
            mode: "lines" as const,
            name: unit ? `${colName} (${unit})` : colName, // Include unit in hover
            xaxis: `x${i + 1}`, // Assign to specific x-axis
            yaxis: "y",         // All share the same y-axis
            line: {
                width: 1.5,
                color: style.color,
                dash: style.dash
            },
            fill: style.fill === "tozerox" ? "tozerox" : undefined,
            fillcolor: style.fill === "tozerox" ? `${style.color}20` : undefined, // 20% opacity fill
            unit: unit // Store, though Plotly doesn't directly use custom props in layout title
        };
    });

    // Calculate dynamic width to prevent overcrowding
    const minTrackWidth = 250;
    const calculatedWidth = Math.max(selectedIndices.length * minTrackWidth, 800);

    // Prepare shapes for highlighting
    const shapes: Partial<Layout["shapes"]> = [];
    if (highlightedZone) {
        shapes.push({
            type: 'rect',
            xref: 'paper', // Span width of plot area
            yref: 'y',     // Use depth scale
            x0: 0,
            x1: 1,
            y0: highlightedZone.start,
            y1: highlightedZone.end,
            fillcolor: 'rgba(255, 215, 0, 0.2)', // Semi-transparent Gold/Yellow
            line: {
                width: 0
            }
        });
    }

    // Base layout settings
    const layout: Partial<Layout> & Record<string, unknown> = {
        title: {
            text: "Well Log Visualization",
            font: { family: "Inter, sans-serif", size: 24, weight: "bold", color: "#1f2937" },
            y: 0.98,
            x: 0.5,
            xanchor: 'center',
            yanchor: 'top'
        },
        autosize: true,
        paper_bgcolor: "#f3f4f6", // Light gray background
        plot_bgcolor: "white",    // White background for tracks
        showlegend: false,
        margin: { l: 80, r: 50, t: 220, b: 50 },
        height: undefined,
        shapes: shapes as any // Cast to any to avoid strict shape type issues
    };

    // Grid configuration parameters
    const gap = 0.05;
    const totalWidth = 1.0;
    const numTracks = tracks.length;
    const trackWidth = (totalWidth - (numTracks - 1) * gap) / numTracks;

    // Generate Axes for each track
    tracks.forEach((track, index) => {
        const i = index + 1; // 1-based index for Plotly axes
        const axisIdX = i === 1 ? 'xaxis' : `xaxis${i}`;
        const axisIdY = i === 1 ? 'yaxis' : `yaxis${i}`;

        // Calculate domain for this track
        const start = index * (trackWidth + gap);
        const end = start + trackWidth;

        // X-Axis Configuration
        const isOdd = index % 2 !== 0; // For staggered titles
        // Attempt to extract name and unit from track name or unit prop
        const titleText = (track as any).unit ? `${(track as any).name.split(' ')[0]} <br><span style="font-size:10px; font-weight:normal">(${(track as any).unit})</span>` : (track as any).name;

        layout[axisIdX] = {
            domain: [start, end],
            anchor: axisIdY === 'yaxis' ? 'y' : axisIdY, // Anchor to corresponding Y axis
            title: {
                text: titleText,
                font: { size: 14, color: track.line.color, weight: "bold" },
                standoff: isOdd ? 50 : 20
            },
            side: 'top',
            showgrid: true,
            gridcolor: "#f3f4f6", // Lighter grid lines
            zeroline: false,
            showline: true,
            linecolor: "#d1d5db",
            mirror: true, // Show box borders
            tickangle: 45,
        };

        // Y-Axis Configuration (Depth)
        // All Y-axes match the scale of the first one ('y')
        layout[axisIdY] = {
            domain: [0, 1],
            anchor: axisIdX === 'xaxis' ? 'x' : axisIdX,
            autorange: "reversed", // Depth increases downwards
            showgrid: true,
            gridcolor: "#f3f4f6", // Lighter grid
            zeroline: false,
            showline: true,
            linecolor: "#d1d5db",
            mirror: true, // Box borders

            // Only show title/labels for the first axis
            title: i === 1 ? { text: "Depth (MD)", font: { size: 14, weight: "bold" } } : undefined,
            showticklabels: i === 1,
            matches: i === 1 ? undefined : 'y', // Link zoom/pan to first axis
        };

        // Update the Trace to use these axes
        (tracks[index] as any).xaxis = `x${i}`;
        (tracks[index] as any).yaxis = `y${i}`;
    });

    return (
        <div className="h-full">
            <Plot
                data={tracks as Data[]}
                layout={layout}
                useResizeHandler={false}
                style={{ width: `${calculatedWidth}px`, height: "100%", minHeight: "600px" }}
                config={{ responsive: true, displayModeBar: true, displaylogo: false }}
            />
        </div>
    );
};

export default LasPlot;

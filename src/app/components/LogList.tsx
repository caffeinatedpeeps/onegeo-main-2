"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface LogSummary {
    _id: string;
    originalFileName: string;
    uploadDate: string;
    wellId?: {
        name: string;
        location?: { lat: number, lng: number };
    };
}

const LogList: React.FC = () => {
    const [logs, setLogs] = useState<LogSummary[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const res = await fetch('/api/logs');
                if (res.ok) {
                    const data = await res.json();
                    setLogs(data);
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchLogs();
    }, []);

    if (loading) return <div className="animate-pulse">Loading recent logs...</div>;

    if (logs.length === 0) return <div className="text-gray-500">No logs saved yet. Upload a file above!</div>;

    return (
        <div className="w-full max-w-4xl mt-8">
            <h3 className="text-xl font-bold mb-4">Recent Uploads</h3>
            <div className="bg-white shadow rounded-lg overflow-hidden border border-gray-200">
                <ul className="divide-y divide-gray-200">
                    {logs.map((log) => (
                        <li key={log._id} className="hover:bg-gray-50 transition-colors">
                            <Link href={`/logs/${log._id}`} className="block p-4">
                                <div className="flex justify-between items-center">
                                    <div>
                                        <p className="font-semibold text-blue-600 truncate">{log.originalFileName}</p>
                                        <p className="text-sm text-gray-500">
                                            {log.wellId ? `Well: ${log.wellId.name}` : 'Unknown Well'} • {new Date(log.uploadDate).toLocaleDateString()}
                                        </p>
                                    </div>
                                    <span className="text-gray-400">→</span>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

export default LogList;

"use client";

import { useState } from "react";

export default function CATPatternFrequency() {
    const [tab, setTab] = useState("VARC");

    const PATTERN_DATA = {
        VARC: {
            title: "VARC — RC Passage Topic Frequency",
            subtitle: "59 RC Passages (CAT 2021–2025)",
            headers: ["Rank", "Theme", "Count", "Share", "Trend"],

            rows: [
                {
                    rank: 1,
                    topic:
                        "Science & Technology\n(AI/ML, Space, Biology, Animal Behaviour)",
                    count: 14,
                    share: "23.7%",
                    note:
                        "Rising sharply — Every 2024 & 2025 slot had at least one AI/Tech RC.",
                },
                {
                    rank: 2,
                    topic:
                        "History & Civilization\n(Colonialism, Ancient Civilizations)",
                    count: 8,
                    share: "13.6%",
                    note: "Stable across all five years.",
                },
                {
                    rank: 2,
                    topic:
                        "Society & Culture\n(Language, Sociology, OTT Culture)",
                    count: 8,
                    share: "13.6%",
                    note:
                        'Stable with "Tech disrupting culture" recurring.',
                },
                {
                    rank: 4,
                    topic:
                        "Environment & Ecology\n(Climate, Wildlife, Sustainability)",
                    count: 7,
                    share: "11.9%",
                    note: "Rising trend in CAT 2025.",
                },
                {
                    rank: 5,
                    topic:
                        "Philosophy & Ethics\n(Epistemology, Rationality)",
                    count: 6,
                    share: "10.2%",
                    note: "Stable.",
                },
                {
                    rank: 6,
                    topic:
                        "Economics & Business",
                    count: 5,
                    share: "8.5%",
                    note: "Stable.",
                },
                {
                    rank: 6,
                    topic:
                        "Art & Literature",
                    count: 5,
                    share: "8.5%",
                    note: "Stable.",
                },
                {
                    rank: 8,
                    topic:
                        "Psychology",
                    count: 4,
                    share: "6.8%",
                    note: "Low but consistent.",
                },
                {
                    rank: 9,
                    topic:
                        "Politics & Governance",
                    count: 2,
                    share: "3.4%",
                    note: "Least frequent standalone theme.",
                },
            ],
        },

        DILR: {
            title: "DILR — Set Type Frequency",
            subtitle: "59 Sets (CAT 2021–2025)",

            headers: [
                "Rank",
                "Set Archetype",
                "Count",
                "Share",
                "Notes",
            ],

            rows: [
                {
                    rank: 1,
                    topic:
                        "DI — Charts & Graphs",
                    count: 17,
                    share: "28.8%",
                    note:
                        "Most consistent set type every year.",
                },
                {
                    rank: 2,
                    topic:
                        "Arrangements",
                    count: 12,
                    share: "20.3%",
                    note:
                        "CAT 2022 S1 had all arrangement sets.",
                },
                {
                    rank: 3,
                    topic:
                        "Games & Tournaments",
                    count: 6,
                    share: "10.2%",
                    note:
                        "Appears almost every year.",
                },
                {
                    rank: 4,
                    topic:
                        "Selection / Distribution / Voting",
                    count: 5,
                    share: "8.5%",
                    note:
                        "Polling based sets.",
                },
                {
                    rank: 4,
                    topic:
                        "DI — Tables",
                    count: 5,
                    share: "8.5%",
                    note:
                        "Comparative tables.",
                },
                {
                    rank: 6,
                    topic:
                        "Scheduling & Sequencing",
                    count: 4,
                    share: "6.8%",
                    note:
                        "Time-slot scheduling.",
                },
                {
                    rank: 6,
                    topic:
                        "Networks & Routes",
                    count: 4,
                    share: "6.8%",
                    note:
                        "Road/intersection problems.",
                },
                {
                    rank: 6,
                    topic:
                        "Constraint Puzzles",
                    count: 4,
                    share: "6.8%",
                    note:
                        "Wildcard difficult sets.",
                },
                {
                    rank: 9,
                    topic:
                        "Venn Diagram / Set Theory",
                    count: 2,
                    share: "3.4%",
                    note:
                        "Emerging pattern.",
                },
            ],
        },

        QA: {
            title: "QA — Topic Frequency",
            subtitle: "CAT 2021–2025",

            headers: [
                "Rank",
                "Topic",
                "Avg/Slot",
                "Share",
                "Consistency",
            ],

            rows: [
                {
                    rank: 1,
                    topic:
                        "Arithmetic",
                    count: "8.6",
                    share: "~39%",
                    note:
                        "Near-unanimous #1 every year.",
                },
                {
                    rank: 2,
                    topic:
                        "Algebra",
                    count: "7.4",
                    share: "~34%",
                    note:
                        "Consistent #2.",
                },
                {
                    rank: 3,
                    topic:
                        "Geometry & Mensuration",
                    count: "3.1",
                    share: "~14%",
                    note:
                        "Stable.",
                },
                {
                    rank: 4,
                    topic:
                        "Number System",
                    count: "1.9",
                    share: "~8%",
                    note:
                        "Fluctuates.",
                },
                {
                    rank: 5,
                    topic:
                        "Modern Math",
                    count: "1.0",
                    share: "~5%",
                    note:
                        "Rising sharply in CAT 2025.",
                },
            ],
        },
    };
    const current = PATTERN_DATA[tab];

    return (
        <section className="relative bg-black py-24 border-t border-white/10 overflow-hidden">

            <div className="absolute left-1/2 top-1/3 -translate-x-1/2 w-[1000px] h-[500px] bg-[#83479a]/10 blur-[140px] rounded-full" />

            <div className="max-w-7xl mx-auto px-6 relative">

                {/* Tabs */}

                <div className="flex justify-center mb-10">

                    <div className="bg-white/5 border border-white/10 rounded-full p-1 flex">

                        {Object.keys(PATTERN_DATA).map((item) => (

                            <button
                                key={item}
                                onClick={() => setTab(item)}
                                className={`px-8 py-2 rounded-full text-sm font-bold transition

                ${tab === item
                                        ? "bg-[#83479a] text-white"
                                        : "text-zinc-400 hover:text-white"
                                    }`}
                            >
                                {item}
                            </button>

                        ))}

                    </div>

                </div>

                {/* Card */}

                <div className="rounded-3xl overflow-hidden border border-white/10 bg-[#0c0b10]/90">

                    <div className="px-8 py-8 border-b border-white/10">

                        <h2 className="text-4xl font-bold text-white">
                            {current.title}
                        </h2>

                        <p className="text-zinc-500 mt-2">
                            {current.subtitle}
                        </p>

                    </div>

                    <div className="overflow-x-auto">

                        <table className="w-full">

                            <thead className="bg-[#1b1325]">

                                <tr>

                                    {current.headers.map((header) => (

                                        <th
                                            key={header}
                                            className="text-left text-white p-6"
                                        >
                                            {header}
                                        </th>

                                    ))}

                                </tr>

                            </thead>

                            <tbody>

                                {current.rows.map((row, index) => (

                                    <tr
                                        key={index}
                                        className={`border-t border-white/5 hover:bg-white/[0.03]

                    ${row.rank === 1
                                                ? "bg-[#83479a]/15"
                                                : ""
                                            }`}
                                    >

                                        <td className="p-6 text-[#b68cff] font-bold">
                                            #{row.rank}
                                        </td>

                                        <td className="p-6 whitespace-pre-line text-white font-medium">
                                            {row.topic}
                                        </td>

                                        <td className="p-6 text-white">
                                            {row.count}
                                        </td>

                                        <td className="p-6 text-white">
                                            {row.share}
                                        </td>

                                        <td className="p-6 text-zinc-400 leading-7">
                                            {row.note}
                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                </div>

            </div>

        </section>
    );
}
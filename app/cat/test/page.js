"use client";
import React, { useEffect, useState, useRef } from "react";

const scheduleData = [
    {
        month: "August 2026",
        items: [
            { date: "2026-08-25", display: "Tue, Aug 25", task: "Take-Home SimCAT 2", type: "takehome" },
            { date: "2026-08-26", display: "Wed, Aug 26", task: "VA Sectional 1", type: "va" },
            { date: "2026-08-27", display: "Thu, Aug 27", task: "DILR Sectional 1", type: "dilr" },
            { date: "2026-08-28", display: "Fri, Aug 28", task: "Take-Home SimCAT 3", type: "takehome" },
            { date: "2026-08-29", display: "Sat, Aug 29", task: "Quant Sectional 3", type: "quant" },
            { date: "2026-08-30", display: "Sun, Aug 30", task: "Proctored SimCAT 11 (Aug 28-31)", type: "proctored" },
            { date: "2026-08-31", display: "Mon, Aug 31", task: "Take-Home SimCAT 4", type: "takehome" }
        ]
    },
    {
        month: "September 2026",
        items: [
            { date: "2026-09-01", display: "Tue, Sep 1", task: "VA Sectional 2", type: "va" },
            { date: "2026-09-02", display: "Wed, Sep 2", task: "DILR Sectional 2", type: "dilr" },
            { date: "2026-09-03", display: "Thu, Sep 3", task: "Take-Home SimCAT 5", type: "takehome" },
            { date: "2026-09-04", display: "Fri, Sep 4", task: "Quant Sectional 4", type: "quant" },
            { date: "2026-09-05", display: "Sat, Sep 5", task: "Take-Home SimCAT 6", type: "takehome" },
            { date: "2026-09-06", display: "Sun, Sep 6", task: "Proctored SimCAT 12 (Sep 4-7)", type: "proctored" },
            { date: "2026-09-07", display: "Mon, Sep 7", task: "VA Sectional 3", type: "va" },
            { date: "2026-09-08", display: "Tue, Sep 8", task: "DILR Sectional 3", type: "dilr" },
            { date: "2026-09-09", display: "Wed, Sep 9", task: "Take-Home SimCAT 7", type: "takehome" },
            { date: "2026-09-10", display: "Thu, Sep 10", task: "Quant Sectional 5", type: "quant" },
            { date: "2026-09-11", display: "Fri, Sep 11", task: "Take-Home SimCAT 8", type: "takehome" },
            { date: "2026-09-12", display: "Sat, Sep 12", task: "VA Sectional 4", type: "va" },
            { date: "2026-09-13", display: "Sun, Sep 13", task: "Proctored SimCAT 13 (Sep 11-15)", type: "proctored" },
            { date: "2026-09-14", display: "Mon, Sep 14", task: "DILR Sectional 4", type: "dilr" },
            { date: "2026-09-15", display: "Tue, Sep 15", task: "Take-Home SimCAT 9", type: "takehome" },
            { date: "2026-09-16", display: "Wed, Sep 16", task: "Quant Sectional 6", type: "quant" },
            { date: "2026-09-17", display: "Thu, Sep 17", task: "Take-Home SimCAT 10", type: "takehome" },
            { date: "2026-09-18", display: "Fri, Sep 18", task: "VA Sectional 5", type: "va" },
            { date: "2026-09-19", display: "Sat, Sep 19", task: "DILR Sectional 5", type: "dilr" },
            { date: "2026-09-20", display: "Sun, Sep 20", task: "Take-Home SimCAT 11 (No window)", type: "takehome" },
            { date: "2026-09-21", display: "Mon, Sep 21", task: "Quant Sectional 7", type: "quant" },
            { date: "2026-09-22", display: "Tue, Sep 22", task: "Take-Home SimCAT 12", type: "takehome" },
            { date: "2026-09-23", display: "Wed, Sep 23", task: "VA Sectional 6", type: "va" },
            { date: "2026-09-24", display: "Thu, Sep 24", task: "Take-Home SimCAT 13", type: "takehome" },
            { date: "2026-09-25", display: "Fri, Sep 25", task: "DILR Sectional 6", type: "dilr" },
            { date: "2026-09-26", display: "Sat, Sep 26", task: "Take-Home SimCAT 14", type: "takehome" },
            { date: "2026-09-27", display: "Sun, Sep 27", task: "Proctored SimCAT 14 (Sep 25-28)", type: "proctored" },
            { date: "2026-09-28", display: "Mon, Sep 28", task: "Quant Sectional 8", type: "quant" },
            { date: "2026-09-29", display: "Tue, Sep 29", task: "Take-Home SimCAT 15", type: "takehome" },
            { date: "2026-09-30", display: "Wed, Sep 30", task: "VA Sectional 7", type: "va" }
        ]
    },
    {
        month: "October 2026",
        items: [
            { date: "2026-10-01", display: "Thu, Oct 1", task: "Take-Home SimCAT 16", type: "takehome" },
            { date: "2026-10-02", display: "Fri, Oct 2", task: "DILR Sectional 7", type: "dilr" },
            { date: "2026-10-03", display: "Sat, Oct 3", task: "Take-Home SimCAT 17", type: "takehome" },
            { date: "2026-10-04", display: "Sun, Oct 4", task: "Proctored SimCAT 15 (Oct 3-6)", type: "proctored" },
            { date: "2026-10-05", display: "Mon, Oct 5", task: "Quant Sectional 9", type: "quant" },
            { date: "2026-10-06", display: "Tue, Oct 6", task: "Take-Home SimCAT 18", type: "takehome" },
            { date: "2026-10-07", display: "Wed, Oct 7", task: "VA Sectional 8", type: "va" },
            { date: "2026-10-08", display: "Thu, Oct 8", task: "Take-Home SimCAT 19", type: "takehome" },
            { date: "2026-10-09", display: "Fri, Oct 9", task: "DILR Sectional 8", type: "dilr" },
            { date: "2026-10-10", display: "Sat, Oct 10", task: "Take-Home SimCAT 20 (All Complete)", type: "takehome" },
            { date: "2026-10-11", display: "Sun, Oct 11", task: "Quant Sectional 10 (All Complete)", type: "quant" },
            { date: "2026-10-12", display: "Mon, Oct 12", task: "Past CAT Paper 1 (2021 - Slot 1)", type: "pastcat" },
            { date: "2026-10-13", display: "Tue, Oct 13", task: "VA Sectional 9", type: "va" },
            { date: "2026-10-14", display: "Wed, Oct 14", task: "Past CAT Paper 2 (2021 - Slot 2)", type: "pastcat" },
            { date: "2026-10-15", display: "Thu, Oct 15", task: "DILR Sectional 9", type: "dilr" },
            { date: "2026-10-16", display: "Fri, Oct 16", task: "Past CAT Paper 3 (2021 - Slot 3)", type: "pastcat" },
            { date: "2026-10-17", display: "Sat, Oct 17", task: "VA Sectional 10 (All Complete)", type: "va" },
            { date: "2026-10-18", display: "Sun, Oct 18", task: "Proctored SimCAT 16 (Oct 15-18)", type: "proctored" },
            { date: "2026-10-19", display: "Mon, Oct 19", task: "Past CAT Paper 4 (2022 - Slot 1)", type: "pastcat" },
            { date: "2026-10-20", display: "Tue, Oct 20", task: "DILR Sectional 10 (All Complete)", type: "dilr" },
            { date: "2026-10-21", display: "Wed, Oct 21", task: "Past CAT Paper 5 (2022 - Slot 2)", type: "pastcat" },
            { date: "2026-10-22", display: "Thu, Oct 22", task: "Rest / Deep Error Log Analysis", type: "rest" },
            { date: "2026-10-23", display: "Fri, Oct 23", task: "Past CAT Paper 6 (2022 - Slot 3)", type: "pastcat" },
            { date: "2026-10-24", display: "Sat, Oct 24", task: "Rest / Concept Revision", type: "rest" },
            { date: "2026-10-25", display: "Sun, Oct 25", task: "Proctored SimCAT 17 (Oct 23-26)", type: "proctored" },
            { date: "2026-10-26", display: "Mon, Oct 26", task: "Past CAT Paper 7 (2023 - Slot 1)", type: "pastcat" },
            { date: "2026-10-27", display: "Tue, Oct 27", task: "Rest / Concept Revision", type: "rest" },
            { date: "2026-10-28", display: "Wed, Oct 28", task: "Past CAT Paper 8 (2023 - Slot 2)", type: "pastcat" },
            { date: "2026-10-29", display: "Thu, Oct 29", task: "Rest / Concept Revision", type: "rest" },
            { date: "2026-10-30", display: "Fri, Oct 30", task: "Past CAT Paper 9 (2023 - Slot 3)", type: "pastcat" },
            { date: "2026-10-31", display: "Sat, Oct 31", task: "Rest / Concept Revision", type: "rest" }
        ]
    },
    {
        month: "November 2026",
        items: [
            { date: "2026-11-01", display: "Sun, Nov 1", task: "Proctored SimCAT 18 (Oct 30-Nov 2)", type: "proctored" },
            { date: "2026-11-02", display: "Mon, Nov 2", task: "Past CAT Paper 10 (2024 - Slot 1)", type: "pastcat" },
            { date: "2026-11-03", display: "Tue, Nov 3", task: "Rest / Deep Error Log Analysis", type: "rest" },
            { date: "2026-11-04", display: "Wed, Nov 4", task: "Past CAT Paper 11 (2024 - Slot 2)", type: "pastcat" },
            { date: "2026-11-05", display: "Thu, Nov 5", task: "Rest / Concept Revision", type: "rest" },
            { date: "2026-11-06", display: "Fri, Nov 6", task: "Past CAT Paper 12 (2024 - Slot 3)", type: "pastcat" },
            { date: "2026-11-07", display: "Sat, Nov 7", task: "Rest / Concept Revision", type: "rest" },
            { date: "2026-11-08", display: "Sun, Nov 8", task: "Rest / No Proctored Window", type: "rest" },
            { date: "2026-11-09", display: "Mon, Nov 9", task: "Past CAT Paper 13 (2025 - Slot 1)", type: "pastcat" },
            { date: "2026-11-10", display: "Tue, Nov 10", task: "Rest / Concept Revision", type: "rest" },
            { date: "2026-11-11", display: "Wed, Nov 11", task: "Past CAT Paper 14 (2025 - Slot 2)", type: "pastcat" },
            { date: "2026-11-12", display: "Thu, Nov 12", task: "Rest / Concept Revision", type: "rest" },
            { date: "2026-11-13", display: "Fri, Nov 13", task: "Past CAT Paper 15 (2025 - Slot 3) (All PYQs Complete)", type: "pastcat" },
            { date: "2026-11-14", display: "Sat, Nov 14", task: "Rest / Tapering begins", type: "rest" },
            { date: "2026-11-15", display: "Sun, Nov 15", task: "Proctored SimCAT 19 (Nov 13-16)", type: "proctored" },
            { date: ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-19", "2026-11-20", "2026-11-21"], display: "Nov 16 - 21", task: "Strictly Tapering. Read editorial essays, revise QA formulas & logic.", type: "rest" },
            { date: "2026-11-22", display: "Sun, Nov 22", task: "Proctored SimCAT 20 (Final Mock)", type: "proctored" },
            { date: ["2026-11-23", "2026-11-24", "2026-11-25", "2026-11-26", "2026-11-27", "2026-11-28"], display: "Nov 23 - 28", task: "Final Taper. Sleep, keep mind sharp. Zero testing.", type: "rest" },
            { date: "2026-11-29", display: "Sun, Nov 29", task: "CAT 2026 EXAM", type: "exam" }
        ]
    }
];

const getTypeStyles = (type, isToday) => {
    const base = "border-l-[4px] pl-4 py-3 pr-4 rounded-r-lg transition-colors duration-200 flex flex-col md:flex-row md:items-center md:justify-between gap-1 md:gap-4 ";

    if (isToday) {
        return base + "bg-yellow-400/20 border-yellow-400 shadow-[inset_4px_0_0_0_#facc15,0_0_15px_rgba(250,204,21,0.2)]";
    }

    switch (type) {
        case "takehome": return base + "bg-[#42a5f5]/10 border-[#42a5f5]/50 text-white hover:bg-[#42a5f5]/20";
        case "proctored": return base + "bg-[#ffb74d]/10 border-[#ffb74d]/80 text-[#ffb74d] font-semibold hover:bg-[#ffb74d]/20";
        case "pastcat": return base + "bg-[#81c784]/10 border-[#81c784]/80 text-[#81c784] font-semibold hover:bg-[#81c784]/20";
        case "va": return base + "bg-[#4dd0e1]/5 border-[#4dd0e1]/40 text-gray-300 hover:bg-[#4dd0e1]/10";
        case "dilr": return base + "bg-[#aed581]/5 border-[#aed581]/40 text-gray-300 hover:bg-[#aed581]/10";
        case "quant": return base + "bg-[#ffb74d]/5 border-[#ffb74d]/40 text-gray-300 hover:bg-[#ffb74d]/10";
        case "rest": return base + "bg-white/5 border-white/20 text-gray-400 italic hover:bg-white/10";
        case "exam": return base + "bg-red-500/20 border-red-500 text-red-300 font-bold text-lg md:text-xl py-6 hover:bg-red-500/30 text-center md:justify-center";
        default: return base + "bg-white/5 border-white/20";
    }
};

const SimcatCatchupPlan = () => {
    const [todayStr, setTodayStr] = useState("");
    const activeRowRef = useRef(null);

    useEffect(() => {
        // Get local device date in YYYY-MM-DD format
        const today = new Date();
        const yyyy = today.getFullYear();
        const mm = String(today.getMonth() + 1).padStart(2, '0');
        const dd = String(today.getDate()).padStart(2, '0');
        setTodayStr(`${yyyy}-${mm}-${dd}`);
    }, []);

    useEffect(() => {
        // Scroll to the active target after mounting
        if (activeRowRef.current) {
            setTimeout(() => {
                activeRowRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 800);
        }
    }, [todayStr]);

    return (
        <section className="py-28 bg-black text-white min-h-screen">
            <div className="max-w-6xl mx-auto px-6">

                {/* HEADER */}

                {/* HERO RULE (Retained from your theme) */}
                <div className="mb-16 bg-[#562e66]/10 border border-[#562e66]/30 rounded-[2rem] p-8 md:p-10 text-center">
                    <h3 className="text-3xl md:text-4xl font-bold mb-4">
                        The Final Tests
                    </h3>
                </div>

                {/* SCHEDULE GRID */}
                <div className="space-y-16">
                    {scheduleData.map((monthBlock, index) => (
                        <div key={index} className="bg-[#0a0a0a] border border-white/10 rounded-[2rem] p-6 md:p-10">

                            <h3 className="text-2xl font-bold mb-8 text-[#562e66] border-b border-[#562e66]/30 pb-4 inline-block">
                                {monthBlock.month}
                            </h3>

                            <div className="flex flex-col gap-3">
                                {monthBlock.items.map((item, idx) => {

                                    // Check if today falls on a single date string or within a date array range
                                    const isHighlighted = Array.isArray(item.date)
                                        ? item.date.includes(todayStr)
                                        : item.date === todayStr;

                                    return (
                                        <div
                                            key={idx}
                                            ref={isHighlighted ? activeRowRef : null}
                                            className={getTypeStyles(item.type, isHighlighted)}
                                        >
                                            {item.type !== "exam" && (
                                                <div className="w-[140px] flex-shrink-0 text-sm md:text-base opacity-70 font-mono">
                                                    {item.display}
                                                </div>
                                            )}

                                            <div className="flex-grow flex items-center justify-between">
                                                <span>{item.task}</span>
                                                {isHighlighted && (
                                                    <span className="ml-4 bg-yellow-400 text-black text-[10px] md:text-xs font-bold px-2 py-1 rounded-sm tracking-widest animate-pulse uppercase">
                                                        Target Today
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                        </div>
                    ))}
                </div>

            </div>
        </section>
    );
};

export default SimcatCatchupPlan;
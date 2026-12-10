
"use client";

import { useState } from "react";

const SCORE_DATA = {
  SNAP: {
    2025: {
      held: "SNAP 2025 Expected Score Mapping",
      note: "Expected percentile mapping • Out of 60 marks",
      maxMarks: "60",
      rows: [
        { raw: 45, percentile: 99.82 },
        { raw: 44, percentile: 99.66 },
        { raw: 43, percentile: 99.48 },
        { raw: 42, percentile: 99.19 },
        { raw: 41, percentile: 98.77 },
        { raw: 40, percentile: 98.25 },
        { raw: 39, percentile: 97.48 },
        { raw: 38, percentile: 96.55 },
        { raw: 37, percentile: 95.40 },
        { raw: 36, percentile: 94.00 },
        { raw: 35, percentile: 92.26 },
        { raw: 34, percentile: 90.22 },
        { raw: 33, percentile: 87.91 },
        { raw: 32, percentile: 85.17 },
      ],
    },
  },

  XAT: {
    2026: {
      held: "XAT 2026 Score-to-Percentile Mapping",
      note: "Score mapping based on the provided data",
      maxMarks: "—",
      rows: [
        { raw: 39.5, percentile: 99.5 },
        { raw: 36.8, percentile: 99 },
        { raw: 34.3, percentile: 98 },
        { raw: 30.4, percentile: 95 },
        { raw: 26.9, percentile: 90 },
        { raw: 24.6, percentile: 85 },
        { raw: 22.7, percentile: 80 },
      ],
    },

    2025: {
      held: "XAT 2025 Score-to-Percentile Mapping",
      note: "Score mapping based on the provided data",
      maxMarks: "—",
      rows: [
        { raw: 40.7, percentile: 99.5 },
        { raw: 38, percentile: 99 },
        { raw: 36.5, percentile: 98 },
        { raw: 31, percentile: 95 },
        { raw: 28, percentile: 90 },
        { raw: 25.8, percentile: 85 },
        { raw: 23, percentile: 80 },
      ],
    },

    2024: {
      held: "XAT 2024 Score-to-Percentile Mapping",
      note: "Score mapping based on the provided data",
      maxMarks: "—",
      rows: [
        { raw: 36.5, percentile: 99.5 },
        { raw: 33.5, percentile: 99 },
        { raw: 32, percentile: 98 },
        { raw: 26, percentile: 95 },
        { raw: 23, percentile: 90 },
        { raw: 20.5, percentile: 85 },
        { raw: 18.2, percentile: 80 },
      ],
    },
  },
};

export default function ExamScoreHistory() {
  const [exam, setExam] = useState("SNAP");
  const [year, setYear] = useState("2025");

  const availableYears = Object.keys(SCORE_DATA[exam]);

  const current = SCORE_DATA[exam][year];

  const handleExamChange = (newExam) => {
    setExam(newExam);
    setYear(Object.keys(SCORE_DATA[newExam])[0]);
  };

  return (
    <section className="relative bg-black py-24 border-t border-white/10 overflow-hidden">

      {/* Background Glow */}
      <div className="absolute left-1/2 top-1/3 -translate-x-1/2 w-[1100px] h-[450px] bg-[#83479a]/10 blur-[140px] rounded-full pointer-events-none" />

      <div className="max-w-6xl mx-auto px-6 relative">

        {/* Header */}
        <div className="text-center space-y-4 mb-12">

          <p className="text-[#83479a] uppercase tracking-wider font-semibold">
            Understand Your Score. Target Your College.
          </p>

        </div>

        {/* Exam Selector */}
        <div className="flex justify-center mb-5">

          <div className="bg-white/5 border border-white/10 rounded-full p-1 flex gap-1">

            {Object.keys(SCORE_DATA).map((e) => (

              <button
                key={e}
                onClick={() => handleExamChange(e)}
                className={`px-8 py-2.5 rounded-full transition-all duration-300 text-sm font-bold
                ${
                  exam === e
                    ? "bg-[#83479a] text-white shadow-lg"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {e}
              </button>

            ))}

          </div>

        </div>

        {/* Year Selector */}
        <div className="flex justify-center mb-10">

          <div className="bg-white/5 border border-white/10 rounded-full p-1 flex gap-1">

            {availableYears.map((y) => (

              <button
                key={y}
                onClick={() => setYear(y)}
                className={`px-7 py-2 rounded-full transition-all duration-300 text-sm font-bold
                ${
                  year === y
                    ? "bg-[#83479a] text-white shadow-lg"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                {y}
              </button>

            ))}

          </div>

        </div>

        {/* Main Card */}
        <div className="rounded-3xl border border-white/10 overflow-hidden bg-[#0c0b10]/90 backdrop-blur-xl shadow-2xl">

          {/* Card Header */}
          <div className="px-8 py-7 border-b border-white/10">

            <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">

              <div>

                <h3 className="text-4xl font-bold text-white">
                  {exam} {year}
                </h3>

                <p className="text-zinc-500 mt-1">
                  {current.held}
                </p>

                {current.note && (
                  <p className="text-[#a885ff] text-sm mt-2">
                    {current.note}
                  </p>
                )}

              </div>

              <div className="text-left md:text-right">

                <p className="text-zinc-500 text-sm">
                  {exam === "SNAP" ? "Maximum Marks" : "Percentile Range"}
                </p>

                <p className="text-white text-2xl font-bold">
                  {exam === "SNAP" ? current.maxMarks : "80 – 99.5"}
                </p>

              </div>

            </div>

          </div>

          {/* Score Table */}
          <div className="overflow-x-auto">

            <table className="w-full">

              <thead className="bg-[#1b1325]">

                <tr className="text-left text-white">

                  <th className="p-6">Raw Score</th>
                  <th className="p-6">Percentile</th>
                  <th className="p-6">Performance</th>

                </tr>

              </thead>

              <tbody>

                {current.rows.map((row) => {

                  const highlight =
                    exam === "SNAP"
                      ? row.raw === 34
                      : row.percentile === 95;

                  return (

                    <tr
                      key={`${row.raw}-${row.percentile}`}
                      className={`border-t border-white/5 transition
                      ${
                        highlight
                          ? "bg-[#83479a]/20"
                          : "hover:bg-white/[0.03]"
                      }`}
                    >

                      <td
                        className={`p-6 text-lg
                        ${
                          highlight
                            ? "text-[#a885ff] font-bold border-l-4 border-[#9d68ff]"
                            : "text-zinc-400"
                        }`}
                      >
                        {row.raw}
                      </td>

                      <td className="p-6 text-white font-bold text-xl">
                        {row.percentile.toFixed(
                          exam === "SNAP" ? 2 : 1
                        ).replace(/\.0$/, "")}
                        {exam === "SNAP" ? "%" : "%ile"}
                      </td>

                      <td className="p-6">

                        <span className={`text-sm font-semibold
                          ${
                            row.percentile >= 99
                              ? "text-emerald-400"
                              : row.percentile >= 95
                              ? "text-[#a885ff]"
                              : row.percentile >= 90
                              ? "text-sky-400"
                              : "text-zinc-500"
                          }`}
                        >
                          {row.percentile >= 99
                            ? "99+ Percentile"
                            : row.percentile >= 95
                            ? "Excellent"
                            : row.percentile >= 90
                            ? "Competitive"
                            : exam === "SNAP"
                            ? "85–90 Range"
                            : "Good"}
                        </span>

                      </td>

                    </tr>

                  );
                })}

              </tbody>

            </table>

          </div>

          {/* Footer */}
          <div className="px-8 py-5 border-t border-white/10 flex flex-col sm:flex-row justify-between gap-2">

            <p className="text-zinc-500 text-xs">
              {exam} {year} score-to-percentile mapping.
            </p>

            <p className="text-zinc-500 text-xs">
              Indicative mapping. Actual percentile may vary.
            </p>

          </div>

        </div>

      </div>

    </section>
  );
}

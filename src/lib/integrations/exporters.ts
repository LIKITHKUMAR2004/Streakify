"use client";

import type { Habit } from "@/types/habit";

function downloadText(filename: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportHabitsCsv(habits: Habit[]) {
  const header = ["id", "title", "category", "createdAt", "completedDatesCount", "xpReward"];
  const rows = habits.map((h) => [h.id, h.title, h.category, h.createdAt, String(h.completedDates.length), String(h.xpReward)]);
  const csv = [header, ...rows]
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");
  downloadText(`streakify_export_${new Date().toISOString().slice(0, 10)}.csv`, csv, "text/csv;charset=utf-8");
}

export function exportPrintableReport(habits: Habit[]) {
  const date = new Date().toLocaleString();
  const rows = habits
    .map(
      (h) => `
      <tr>
        <td>${h.title}</td>
        <td>${h.category}</td>
        <td>${h.completedDates.length}</td>
        <td>${h.xpReward}</td>
      </tr>`
    )
    .join("");

  const html = `
  <html>
    <head>
      <title>Streakify Report</title>
      <style>
        body { font-family: Arial, sans-serif; padding: 24px; color: #111; }
        table { border-collapse: collapse; width: 100%; margin-top: 16px; }
        th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
      </style>
    </head>
    <body>
      <h1>Streakify Productivity Report</h1>
      <p>Generated: ${date}</p>
      <table>
        <thead>
          <tr><th>Habit</th><th>Category</th><th>Completions</th><th>XP Reward</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </body>
  </html>`;

  const printWindow = window.open("", "_blank", "noopener,noreferrer,width=900,height=700");
  if (!printWindow) return;
  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

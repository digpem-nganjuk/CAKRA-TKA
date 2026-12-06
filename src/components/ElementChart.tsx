import { useEffect, useRef } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  LinearScale,
  Tooltip,
} from "chart.js";
import {
  BIND_STRUCTURE,
  MTK_STRUCTURE,
  calculateSubjectStats,
  type ScoreMap,
} from "../../shared/masterData";

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

interface ElementChartProps {
  scoresBind: ScoreMap;
  scoresMtk: ScoreMap;
}

export function ElementChart({ scoresBind, scoresMtk }: ElementChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const bindStats = calculateSubjectStats(BIND_STRUCTURE, scoresBind);
    const mtkStats = calculateSubjectStats(MTK_STRUCTURE, scoresMtk);

    const labels = [
      ...bindStats.elements.map((e) => `BI: ${e.name}`),
      ...mtkStats.elements.map((e) => `MTK: ${e.name}`),
    ];
    const values = [
      ...bindStats.elements.map((e) => Number(e.avg.toFixed(1))),
      ...mtkStats.elements.map((e) => Number(e.avg.toFixed(1))),
    ];

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    chartRef.current = new Chart(canvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Rata-Rata Capaian Elemen",
            data: values,
            backgroundColor: [
              "#b91c1c",
              "#dc2626",
              "#ef4444",
              "#d97706",
              "#f59e0b",
              "#fbbf24",
            ],
            borderRadius: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          y: { beginAtZero: true, max: 100 },
        },
        plugins: {
          legend: { display: false },
        },
      },
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [scoresBind, scoresMtk]);

  return (
    <div className="relative h-60 sm:h-64 w-full">
      <canvas ref={canvasRef} />
    </div>
  );
}

import React, { useEffect, useRef } from 'react';
import {
  ArcElement,
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  DoughnutController,
  Filler,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';

Chart.register(
  BarController,
  BarElement,
  DoughnutController,
  ArcElement,
  LineController,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
  Filler
);

interface ChartCardProps {
  title: string;
  subtitle?: string;
  type: 'bar' | 'doughnut' | 'line';
  labels: string[];
  data: number[];
  datasetLabel?: string;
  colors?: string[];
  heightClass?: string;
}

const DEFAULT_PALETTE = [
  '#678983',
  '#181D31',
  '#9DB5B0',
  '#C7B998',
  '#4F6E68',
  '#59616B',
  '#8C4A4A',
];

export const ChartCard: React.FC<ChartCardProps> = ({
  title,
  subtitle,
  type,
  labels,
  data,
  datasetLabel = 'Jumlah',
  colors = DEFAULT_PALETTE,
  heightClass = 'h-64',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartRef.current) {
      chartRef.current.destroy();
    }

    const config: ChartConfiguration = {
      type,
      data: {
        labels,
        datasets: [
          {
            label: datasetLabel,
            data,
            backgroundColor:
              type === 'line'
                ? 'rgba(103, 137, 131, 0.16)'
                : labels.map((_, i) => colors[i % colors.length]),
            borderColor:
              type === 'line'
                ? '#678983'
                : type === 'doughnut'
                ? '#FFFFFF'
                : 'transparent',
            borderWidth: type === 'doughnut' ? 2 : type === 'line' ? 2.5 : 0,
            borderRadius: type === 'bar' ? 6 : 0,
            tension: 0.3,
            fill: type === 'line',
            pointBackgroundColor: '#181D31',
            pointRadius: type === 'line' ? 4 : 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: type === 'doughnut',
            position: 'bottom',
            labels: {
              color: '#181D31',
              font: {
                family: "'Plus Jakarta Sans', sans-serif",
                size: 12,
              },
              boxWidth: 12,
              padding: 14,
            },
          },
          tooltip: {
            backgroundColor: '#181D31',
            titleColor: '#F0E9D2',
            bodyColor: '#FFFFFF',
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales:
          type === 'doughnut'
            ? undefined
            : {
                x: {
                  grid: { display: false },
                  ticks: {
                    color: '#59616B',
                    font: {
                      family: "'Plus Jakarta Sans', sans-serif",
                      size: 11,
                    },
                  },
                },
                y: {
                  beginAtZero: true,
                  ticks: {
                    precision: 0,
                    color: '#59616B',
                    font: {
                      family: "'JetBrains Mono', monospace",
                      size: 11,
                    },
                  },
                  grid: {
                    color: '#ECE6D6',
                  },
                },
              },
      },
    };

    chartRef.current = new Chart(canvas, config);

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [type, labels, data, datasetLabel, colors]);

  return (
    <div className="min-w-0 overflow-hidden rounded-xl border border-[#D8D0BB] bg-white p-4 sm:p-5">
      <div className="mb-4">
        <h3 className="text-base font-semibold text-[#181D31]">{title}</h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[#59616B]">{subtitle}</p>
        )}
      </div>
      <div className={`relative w-full min-w-0 ${heightClass}`}>
        <canvas ref={canvasRef} />
      </div>
    </div>
  );
};

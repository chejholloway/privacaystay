"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { RevenueData } from "@/lib/host-analytics";

interface SimpleLineChartProps {
  data: RevenueData[];
  className?: string;
  height?: number;
  showLabels?: boolean;
  color?: string;
}

export function SimpleLineChart({
  data,
  className,
  height = 200,
  showLabels = true,
  color = "#3b82f6",
}: SimpleLineChartProps) {
  if (!data || data.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center text-slate-500",
          className
        )}
        style={{ height }}
      >
        No data available
      </div>
    );
  }

  const maxRevenue = Math.max(...data.map((d) => d.revenue));
  const minRevenue = Math.min(...data.map((d) => d.revenue));
  const range = maxRevenue - minRevenue || 1;

  // Generate SVG path for the line
  const generatePath = () => {
    const width = 100; // Use percentage
    const pathData = data
      .map((item, index) => {
        const x = (index / (data.length - 1)) * width;
        const y = 100 - ((item.revenue - minRevenue) / range) * 100;
        return `${index === 0 ? "M" : "L"} ${x} ${y}`;
      })
      .join(" ");

    return pathData;
  };

  // Generate area path (for fill)
  const generateAreaPath = () => {
    const width = 100;
    const linePath = data
      .map((item, index) => {
        const x = (index / (data.length - 1)) * width;
        const y = 100 - ((item.revenue - minRevenue) / range) * 100;
        return `${x},${y}`;
      })
      .join(" L ");

    return `M 0,100 L ${linePath} L 100,100 Z`;
  };

  return (
    <div className={cn("w-full", className)}>
      <div className="relative" style={{ height }}>
        <svg
          className="w-full h-full"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {/* Area fill */}
          <path
            d={generateAreaPath()}
            fill={`${color}20`}
            className="transition-all duration-300"
          />

          {/* Line */}
          <path
            d={generatePath()}
            fill="none"
            stroke={color}
            strokeWidth="0.5"
            className="transition-all duration-300"
          />

          {/* Data points */}
          {data.map((item, index) => {
            const x = (index / (data.length - 1)) * 100;
            const y = 100 - ((item.revenue - minRevenue) / range) * 100;

            return (
              <circle
                key={index}
                cx={x}
                cy={y}
                r="0.8"
                fill={color}
                className="transition-all duration-300 hover:r-1.5"
              >
                <title>{`${format(new Date(item.date), "MMM d")}: $${item.revenue}`}</title>
              </circle>
            );
          })}
        </svg>

        {/* Hover overlay for tooltips */}
        <div className="absolute inset-0 flex">
          {data.map((item, index) => (
            <div
              key={index}
              className="flex-1 relative group cursor-pointer"
              title={`${format(new Date(item.date), "MMM d")}: $${item.revenue.toLocaleString()}`}
            >
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                <div className="font-medium">
                  ${item.revenue.toLocaleString()}
                </div>
                <div className="text-slate-300">
                  {format(new Date(item.date), "MMM d")}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showLabels && (
        <div className="flex justify-between text-xs text-slate-500 mt-2">
          <span>{format(new Date(data[0].date), "MMM d")}</span>
          <span>{format(new Date(data[data.length - 1].date), "MMM d")}</span>
        </div>
      )}
    </div>
  );
}

interface SimpleBarChartProps {
  data: { label: string; value: number; color?: string }[];
  className?: string;
  height?: number;
  showValues?: boolean;
}

export function SimpleBarChart({
  data,
  className,
  height = 200,
  showValues = true,
}: SimpleBarChartProps) {
  if (!data || data.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center text-slate-500",
          className
        )}
        style={{ height }}
      >
        No data available
      </div>
    );
  }

  const maxValue = Math.max(...data.map((d) => d.value));

  return (
    <div className={cn("w-full", className)}>
      <div className="flex items-end justify-between gap-2" style={{ height }}>
        {data.map((item, index) => {
          const barHeight = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
          const color = item.color || "#3b82f6";

          return (
            <div key={index} className="flex-1 flex flex-col items-center">
              <div className="w-full flex flex-col items-center justify-end h-full">
                {showValues && item.value > 0 && (
                  <div className="text-xs font-medium text-slate-700 mb-1">
                    {item.value.toLocaleString()}
                  </div>
                )}
                <div
                  className="w-full rounded-t transition-all hover:opacity-80 min-h-[2px]"
                  style={{
                    height: `${Math.max(barHeight, 2)}%`,
                    backgroundColor: color,
                  }}
                  title={`${item.label}: ${item.value.toLocaleString()}`}
                />
              </div>
              <div className="text-xs text-slate-600 mt-2 text-center">
                {item.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SimpleDonutChartProps {
  data: { label: string; value: number; color: string }[];
  className?: string;
  size?: number;
  showLegend?: boolean;
}

export function SimpleDonutChart({
  data,
  className,
  size = 120,
  showLegend = true,
}: SimpleDonutChartProps) {
  if (!data || data.length === 0) {
    return (
      <div
        className={cn(
          "flex items-center justify-center text-slate-500",
          className
        )}
      >
        No data available
      </div>
    );
  }

  const total = data.reduce((sum, item) => sum + item.value, 0);
  const radius = 40;
  const strokeWidth = 8;
  const normalizedRadius = radius - strokeWidth * 0.5;
  const circumference = normalizedRadius * 2 * Math.PI;

  let cumulativePercentage = 0;

  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="transform -rotate-90">
          {data.map((item, index) => {
            const percentage = (item.value / total) * 100;
            const strokeDasharray = `${(percentage / 100) * circumference} ${circumference}`;
            const strokeDashoffset = -(
              (cumulativePercentage / 100) *
              circumference
            );

            cumulativePercentage += percentage;

            return (
              <circle
                key={index}
                cx={size / 2}
                cy={size / 2}
                r={normalizedRadius}
                fill="transparent"
                stroke={item.color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-300"
              >
                <title>{`${item.label}: ${item.value} (${percentage.toFixed(1)}%)`}</title>
              </circle>
            );
          })}
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center">
            <div className="text-lg font-bold text-slate-900">{total}</div>
            <div className="text-xs text-slate-500">Total</div>
          </div>
        </div>
      </div>

      {showLegend && (
        <div className="space-y-2">
          {data.map((item, index) => {
            const percentage = (item.value / total) * 100;
            return (
              <div key={index} className="flex items-center gap-2 text-sm">
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-700">{item.label}</span>
                <span className="text-slate-500 ml-auto">
                  {item.value} ({percentage.toFixed(1)}%)
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ProgressBarProps {
  label: string;
  value: number;
  maxValue: number;
  color?: string;
  showPercentage?: boolean;
  className?: string;
}

export function ProgressBar({
  label,
  value,
  maxValue,
  color = "#3b82f6",
  showPercentage = true,
  className,
}: ProgressBarProps) {
  const percentage = maxValue > 0 ? (value / maxValue) * 100 : 0;

  return (
    <div className={cn("space-y-1", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-slate-700">{label}</span>
        <div className="flex items-center gap-2">
          <span className="font-medium">{value.toLocaleString()}</span>
          {showPercentage && (
            <span className="text-slate-500">({percentage.toFixed(1)}%)</span>
          )}
        </div>
      </div>
      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{
            width: `${Math.min(percentage, 100)}%`,
            backgroundColor: color,
          }}
        />
      </div>
    </div>
  );
}

interface SparklineProps {
  data: number[];
  className?: string;
  color?: string;
  height?: number;
}

export function Sparkline({
  data,
  className,
  color = "#3b82f6",
  height = 40,
}: SparklineProps) {
  if (!data || data.length === 0) {
    return (
      <div
        className={cn("bg-slate-100 rounded", className)}
        style={{ height }}
      />
    );
  }

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - ((value - min) / range) * 100;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className={cn("w-full", className)} style={{ height }}>
      <svg
        className="w-full h-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          className="transition-all duration-300"
        />
      </svg>
    </div>
  );
}

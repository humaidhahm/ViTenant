"use client";

import {
  motion,
  MotionValue,
  useMotionValue,
  useSpring,
  useTransform,
  type SpringOptions,
} from "motion/react";
import React, { useRef } from "react";

export type DockItemData = {
  icon: React.ReactNode;
  label: string;
  title?: string;
  onClick: () => void;
  className?: string;
  separator?: boolean;
  badge?: string;
  panel?: React.ReactNode;
};

export type DockProps = {
  items: DockItemData[];
  className?: string;
  distance?: number;
  baseItemSize?: number;
  magnification?: number;
  spring?: SpringOptions;
};

type DockItemProps = {
  className?: string;
  icon: React.ReactNode;
  label: string;
  title?: string;
  badge?: string;
  panel?: React.ReactNode;
  onClick?: () => void;
  mouseX: MotionValue<number>;
  spring: SpringOptions;
  distance: number;
  baseItemSize: number;
  magnification: number;
};

function DockItem({
  icon,
  label,
  title,
  badge,
  panel,
  className = "",
  onClick,
  mouseX,
  spring,
  distance,
  magnification,
  baseItemSize,
}: DockItemProps) {
  const ref = useRef<HTMLDivElement>(null);

  const mouseDistance = useTransform(mouseX, (val) => {
    const rect = ref.current?.getBoundingClientRect() ?? {
      x: 0,
      width: baseItemSize,
    };
    return val - rect.x - baseItemSize / 2;
  });

  const targetSize = useTransform(
    mouseDistance,
    [-distance, 0, distance],
    [baseItemSize, magnification, baseItemSize]
  );
  const size = useSpring(targetSize, spring);

  return (
    <div
      className={`group min-w-[52px] flex flex-col items-center gap-1 cursor-pointer select-none ${className}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      title={title ?? label}
      onKeyDown={(e) => e.key === "Enter" && onClick?.()}
    >
      <div className="relative">
        <motion.div
          ref={ref}
          style={{ width: size, height: size }}
          className="inline-flex items-center justify-center rounded-full bg-slate-800/75 group-hover:bg-slate-700/80 border border-transparent shadow-sm transition-colors"
        >
          {icon}
        </motion.div>
        {badge && (
          <span className="absolute -top-1 -right-2 text-[8px] font-bold bg-blue-500 text-white px-1.5 rounded-full leading-none py-0.5 shadow-md whitespace-nowrap pointer-events-none">
            {badge}
          </span>
        )}
        {panel && (
          <div
            className="absolute top-full -left-3.5 z-50 mt-[34px] cursor-default"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          >
            {panel}
          </div>
        )}
      </div>
      <span className="text-[10px] font-medium text-slate-400 group-hover:text-slate-200 transition-colors leading-none whitespace-nowrap">
        {label}
      </span>
    </div>
  );
}


export default function Dock({
  items,
  className = "",
  spring = { mass: 0.1, stiffness: 170, damping: 14 },
  magnification = 54,
  distance = 140,
  baseItemSize = 42,
}: DockProps) {
  const mouseX = useMotionValue(Infinity);

  return (
    <div
      onMouseMove={({ pageX }) => mouseX.set(pageX)}
      onMouseLeave={() => mouseX.set(Infinity)}
      className={`${className} absolute top-3 left-1/2 -translate-x-1/2 flex items-center w-fit gap-3 rounded-2xl border border-transparent bg-slate-900/75 backdrop-blur-xl py-2 px-3.5 shadow-lg shadow-black/40`}
      role="toolbar"
      aria-label="Navigation dock"
    >
      {items.map((item, index) =>
        item.separator ? (
          <div key={index} className="w-px h-7 self-center bg-slate-700/40 mx-1 rounded-full" />
        ) : (
          <DockItem
            key={index}
            icon={item.icon}
            label={item.label}
            title={item.title}
            badge={item.badge}
            panel={item.panel}
            onClick={item.onClick}
            className={item.className}
            mouseX={mouseX}
            spring={spring}
            distance={distance}
            magnification={magnification}
            baseItemSize={baseItemSize}
          />
        )
      )}
    </div>
  );
}

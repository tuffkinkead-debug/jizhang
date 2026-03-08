import React, { useState, useRef, useMemo } from 'react';
import { motion, useAnimation } from 'motion/react';
import { getIconForWish } from '../utils/iconMapper';
import { WishItem } from '../types';
import { RotateCw } from 'lucide-react';

interface LuckyWheelProps {
  items: WishItem[];
  onSpinEnd: (item: WishItem) => void;
}

const COLORS = {
  teal: '#2DD4BF', // Teal-400
  tealDark: '#0D9488', // Teal-600
  lightCyan: '#E0F2FE', // Sky-100
  white: '#FFFFFF',
  specialBg: '#FFEDD5', // Orange-100
  specialBorder: '#F59E0B', // Amber-500
  textDark: '#374151', // Gray-700
  textWhite: '#FFFFFF',
  border: '#E5E7EB', // Gray-200
};

export default function LuckyWheel({ items, onSpinEnd }: LuckyWheelProps) {
  const [isSpinning, setIsSpinning] = useState(false);
  const controls = useAnimation();
  const rotationRef = useRef(0);

  // Ensure we have enough segments to look good, but not too many.
  // The reference image has 6. Let's try to target 6 or 8.
  // If we have fewer items, repeat them.
  const segments = useMemo(() => {
    if (items.length === 0) return [];
    let result = [...items];
    // If less than 6, repeat to fill
    while (result.length < 6) {
      result = [...result, ...items];
    }
    // If more than 12, slice? Or just let it be crowded?
    // Let's cap at 12 for readability.
    return result.slice(0, 12);
  }, [items]);

  // Find the index of the highest cost item to apply special styling
  const maxCost = Math.max(...segments.map(i => i.cost));
  const specialIndices = segments
    .map((item, index) => item.cost === maxCost ? index : -1)
    .filter(index => index !== -1);

  const SEGMENT_ANGLE = 360 / segments.length;
  // Initial rotation to center the first segment at the top (12 o'clock)
  // 0 deg in SVG is 3 o'clock. 12 o'clock is -90 deg.
  // Segment 0 center is at SEGMENT_ANGLE / 2.
  // We want SEGMENT_ANGLE / 2 to be at -90.
  // So rotate by -90 - (SEGMENT_ANGLE / 2).
  const INITIAL_ROTATION = -90 - (SEGMENT_ANGLE / 2);

  const spin = async () => {
    if (isSpinning || segments.length === 0) return;

    setIsSpinning(true);

    // Randomize full rotations (5-10)
    const fullRotations = 360 * (5 + Math.floor(Math.random() * 5));
    
    // Pick a random winning index
    const winningIndex = Math.floor(Math.random() * segments.length);
    
    // Calculate target rotation
    const segmentCenterAngle = (winningIndex * SEGMENT_ANGLE) + (SEGMENT_ANGLE / 2);
    const jitter = (Math.random() * (SEGMENT_ANGLE - 4)) - ((SEGMENT_ANGLE - 4) / 2);
    
    // Target: -90 deg (12 o'clock)
    let targetRotation = -90 - segmentCenterAngle + jitter;
    
    // Make positive and add full rotations
    targetRotation = targetRotation + fullRotations;
    
    // Ensure forward rotation
    if (targetRotation <= rotationRef.current) {
      targetRotation += 360;
    }

    await controls.start({
      rotate: targetRotation,
      transition: { duration: 4, ease: "circOut" }
    });

    rotationRef.current = targetRotation;
    onSpinEnd(segments[winningIndex]);
    setIsSpinning(false);
  };

  if (segments.length === 0) {
    return (
      <div className="w-80 h-80 rounded-full bg-gray-100 flex items-center justify-center text-gray-400">
        无可用奖品
      </div>
    );
  }

  return (
    <div className="relative w-[360px] h-[360px] md:w-[480px] md:h-[480px]">
      {/* Outer Ring Border */}
      <div className="absolute inset-0 rounded-full border-[8px] border-teal-400/30 shadow-lg box-border pointer-events-none" />
      <div className="absolute inset-2 rounded-full border-[2px] border-white box-border pointer-events-none z-10" />

      {/* The Spinning Wheel */}
      <div className="absolute inset-4 rounded-full overflow-hidden shadow-inner bg-white">
        <motion.div
          className="w-full h-full"
          animate={controls}
          initial={{ rotate: INITIAL_ROTATION }}
          style={{ transformOrigin: "center" }}
        >
          <svg viewBox="0 0 100 100" className="w-full h-full">
            {segments.map((item, index) => {
              const angle = 360 / segments.length;
              const startAngle = index * angle;
              const endAngle = (index + 1) * angle;
              const isSpecial = specialIndices.includes(index);

              // Coordinates
              const getCoords = (deg: number, radius: number) => {
                const rad = (deg * Math.PI) / 180;
                return {
                  x: 50 + radius * Math.cos(rad),
                  y: 50 + radius * Math.sin(rad)
                };
              };

              const start = getCoords(startAngle, 50);
              const end = getCoords(endAngle, 50);

              const d = `
                M 50 50
                L ${start.x} ${start.y}
                A 50 50 0 0 1 ${end.x} ${end.y}
                Z
              `;

              // Color Logic
              let fillColor = COLORS.white;
              let textColor = COLORS.textDark;
              
              if (isSpecial) {
                fillColor = COLORS.specialBg;
                textColor = '#92400E'; // Amber-800
              } else {
                // Alternating Teal and Light Cyan/White
                const patternIndex = index % 2;
                if (patternIndex === 0) {
                  fillColor = COLORS.teal;
                  textColor = COLORS.white;
                } else {
                  fillColor = COLORS.lightCyan;
                  textColor = COLORS.tealDark;
                }
              }

              const midAngle = startAngle + angle / 2;
              
              return (
                <g key={item.id + index}>
                  <path d={d} fill={fillColor} stroke="white" strokeWidth="0.5" />
                  
                  {/* Special Border Arc for Grand Prize */}
                  {isSpecial && (
                    <path 
                      d={`M ${start.x} ${start.y} A 50 50 0 0 1 ${end.x} ${end.y}`}
                      fill="none"
                      stroke={COLORS.specialBorder}
                      strokeWidth="3"
                      strokeLinecap="butt"
                    />
                  )}

                  {/* Content */}
                  <g transform={`rotate(${midAngle}, 50, 50) translate(50, 50)`}>
                    {/* Increased translation to 32 to move content further out */}
                    <g transform="translate(32, 0) rotate(90)"> 
                       <foreignObject x="-15" y="-15" width="30" height="30">
                         <div className={`flex flex-col items-center justify-center h-full text-center ${textColor === COLORS.white ? 'text-white' : ''}`} style={{ color: textColor }}>
                           <div className="text-[3px] md:text-[4px] font-bold leading-tight w-full break-words px-0.5">
                             {item.name}
                           </div>
                           {/* Price Tag */}
                           <div className="text-[2.5px] md:text-[3px] opacity-80 font-mono mb-0.5">
                             ¥{item.cost}
                           </div>
                           <div className="mt-0.5">
                             {getIconForWish(item.name, "w-2 h-2 md:w-2.5 md:h-2.5")}
                           </div>
                         </div>
                       </foreignObject>
                    </g>
                  </g>
                </g>
              );
            })}
          </svg>
        </motion.div>
      </div>

      {/* Center Hub & Button */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30">
        {/* White Halo */}
        <div className="absolute inset-0 -m-3 bg-white/30 rounded-full backdrop-blur-sm" />
        <div className="absolute inset-0 -m-1 bg-white rounded-full shadow-md" />
        
        {/* Pointer Triangle (On the hub, pointing up) */}
        {/* Increased size and added drop-shadow */}
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[10px] border-l-transparent border-r-[10px] border-r-transparent border-b-[16px] border-b-teal-500 z-50 filter drop-shadow-sm" />

        <button
          onClick={spin}
          disabled={isSpinning}
          className={`
            relative w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-br from-teal-400 to-teal-500 shadow-inner
            flex flex-col items-center justify-center border-4 border-white
            transition-transform active:scale-95 text-white
            ${isSpinning ? 'cursor-not-allowed opacity-90' : 'hover:scale-105 hover:shadow-lg'}
          `}
        >
          {isSpinning ? (
            <RotateCw className="w-8 h-8 animate-spin" />
          ) : (
            <>
              <span className="text-sm md:text-base font-bold tracking-widest">点击</span>
              <span className="text-sm md:text-base font-bold tracking-widest">抽奖</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

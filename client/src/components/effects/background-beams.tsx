"use client";

export function BackgroundBeams() {
  const leftBeams = [8, 20, 32, 44];
  const rightBeams = [92, 80, 68, 56];

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Radial glow — top centre */}
      <div
        className="absolute -top-48 left-1/2 h-[700px] w-[900px] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(ellipse at top, oklch(0.78 0 0 / 0.18) 0%, transparent 60%)",
        }}
      />

      {/* Beam lines */}
      <svg
        className="absolute inset-0 h-full w-full"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        {leftBeams.map((x2, i) => (
          <line
            key={`l${i}`}
            x1="50%"
            y1="0"
            x2={`${x2}%`}
            y2="100%"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeOpacity={0.045 - i * 0.007}
          />
        ))}
        {rightBeams.map((x2, i) => (
          <line
            key={`r${i}`}
            x1="50%"
            y1="0"
            x2={`${x2}%`}
            y2="100%"
            stroke="currentColor"
            strokeWidth="0.6"
            strokeOpacity={0.045 - i * 0.007}
          />
        ))}
      </svg>

      {/* Dot grid */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            "radial-gradient(circle, oklch(0.4 0 0) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage:
            "radial-gradient(ellipse 80% 80% at 50% 40%, black 30%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 80% at 50% 40%, black 30%, transparent 100%)",
        }}
      />
    </div>
  );
}

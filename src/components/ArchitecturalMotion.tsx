"use client";

import React, { useEffect, useState } from "react";
import { motion, useMotionValue, useScroll, useSpring } from "framer-motion";

/**
 * Minimal architectural precision ring + center dot cursor in Gold & White.
 */
export function ArchitecturalCursor() {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [cursorLabel, setCursorLabel] = useState<string>("");
  const [isPressed, setIsPressed] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);

  const ringX = useSpring(mouseX, { stiffness: 360, damping: 30, mass: 0.35 });
  const ringY = useSpring(mouseY, { stiffness: 360, damping: 30, mass: 0.35 });

  useEffect(() => {
    const fine = window.matchMedia("(pointer: fine)").matches;
    if (!fine) return;
    setEnabled(true);
    document.documentElement.classList.add("architectural-cursor-active");

    const onMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
      setVisible(true);

      const target = e.target as HTMLElement | null;
      const customEl = target?.closest("[data-cursor]") as HTMLElement | null;
      const interactiveEl = target?.closest("a, button, select, [role='button'], canvas");

      if (customEl) {
        setCursorLabel(customEl.getAttribute("data-cursor") || "");
        setIsInteractive(true);
      } else if (interactiveEl) {
        setCursorLabel(interactiveEl.tagName === "CANVAS" ? "ORBIT" : "");
        setIsInteractive(true);
      } else {
        setCursorLabel("");
        setIsInteractive(false);
      }
    };

    const onDown = () => setIsPressed(true);
    const onUp = () => setIsPressed(false);
    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mousedown", onDown);
    window.addEventListener("mouseup", onUp);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      document.documentElement.classList.remove("architectural-cursor-active");
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mousedown", onDown);
      window.removeEventListener("mouseup", onUp);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [mouseX, mouseY]);

  if (!enabled || !visible) return null;

  const ringSize = cursorLabel ? 62 : isInteractive ? 40 : 24;

  return (
    <div className="pointer-events-none fixed inset-0 z-[9999] overflow-hidden no-print">
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: "-50%",
          translateY: "-50%",
        }}
        animate={{
          width: ringSize,
          height: ringSize,
          scale: isPressed ? 0.85 : 1,
          borderColor: isInteractive ? "#FFFFFF" : "#C9A45C",
          backgroundColor: cursorLabel ? "rgba(6, 32, 31, 0.9)" : "transparent",
        }}
        transition={{ duration: 0.16, ease: "easeOut" }}
        className="fixed top-0 left-0 rounded-full border flex items-center justify-center"
      >
        {cursorLabel && (
          <span className="text-[8px] font-bold tracking-[0.2em] text-[#C9A45C] uppercase">
            {cursorLabel}
          </span>
        )}
      </motion.div>

      {!cursorLabel && (
        <motion.div
          style={{
            x: mouseX,
            y: mouseY,
            translateX: "-50%",
            translateY: "-50%",
          }}
          className="fixed top-0 left-0 w-1.5 h-1.5 rounded-full bg-[#FFFFFF]"
        />
      )}
    </div>
  );
}

/**
 * Top 2px brushed Gold architectural scroll progress hairline.
 */
export function ScrollProgressHairline() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 180, damping: 28 });

  return (
    <motion.div
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className="fixed top-0 left-0 right-0 h-[2px] bg-[#C9A45C] z-[70] no-print"
    />
  );
}

/**
 * Architectural vertical clip-mask + reveal.
 */
export function ArchitecturalReveal({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.72, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

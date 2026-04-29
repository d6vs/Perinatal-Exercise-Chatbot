"use client";

import { useState, useEffect } from "react";

interface TypewriterProps {
  words: string[];
  speed?: number;
  pauseMs?: number;
  className?: string;
}

export function Typewriter({ words, speed = 60, pauseMs = 2000, className }: TypewriterProps) {
  const [wordIndex, setWordIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [displayed, setDisplayed] = useState("");

  useEffect(() => {
    const currentWord = words[wordIndex % words.length];

    if (!isDeleting && charIndex < currentWord.length) {
      const t = setTimeout(() => {
        setDisplayed(currentWord.slice(0, charIndex + 1));
        setCharIndex((c) => c + 1);
      }, speed);
      return () => clearTimeout(t);
    }

    if (!isDeleting && charIndex === currentWord.length) {
      const t = setTimeout(() => setIsDeleting(true), pauseMs);
      return () => clearTimeout(t);
    }

    if (isDeleting && charIndex > 0) {
      const t = setTimeout(() => {
        setDisplayed(currentWord.slice(0, charIndex - 1));
        setCharIndex((c) => c - 1);
      }, speed / 2);
      return () => clearTimeout(t);
    }

    if (isDeleting && charIndex === 0) {
      setIsDeleting(false);
      setWordIndex((i) => (i + 1) % words.length);
    }
  }, [charIndex, isDeleting, wordIndex, words, speed, pauseMs]);

  return (
    <span className={className}>
      {displayed}
      <span className="inline-block w-0.5 h-[1em] bg-current ml-0.5 align-middle animate-pulse" />
    </span>
  );
}

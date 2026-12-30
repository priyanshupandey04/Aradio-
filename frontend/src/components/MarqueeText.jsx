import React, { useEffect, useRef, useState } from "react";

// Ask Google image servers for a medium size: sharp, but still light.
export const mediumArt = (url) =>
  url && /googleusercontent|ggpht/.test(url)
    ? url.replace(/=w\d+-h\d+/, "=w226-h226")
    : url;

const CSS = `
  .mq { display: inline-block; }
  @media (max-width: 1023px) {
    .mq-run { animation: mq var(--time) linear infinite alternate; }
  }
  @media (min-width: 1024px) {
    .mq { display: block; overflow: hidden; text-overflow: ellipsis; }
  }
  @media (prefers-reduced-motion: reduce) { .mq-run { animation: none; } }
  @keyframes mq {
    0%, 18% { transform: translateX(0); }
    82%, 100% { transform: translateX(var(--shift)); }
  }
`;

/* One line. Slides on phone/tablet only when it does not fit; "…" on laptop. */
const MarqueeText = ({ children, className = "" }) => {
  const boxRef = useRef(null);
  const textRef = useRef(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    if (document.getElementById("mq-style")) return;
    const style = document.createElement("style");
    style.id = "mq-style";
    style.textContent = CSS;
    document.head.appendChild(style);
  }, []);

  useEffect(() => {
    const measure = () => {
      if (!boxRef.current || !textRef.current) return;
      const extra = textRef.current.scrollWidth - boxRef.current.clientWidth;
      setShift(extra > 2 ? extra : 0);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(boxRef.current);
    observer.observe(textRef.current);
    return () => observer.disconnect();
  }, [children]);

  return (
    <span
      ref={boxRef}
      className={`block min-w-0 overflow-hidden whitespace-nowrap ${className}`}
    >
      <span
        ref={textRef}
        className={shift ? "mq mq-run" : "mq"}
        style={{
          "--shift": `-${shift}px`,
          "--time": `${Math.max(6, shift / 18)}s`,
        }}
      >
        {children}
      </span>
    </span>
  );
};

export default MarqueeText;
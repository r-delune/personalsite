import { useEffect, useRef, useState } from "preact/hooks";
export default function Artwork({ src }: { src: string }) {
  const last = useRef(src),
    [previous, setPrevious] = useState("");
  useEffect(() => {
    if (last.current === src) return;
    setPrevious(last.current);
    last.current = src;
    const timer = window.setTimeout(() => setPrevious(""), 320);
    return () => clearTimeout(timer);
  }, [src]);
  return (
    <span class="artwork-stack">
      <img src={src} alt="" width="40" height="40" />
      {previous && (
        <img
          key={previous}
          class="artwork-out"
          src={previous}
          alt=""
          width="40"
          height="40"
        />
      )}
    </span>
  );
}

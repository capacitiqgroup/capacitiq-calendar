export function Loader({ size = 48 }: { size?: number }) {
  const r = size / 2;
  return (
    <div className="inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <div className="orbit-spin relative" style={{ width: size, height: size }}>
        <span className="absolute rounded-full" style={{ width: r/2, height: r/2, background: "#0B4650", top: 0, left: r - r/4 }} />
        <span className="absolute rounded-full" style={{ width: r/2, height: r/2, background: "#E6FF2B", bottom: 0, left: r - r/4 }} />
      </div>
    </div>
  );
}

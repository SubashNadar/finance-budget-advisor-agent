export default function Spinner({ size = 16, color = "currentColor", thickness = 2, style }) {
  return (
    <span
      className="spinner"
      role="status"
      aria-label="Loading"
      style={{
        width: size,
        height: size,
        borderWidth: thickness,
        color,
        ...style,
      }}
    />
  );
}

export function SpinnerRow({ label = "Loading…", size = 14, style }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        color: "var(--text-lo)",
        fontSize: 12.5,
        padding: "16px 4px",
        ...style,
      }}
    >
      <Spinner size={size} />
      <span>{label}</span>
    </div>
  );
}

import logo from "./assets/logo.jpg";

// One logo for the POS and the Ledger: a circle that crops away the black corners of the square image.
export default function BrandLogo({ size = 40, className = "", ring = true }) {
  return (
    <div
      className={`shrink-0 rounded-full overflow-hidden bg-white shadow-sm ${ring ? "ring-2 ring-neutral-200" : ""} ${className}`}
      style={{ height: size, width: size }}
    >
      <img src={logo} alt="Cafe Brewm" className="h-full w-full object-cover scale-[1.06]" />
    </div>
  );
}

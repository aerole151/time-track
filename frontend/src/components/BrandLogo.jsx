import { useState } from "react";

const LOGO_SRC = "/images/UpstreamData_Logo_Horizontal_FullColour.jpg";

export function BrandLogo({ compact = false }) {
  const [hasImageError, setHasImageError] = useState(false);

  return (
    <div className={compact ? "flex justify-start" : "flex justify-center"}>
      {!hasImageError ? (
        <img
          className={compact ? "block h-auto max-h-10 w-40 object-contain md:max-h-12 md:w-48" : "block h-auto max-h-[72px] w-full max-w-[280px] object-contain"}
          src={LOGO_SRC}
          alt="Upstream Data"
          onError={() => setHasImageError(true)}
        />
      ) : (
        <div className="flex items-center gap-3.5">
          <span className="grid h-12 w-12 place-items-center rounded-[14px] bg-[#00AEEF] font-extrabold text-white">UD</span>
          <div>
            <strong className="block">Upstream Data</strong>
            <p className="mt-1 text-sm text-slate-500">Production Hours Tracker</p>
          </div>
        </div>
      )}
    </div>
  );
}

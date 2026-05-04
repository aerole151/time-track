export function Card({ children, title, subtitle, actions, className = "", bodyClassName = "" }) {
  return (
    <section
      className={`rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_18px_40px_rgba(20,33,43,0.06)] md:p-6 ${className}`}
    >
      {(title || subtitle || actions) && (
        <div className="flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="m-0 text-[1.45rem] font-bold text-slate-900 md:text-[1.55rem]">{title}</h2>}
            {subtitle && <p className="mt-1 text-base text-slate-500">{subtitle}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className={`mt-4 ${bodyClassName}`}>{children}</div>
    </section>
  );
}

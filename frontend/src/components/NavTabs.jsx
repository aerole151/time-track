import { NavLink } from "react-router-dom";

export function NavTabs({ items }) {
  return (
    <nav className="mb-4 flex gap-2 overflow-x-auto pb-1">
      {items.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          className={({ isActive }) =>
            `whitespace-nowrap rounded-full border px-5 py-3.5 text-base font-bold transition ${
              isActive
                ? "border-sky-200 bg-sky-50 text-sky-700"
                : "border-slate-200 bg-white text-slate-700 hover:border-sky-200 hover:text-sky-700"
            }`
          }
        >
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}

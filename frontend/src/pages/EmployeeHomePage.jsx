import { Link, useParams } from "react-router-dom";
import { Card } from "../components/Card";

const departmentLinks = [
  { code: "FAB", name: "Fabrication" },
  { code: "WELD", name: "Welding" },
  { code: "ELEC", name: "Electrical" },
  { code: "ENG", name: "Engine" }
];

export function EmployeeHomePage() {
  const { departmentCode } = useParams();
  const selectedDepartment = departmentLinks.find((department) => department.code === departmentCode);

  return (
    <div className="flex flex-col gap-4">
      <Card
        title="Choose Department"
        subtitle={selectedDepartment ? `Selected: ${selectedDepartment.name}` : "Tap your area to continue"}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {departmentLinks.map((department) => (
            <Link
              key={department.code}
              className={`flex min-h-[116px] flex-col gap-1 rounded-[20px] border bg-white px-4 py-4 shadow-[0_10px_24px_rgba(20,33,43,0.04)] transition hover:border-sky-200 hover:shadow-[0_12px_26px_rgba(0,174,239,0.12)] ${
                selectedDepartment?.code === department.code ? "border-sky-200 shadow-[0_12px_26px_rgba(0,174,239,0.12)]" : "border-slate-200"
              }`}
              to={`/app/department/${department.code}/sales-orders`}
            >
              <span className="inline-flex w-fit min-w-14 items-center justify-center rounded-full bg-sky-50 px-2.5 py-1 text-[0.82rem] font-extrabold tracking-[0.04em] text-sky-700">
                {department.code}
              </span>
              <strong className="text-lg text-slate-900">{department.name}</strong>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

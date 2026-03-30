import Link from "next/link";

const navItems = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/spec", label: "Spec" },
  { href: "/plan", label: "Plan" },
  { href: "/runs", label: "Runs" },
  { href: "/rescue", label: "Rescue" },
  { href: "/editor", label: "Editor" },
];

export function ControlShell({
  title,
  description,
  activePath,
  children,
}: {
  title: string;
  description: string;
  activePath: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-screen px-6 py-10 text-slate-100">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 rounded-[32px] border border-white/10 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/20 backdrop-blur">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.3em] text-cyan-400">Control Plane</p>
              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-white md:text-5xl">
                {title}
              </h1>
              <p className="mt-4 max-w-3xl text-base text-slate-300 md:text-lg">
                {description}
              </p>
            </div>
            <Link
              className="rounded-full border border-white/15 px-5 py-3 text-sm text-slate-100 transition hover:border-white/30"
              href="/"
            >
              Home
            </Link>
          </div>

          <nav className="mt-6 flex flex-wrap gap-3">
            {navItems.map((item) => {
              const isActive = item.href === activePath;
              return (
                <Link
                  key={item.href}
                  className={`rounded-full px-4 py-2 text-sm transition ${
                    isActive
                      ? "bg-cyan-400 text-slate-950"
                      : "border border-white/10 bg-slate-900/70 text-slate-200 hover:border-white/20"
                  }`}
                  href={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {children}
      </div>
    </main>
  );
}

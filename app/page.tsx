import Generador from "./generador";

export default function Home() {
  return (
    <>
      <header className="bg-[var(--brand)] text-white">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-4 sm:px-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/mail/default/logo-header.png" alt="Universidad El Bosque · Educación Continuada" className="h-8 w-auto" />
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide opacity-60">Centro de Diseño · Educación Continuada</p>
          <h1 className="mt-1 text-2xl font-bold">Generador de mailing</h1>
          <p className="mt-1 max-w-2xl text-sm opacity-75">
            Elige la plantilla, pega el enlace del programa y el correo se arma automáticamente. Puedes editar los datos
            antes de descargar.
          </p>
        </div>
        <Generador />
      </main>
    </>
  );
}

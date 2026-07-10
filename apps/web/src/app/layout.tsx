import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finanzas + Gastos Compartidos",
  description: "Control de finanzas personales y gastos compartidos.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es-AR" className="dark">
      <body>{children}</body>
    </html>
  );
}

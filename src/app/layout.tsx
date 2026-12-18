import type { Metadata, Viewport } from "next";
import { Fraunces, Inter } from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  style: ["normal", "italic"],
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Raíces — La historia de tu familia, en un solo lugar",
    template: "%s · Raíces",
  },
  description:
    "Raíces es un espacio privado para que las familias compartan su presente, conserven su pasado y transmitan su historia a las próximas generaciones. Cada persona decide cómo quiere formar parte.",
  applicationName: "Raíces",
};

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-dvh bg-cream font-sans text-ink">
        {children}
        <Toaster
          position="top-center"
          toastOptions={{
            className:
              "!rounded-2xl !border !border-line !bg-white !text-ink !shadow-lift !font-sans !text-sm",
          }}
        />
      </body>
    </html>
  );
}

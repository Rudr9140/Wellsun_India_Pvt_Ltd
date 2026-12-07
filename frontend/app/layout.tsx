import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Wellsun India Pvt. Ltd. | Quality Medicines & B2B Pharma Partnerships",
    template: "%s | Wellsun India Pvt. Ltd.",
  },
  description:
    "WHO-GMP & ISO 9001:2015 certified pharmaceutical formulations. Explore our therapeutic catalog, request wholesale quotes, or apply for exclusive district agency partnerships.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${inter.variable} ${jakarta.variable} h-full antialiased`}>
      <body suppressHydrationWarning className="min-h-full flex flex-col bg-white text-[#111827]">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import QueryProvider from "@/components/providers/QueryProvider";
import MaintenanceGuard from "@/components/providers/MaintenanceGuard";
import { Toaster } from "sonner";
import { I18nProvider } from "@/i18n/I18nProvider";
import { getServerLocale, getServerMessages } from "@/i18n/server";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export async function generateMetadata(): Promise<Metadata> {
  const { shell } = await getServerMessages();
  return {
    title: {
      default: shell.meta.title,
      template: shell.meta.titleTemplate,
    },
    description: shell.meta.description,
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
      ],
      shortcut: "/icon.svg",
      apple: "/icon.svg",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getServerLocale();

  return (
    <html lang={locale} className={`${inter.variable}`}>
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/icon.svg" />
      </head>
      <body className="antialiased">
        <I18nProvider initialLocale={locale}>
          <QueryProvider>
            <MaintenanceGuard>
              {children}
            </MaintenanceGuard>
            <Toaster richColors position="top-right" theme="dark" />
          </QueryProvider>
        </I18nProvider>
      </body>
    </html>
  );
}

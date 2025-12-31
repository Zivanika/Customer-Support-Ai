import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { ThemeProvider } from "next-themes";
import "./globals.css";
import Providers from "./providers";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TechStyle Co. Support",
  description: "AI-powered customer service assistant for orders, shipping, returns, and product inquiries",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html suppressHydrationWarning={true}>
      <head>
        <meta name="image" content="/login.png" />
        <meta name="whatsapp:image" content="/login.png" />
      </head>
      <body className={inter.className}>
        <Providers>
          <ThemeProvider
            attribute="class" 
            defaultTheme="system" 
            enableSystem
          >
            {children}
          </ThemeProvider>
        </Providers>
      </body>
    </html>
  );
}

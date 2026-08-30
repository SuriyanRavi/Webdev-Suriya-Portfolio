import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/context/ThemeContext";
import Nav from "@/components/Nav";
import Footer from "@/components/Footer";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import Script from "next/script";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  minimumScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL("https://suriya-webdev-portfolio.vercel.app"),
  title: {
    default: "Suriyan R | Frontend Developer",
    template: "%s | Suriyan R",
  },
  description: "Personal portfolio website of Suriyan R. Turning thoughts into beautiful web stories.",
  applicationName: "Suriyan R Portfolio",
  keywords: [
    "frontend developer",
    "portfolio",
    "Next.js developer",
    "web developer",
    "Suriyan R",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "Suriyan R | Frontend Developer",
    description: "Personal portfolio website of Suriyan R. Turning thoughts into beautiful web stories.",
    url: "https://suriya-webdev-portfolio.vercel.app",
    siteName: "Suriyan R Portfolio",
    type: "website",
  },
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  return (
    <html
      lang="en"
      className={cn("h-full antialiased", "font-sans", geist.variable)}
    >
      <head>
        <meta
          name="google-site-verification"
          content="RkT75mLzMYouTmY7TgGtHRsuCsEVqgS83_IOdgM2vec"
        />
      </head>
      <body className="min-h-full flex flex-col bg-bg-canvas text-text-primary">
        {measurementId ? (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){window.dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', '${measurementId}');
              `}
            </Script>
          </>
        ) : null}

        <ThemeProvider>
          <Nav />
          <main className="flex-grow flex flex-col">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}

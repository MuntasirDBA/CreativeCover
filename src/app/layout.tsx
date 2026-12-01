import type { Metadata, Viewport } from "next";
import {
  EB_Garamond,
  Inter,
  Merriweather,
  Noto_Serif_Bengali,
  Playfair_Display,
  Poppins,
  Roboto,
} from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const ebGaramond = EB_Garamond({
  variable: "--font-eb-garamond",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const merriweather = Merriweather({
  variable: "--font-merriweather",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const roboto = Roboto({
  variable: "--font-roboto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

const notoBengali = Noto_Serif_Bengali({
  variable: "--font-noto-bengali",
  subsets: ["bengali", "latin"],
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "Creative Cover (by Memes Dept. of BAUST)",
  description:
    "Creative Cover by Memes Dept. of BAUST — mobile-first, offline-ready A4 vector assignment & lab report cover page generator with PDF merger.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/brand-logo.jpg",
    apple: "/brand-logo.jpg",
  },
  openGraph: {
    title: "Creative Cover (by Memes Dept. of BAUST)",
    description:
      "Create crisp A4 vector assignment & lab report cover pages on the go.",
    images: ["/brand-logo.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#14532d",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${ebGaramond.variable} ${merriweather.variable} ${playfair.variable} ${roboto.variable} ${poppins.variable} ${notoBengali.variable} h-full antialiased`}
    >
      <body suppressHydrationWarning className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}

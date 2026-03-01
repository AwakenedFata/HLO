import "@/styles/main.css";
import { Providers } from "./providers";
import "bootstrap/dist/css/bootstrap.min.css";
import "animate.css";
import "aos/dist/aos.css";
import TurnstileGate from "@/components/TurnstileGate";

export const metadata = {
  metadataBase: new URL('https://hoklampung.com'),
  title: "HOK Lampung Official",
  description:
    "HOK Lampung Official adalah website resmi dari komunitas Honor of Kings Lampung. Event, turnamen, dan info komunitas.",
  icons: {
    icon: [
      { url: '/faviconhok.png' },
    ],
    apple: [
      { url: '/logosearch.png' }, 
    ],
  },
  openGraph: {
    title: "HOK Lampung Official",
    description: "HOK Lampung Official adalah website resmi dari komunitas Honor of Kings Lampung. Event, turnamen, dan info komunitas.",
    url: "https://hoklampung.com",
    siteName: "HOK Lampung Official",
    images: [
      {
        url: 'https://hoklampung.com/logosearch.png',
        width: 834,
        height: 834,
        alt: 'HOK Lampung Logo',
      },
    ],
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: "HOK Lampung Official",
    description: "HOK Lampung Official adalah website resmi dari komunitas Honor of Kings Lampung. Event, turnamen, dan info komunitas.",
    images: ['https://hoklampung.com/logosearch.png'],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        {/* Manual fallback for generic favicon */}
        <link rel="icon" href="/faviconhok.png" sizes="any" />
        <link
          href="https://fonts.googleapis.com/css2?family=Overpass:wght@700&display=swap"
          rel="stylesheet"
        />

        {/* Schema Organization */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "HOK Lampung",
              url: "https://hoklampung.com",
              logo: "https://hoklampung.com/logosearch.png",
              sameAs: ["https://www.instagram.com/hoklampung.official"],
            }),
          }}
        />
      </head>

      <body>
        <TurnstileGate>
          <Providers>{children}</Providers>
        </TurnstileGate>
      </body>
    </html>
  );
}

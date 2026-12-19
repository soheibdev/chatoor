import type { Metadata } from "next";
import { Suspense } from "react";
import Landing from "@/components/landing/Landing";

const SITE_URL = "https://chatoor.gdgc-univ-batna2.dz";
const PAGE_TITLE = "CHATOOOOOR · GDGC Batna 2 Student Challenge & CTF Platform";
const PAGE_DESCRIPTION =
  "CHATOOOOOR is the official student challenge and gamification platform by GDGC University of Batna 2 in Algeria. Practice programming, problem solving, cybersecurity CTF, AI/ML, development, and UI/UX design.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "CHATOOOOOR",
    "CHATOOOR",
    "GDGC Batna 2",
    "GDGC University of Batna 2",
    "Student Challenge Platform Algeria",
    "Programming Challenges",
    "Cybersecurity Challenges",
    "CTF Learning Platform",
    "Student Developer Community",
    "AI ML Challenges",
  ],
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${SITE_URL}/`,
    siteName: "CHATOOOOOR · GDGC Batna 2",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [
      {
        url: "/assets/makers-bg.jpg",
        alt: "CHATOOOOOR — GDGC University of Batna 2 Student Challenge Platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: ["/assets/makers-bg.jpg"],
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Google Developer Groups on Campus – University of Batna 2",
      alternateName: "GDGC Batna 2",
      url: "https://www.gdgc-univ-batna2.dz/",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/assets/gdgc-logo.png`,
      },
      sameAs: [
        "https://www.instagram.com/gdgc.batna/",
        "https://www.linkedin.com/company/gdscbatna2",
        "https://www.tiktok.com/@gdgc.batna",
        "https://web.facebook.com/GDGC.Batna",
        "https://discord.gg/43ca3PNSa",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "CHATOOOOOR",
      url: `${SITE_URL}/`,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "CHATOOOOOR",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      url: `${SITE_URL}/`,
      description: PAGE_DESCRIPTION,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <Suspense fallback={<main style={{ minHeight: "100vh" }} />}>
        <Landing />
      </Suspense>
    </>
  );
}

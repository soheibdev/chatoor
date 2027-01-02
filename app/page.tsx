import type { Metadata } from "next";
import { Suspense } from "react";
import Landing from "@/components/landing/Landing";

const SITE_URL = "https://chatoor.gdgc-univ-batna2.dz";
const PAGE_TITLE = "Chatoor | GDGC University of Batna 2 — Developer Challenges";
const PAGE_DESCRIPTION =
  "Chatoor (CHATOOOOOR) is the student developer challenge and gamification platform by GDGC University of Batna 2, Algeria. Practice programming, AI/ML, cybersecurity CTF, web development, UI/UX, and design.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  keywords: [
    "Chatoor",
    "Chatoor platform",
    "Chatoor GDGC",
    "CHATOOOOOR",
    "GDGC",
    "GDGC Batna 2",
    "GDGC University of Batna 2",
    "Google Developer Groups on Campus Batna 2",
    "GDGC Algeria",
    "University of Batna 2",
    "Université Batna 2",
    "جامعة باتنة 2",
    "GDGC Université Batna 2",
    "Student developer community Batna 2",
    "Programming Challenges Algeria",
    "Cybersecurity CTF Learning Platform",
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
    siteName: "Chatoor · GDGC University of Batna 2",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [
      {
        url: "/assets/makers-bg.jpg",
        width: 1672,
        height: 941,
        alt: "Chatoor — GDGC University of Batna 2 Developer Challenge Platform",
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
      "@type": "CollegeOrUniversity",
      "@id": `${SITE_URL}/#university`,
      name: "University of Batna 2",
      alternateName: ["Université Batna 2", "جامعة باتنة 2", "Univ. Batna 2"],
      url: "https://www.univ-batna2.dz/",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Batna",
        addressCountry: "DZ",
      },
    },
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: "Google Developer Groups on Campus – University of Batna 2",
      alternateName: [
        "GDGC Batna 2",
        "GDGC University of Batna 2",
        "GDGC Université Batna 2",
        "Google Developer Groups on Campus Batna 2",
        "GDGC Algeria",
      ],
      description:
        "Student developer community at the University of Batna 2 (Université Batna 2 · جامعة باتنة 2), Algeria, hosting workshops, hackathons, and the Chatoor developer challenge platform.",
      url: "https://www.gdgc-univ-batna2.dz/",
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/assets/gdgc-logo.png`,
        width: 600,
        height: 917,
      },
      memberOf: { "@id": `${SITE_URL}/#university` },
      areaServed: {
        "@type": "Country",
        name: "Algeria",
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
      name: "Chatoor",
      alternateName: ["CHATOOOOOR", "Chatoor Platform", "Chatoor GDGC"],
      url: `${SITE_URL}/`,
      inLanguage: "en",
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      url: `${SITE_URL}/`,
      name: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      inLanguage: "en",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      about: [{ "@id": `${SITE_URL}/#software` }, { "@id": `${SITE_URL}/#organization` }],
      primaryImageOfPage: {
        "@type": "ImageObject",
        url: `${SITE_URL}/assets/makers-bg.jpg`,
        width: 1672,
        height: 941,
      },
      breadcrumb: { "@id": `${SITE_URL}/#breadcrumb` },
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${SITE_URL}/#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "Chatoor",
          item: `${SITE_URL}/`,
        },
      ],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE_URL}/#software`,
      name: "Chatoor",
      alternateName: ["CHATOOOOOR", "Chatoor GDGC"],
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web",
      isAccessibleForFree: true,
      url: `${SITE_URL}/`,
      description: PAGE_DESCRIPTION,
      featureList: [
        "Problem Solving Challenges",
        "Cybersecurity CTF Challenges",
        "AI / ML Challenges",
        "Web Development Challenges",
        "UI/UX Design Challenges",
        "Graphic Design Challenges",
        "Social Media Challenges",
        "Live Gamified Leaderboard",
      ],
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

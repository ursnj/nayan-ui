import JsonLd from "@/components/helpers/JsonLd";
import { SITE_URL, VIDEO_EDITOR_NAME, buildBreadcrumbSchema, buildPageMetadata, platformPageTitle } from "@/services/seo";
import VideoEditor from "@/components/video-editor/NayanVideoEditor";
import { FAQS, STEPS } from "@/components/video-editor/content";
import { tagsForReference } from "@/services/ui/reference-tags";
export const metadata = buildPageMetadata({
  title: platformPageTitle(VIDEO_EDITOR_NAME, "the Web"),
  description:
    "Edit video free in your browser. Multi-track timeline, green screen, colour grading, transitions and titles. Exports MP4 up to 4K. Nothing is uploaded — no account, no watermark.",
  path: "/video-editor",
  keywords: [
    "free online video editor, video editor no upload, video editor no watermark, offline video editor, reels editor, shorts editor, tiktok video editor, open source video editor",
    ...tagsForReference("/video-editor").map(({ text }) => text)
  ].join(", "),
  ogType: "website",
});

const PAGE_URL = `${SITE_URL}/video-editor`;

const schemas = [
  buildBreadcrumbSchema([
    { name: "Home", url: SITE_URL },
    { name: VIDEO_EDITOR_NAME, url: PAGE_URL },
  ]),
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${PAGE_URL}#software`,
    name: "Nayan Video Editor",
    // The name it shipped under, kept so searches for it still land here.
    alternateName: ["Nayan Editor", "Nayan UI Free Online Nayan Video Editor"],
    applicationCategory: "MultimediaApplication",
    applicationSubCategory: "Nayan Video Editor",
    operatingSystem: "Web Browser",
    browserRequirements:
      "Requires WebCodecs and a window at least 1024px wide. Chrome/Edge 94+, Safari 16.4+.",
    description:
      "A free, full-featured video editor that runs entirely in the browser. Multi-track timeline, green screen, 15 colour looks, 18 transitions, titles and MP4 export up to 4K. No upload, no account, no watermark.",
    url: PAGE_URL,
    installUrl: `${SITE_URL}/video-editor/start`,
    softwareVersion: "1.0",
    datePublished: "2025-09-01",
    isAccessibleForFree: true,
    license: "https://opensource.org/licenses/MIT",
    permissions: "None. No network access, no account and no file upload.",
    author: { "@type": "Organization", name: "Nayan UI", url: SITE_URL },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    },
    featureList: [
      "Multi-track video and audio timeline",
      "Trim, split, ripple delete and snapping",
      "Green screen / chroma key with spill removal",
      "15 colour looks plus a full manual grade",
      "18 transitions",
      "Titles and captions with entrance animations",
      "Projects up to 4K 3840x2160 at 23.976-60 fps",
      "Export to MP4, MOV, MKV, WebM, M4A, WAV and OGG",
      "Projects save to one file with the media inside",
      "Runs fully offline in the browser — nothing is uploaded",
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to edit a video in your browser",
    description:
      "Four steps from a folder of clips to a finished file, with no account and no upload.",
    totalTime: "PT15M",
    estimatedCost: { "@type": "MonetaryAmount", currency: "USD", value: "0" },
    tool: [{ "@type": "HowToTool", name: "A browser with WebCodecs support" }],
    step: STEPS.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.title,
      text: step.body,
      url: `${PAGE_URL}#how-it-works`,
    })),
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.q,
      acceptedAnswer: { "@type": "Answer", text: faq.a },
    })),
  },
];

export default function VideoEditorPage() {
  return (
    <>
      <JsonLd data={schemas} />
      <VideoEditor />
    </>
  );
}

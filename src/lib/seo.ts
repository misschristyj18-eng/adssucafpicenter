const SITE = "ADSSU CAFPI Business Center";
export const seo = (title: string, description: string) => ({
  meta: [
    { title: `${title} | ${SITE}` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} | ${SITE}` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});

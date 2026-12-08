import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Risknote Trading Journal",
    short_name: "Risknote",
    description: "A focused visual trading journal.",
    start_url: "/journal",
    display: "standalone",
    background_color: "#090b0f",
    theme_color: "#090b0f",
    orientation: "portrait-primary",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "any",
        type: "image/x-icon",
      },
    ],
  };
}

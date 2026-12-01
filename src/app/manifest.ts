import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Creative Cover (by Memes Dept. of BAUST)",
    short_name: "Creative Cover",
    description:
      "Create crisp A4 vector assignment & lab report cover pages offline on the go — by Memes Dept. of BAUST.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f5f5",
    theme_color: "#14532d",
    icons: [
      {
        src: "/brand-logo.jpg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}

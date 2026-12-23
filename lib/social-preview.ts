export const socialImage = {
  url: "https://astraadottech.vercel.app/assets/social/astraa-web.png",
  type: "image/png",
  width: 1200,
  height: 630,
  alt: "Astraa — Free browser tools & games, with a pixel-art calculator and terminal.",
};

export const twitterCard = {
  card: "summary_large_image" as const,
  images: [socialImage],
};

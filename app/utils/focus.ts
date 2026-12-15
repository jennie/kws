// Face positions for concert photos, as "x% y%" of the original image. In the
// sketches this is a fixed map read off the current photos; in production it
// would be an optional field on each image in Studio, so Katherine can set it
// when she uploads a photo. Images without one fall back to the centre.
export const IMAGE_FOCUS: Record<string, string> = {
  "/images/artists/DSC-4900-2.jpg": "54% 21%",
  "/images/artists/Moisan-Perrier-cropped.jpg": "52% 33%",
  "/images/artists/amanda-cordner.jpg": "37% 20%",
  "/images/artists/andrei-feher.jpg": "54% 21%",
  "/images/artists/angelo-moretti.jpg": "61% 33%",
  "/images/artists/cosette-justo-valdes.jpg": "57% 45%",
  "/images/artists/david-fallis.jpg": "40% 40%",
  "/images/artists/elena-howard-scott.jpg": "41% 26%",
  "/images/artists/erika-raum.jpg": "39% 26%",
  "/images/artists/evan-mitchell.jpg": "42% 24%",
  "/images/artists/james-sommerville.jpg": "56% 28%",
  "/images/artists/lea-moisan-perrier.jpg": "52% 20%",
  "/images/artists/martin-macdonald.jpg": "62% 43%",
  "/images/artists/monica-chen.jpg": "50% 32%",
  "/images/artists/naomi-woo.jpg": "51% 26%",
  "/images/artists/rachel-krehm.jpg": "37% 20%",
  "/images/artists/suzie-leblanc.jpg": "33% 25%",
  "/images/artists/tom-allen.jpg": "49% 25%",
};

export function imageFocus(src?: string) {
  return src ? IMAGE_FOCUS[src] : undefined;
}

// object-position that puts the focus point as close to the middle of the
// frame as the crop allows. Plain "x% y%" would line the point up with the
// same fraction of the frame, which leaves a face near the top edge.
export function centredPosition(focus: string, imgW: number, imgH: number, boxW: number, boxH: number) {
  const [fx, fy] = focus.split(/\s+/).map((v) => parseFloat(v) / 100) as [number, number];
  const scale = Math.max(boxW / imgW, boxH / imgH);
  const sw = imgW * scale;
  const sh = imgH * scale;
  const axis = (f: number, s: number, b: number) =>
    s - b < 1 ? 50 : Math.min(100, Math.max(0, ((f * s - b / 2) / (s - b)) * 100));
  return `${axis(fx, sw, boxW).toFixed(1)}% ${axis(fy, sh, boxH).toFixed(1)}%`;
}

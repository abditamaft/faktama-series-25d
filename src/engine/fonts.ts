import { loadFont as loadPlusJakartaSans } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadPlayfairDisplay } from "@remotion/google-fonts/PlayfairDisplay";

const plusJakarta = loadPlusJakartaSans("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

const inter = loadInter("normal", {
  weights: ["300", "400", "500", "700"],
  subsets: ["latin"],
});

const playfairNormal = loadPlayfairDisplay("normal", {
  weights: ["700"],
  subsets: ["latin"],
});

const playfairItalic = loadPlayfairDisplay("italic", {
  weights: ["600", "700"],
  subsets: ["latin"],
});

export const FONT_SANS = `${plusJakarta.fontFamily}, ${inter.fontFamily}, system-ui, sans-serif`;
export const FONT_SANS_THIN = `${inter.fontFamily}, ${plusJakarta.fontFamily}, system-ui, sans-serif`;
export const FONT_SERIF = `${playfairNormal.fontFamily}, Georgia, serif`;
export const FONT_SERIF_ITALIC = `${playfairItalic.fontFamily}, Georgia, serif`;

import { Config } from "@remotion/cli/config";

Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// WebGL renderer optimized for Windows + RTX 3050 4GB (fallback: "swangle")
Config.setChromiumOpenGlRenderer("angle");

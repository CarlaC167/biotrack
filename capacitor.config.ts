import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "ec.edu.yachaytech.biotrack",
  appName: "BioTrack",
  webDir: "dist",
  android: { allowMixedContent: false },
};

export default config;

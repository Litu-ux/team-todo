import type { CapacitorConfig } from "@capacitor/cli";

/**
 * Android wrapper. `npm run android:sync` builds the static demo into `out/` and copies it
 * into the native project; GitHub Actions builds the APK (.github/workflows/android.yml).
 */
const config: CapacitorConfig = {
  appId: "com.mutaherhossain.teamtodo",
  appName: "Team To-Do",
  webDir: "out",
  backgroundColor: "#f7f7f8",
  server: {
    androidScheme: "https",
  },
  android: {
    allowMixedContent: false,
  },
  plugins: {
    SystemBars: {
      style: "DEFAULT",
    },
  },
};

export default config;

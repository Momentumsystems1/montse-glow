import { useState } from "react";
import { Image, type ImageProps } from "expo-image";

// Uses a real salon photograph when reachable. If that remote file is missing,
// shows the bundled official brand artwork rather than a broken image.
export function CenterPhoto({ uri, fallback = "splash", ...props }: Omit<ImageProps, "source"> & { uri: string; fallback?: "splash" | "icon" }) {
  const [unavailable, setUnavailable] = useState(false);
  return (
    <Image
      {...props}
      source={unavailable
        ? (fallback === "icon" ? require("../../assets/images/icon.png") : require("../../assets/images/splash-image.png"))
        : { uri }}
      onError={() => setUnavailable(true)}
    />
  );
}

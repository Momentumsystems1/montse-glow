import { ComponentProps, useEffect, useState } from "react";
import { Platform } from "react-native";
import { Image } from "expo-image";
import { API, getToken } from "@/src/api";
import { Body } from "@/src/components/ui";

export function PrivatePhoto({ id, testID, style }: { id: string; testID: string; style?: ComponentProps<typeof Image>["style"] }) {
  const [source, setSource] = useState<{ uri: string; headers?: Record<string, string> } | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true; let objectUrl: string | null = null;
    setSource(null); setError(false);
    void (async () => {
      try {
        const headers = { Authorization: `Bearer ${await getToken()}` }; const uri = `${API}/skin/captures/${id}/photo`;
        if (Platform.OS === "web") {
          const res = await fetch(uri, { headers, cache: "no-store" }); if (!res.ok) throw new Error("private photo");
          const blob = await res.blob(); if (!active) return;
          objectUrl = URL.createObjectURL(blob); setSource({ uri: objectUrl });
        } else if (active) setSource({ uri, headers });
      } catch { if (active) setError(true); }
    })();
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id]);
  return error ? <Body testID={`${testID}-error`} size={12}>Foto no disponible o acceso retirado.</Body> : source ? <Image testID={testID} source={source} cachePolicy="none" contentFit="contain" style={style} onError={() => setError(true)} /> : <Body testID={`${testID}-loading`} size={12} muted>Cargando foto privada…</Body>;
}
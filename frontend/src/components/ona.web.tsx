import React, { useMemo } from "react";
import { Pressable, View } from "react-native";
import { makeOrbHtml, OnaState } from "@/src/components/ona-orb-html";
export type { OnaState } from "@/src/components/ona-orb-html";

// React Native Web renders the same original animation inside an inert iframe.
// No external media or scripts are loaded; the surface remains fully clickable.
export const pointer = { x: 0, y: 0 };
export function trackPointer(x: number, y: number) { pointer.x = x; pointer.y = y; }
type Props = { size?: number; onPress?: () => void; testID?: string; state?: OnaState };

export function OnaMascot({size=44,onPress,testID="ona-mascot",state="idle"}:Props) {
  const html = useMemo(()=>makeOrbHtml(state),[state]);
  const visual = React.createElement("iframe", {
    srcDoc: html,
    title: "Ona, esfera de luz",
    "aria-hidden": true,
    tabIndex: -1,
    scrolling: "no",
    style: { display:"block", width:size, height:size, background:"transparent", border:"none", pointerEvents:"none" }
  });
  return onPress ? (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel="Abrir Ona" onPress={onPress} style={{width:size,height:size}}>
      {visual}
    </Pressable>
  ) : (
    <View testID={testID} style={{width:size,height:size}}>{visual}</View>
  );
}

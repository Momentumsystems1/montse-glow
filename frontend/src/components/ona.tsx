import { useMemo } from "react";
import { Platform, Pressable, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { WebView } from "react-native-webview";
import * as Haptics from "expo-haptics";
import { makeMutable } from "react-native-reanimated";

// Ona is an original living-light object: no face, no character, no separate sprites.
// This visual runs locally in WebView (no remote service or network requests).
export const pointer = { x: makeMutable(-1), y: makeMutable(-1) };
export const trackPointer = (x: number, y: number) => {
  pointer.x.value = x;
  pointer.y.value = y;
};
import { makeOrbHtml, OnaState } from "@/src/components/ona-orb-html";
export type { OnaState } from "@/src/components/ona-orb-html";
type Props = { size?: number; onPress?: () => void; testID?: string; state?: OnaState };


export function OnaMascot({size=44,onPress,testID="ona-mascot",state="idle"}:Props) {
  const html = useMemo(()=>makeOrbHtml(state),[state]);
  const activate = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(()=>{});
    onPress?.();
  };
  const display = size >= 60 && Platform.OS !== "web" ? (
    <WebView
      testID={testID+"-visual"}
      source={{html}}
      originWhitelist={["about:blank"]}
      javaScriptEnabled={false}
      scrollEnabled={false}
      pointerEvents="none"
      style={{width:size,height:size,backgroundColor:"transparent"}}
      containerStyle={{backgroundColor:"transparent"}}
      androidLayerType="hardware"
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      accessibilityLabel="Esfera luminosa de Ona"
    />
  ) : (
    <View style={{width:size,height:size,alignItems:"center",justifyContent:"center"}}>
      <LinearGradient colors={["#fff4d0","#edaf59","#7c3c22","#e9ac60"]} style={{width:size*.82,height:size*.82,borderRadius:size*.41,borderWidth:1,borderColor:"#ffe0a2"}} />
      <View style={{position:"absolute",width:size*.25,height:size*.25,borderRadius:size*.13,backgroundColor:"#fff4d8",opacity:.76}}/>
    </View>
  );
  return onPress ? (
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel="Hablar con Ona" onPress={activate} hitSlop={8} style={{width:size,height:size}}>
      {display}
    </Pressable>
  ) : (
    <View testID={testID} style={{width:size,height:size}}>{display}</View>
  );
}

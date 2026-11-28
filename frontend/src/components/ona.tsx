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
export type OnaState = "idle" | "listening" | "thinking" | "speaking";
type Props = { size?: number; onPress?: () => void; testID?: string; state?: OnaState };

const mesh = [
  "48,15 72,26 85,48 76,75 51,88 25,76 15,52 26,27 48,15",
  "48,15 50,45 72,26 85,48 50,45 76,75 51,88 50,45 25,76 15,52 50,45 26,27 48,15",
  "26,27 72,26 76,75 25,76 26,27"
];

function makeOrbHtml(state: OnaState) {
  const speed = state === "listening" ? "2.6s" : state === "thinking" ? "3.2s" : state === "speaking" ? "1.8s" : "5.4s";
  const intensity = state === "idle" ? 0.76 : state === "thinking" ? 0.89 : 1;
  return `<!doctype html><html lang="es"><head><meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"><style>
    *{box-sizing:border-box}html,body{height:100%;margin:0;background:transparent;overflow:hidden}
    .stage{position:relative;width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;isolation:isolate;opacity:${intensity}}
    .aura{position:absolute;width:90%;height:90%;border-radius:50%;background:radial-gradient(circle,rgba(251,187,86,.48) 0%,rgba(244,164,74,.21) 37%,transparent 73%);filter:blur(8px);animation:breathe ${speed} ease-in-out infinite alternate}
    .orb{position:relative;width:75%;height:75%;border-radius:50%;overflow:hidden;
       background:radial-gradient(ellipse at 48% 45%,#fff8df 0%,#ffe39a 6%,#eda750 13%,#a9602a 34%,#723a1d 56%,#d89a48 81%,#ffedab 100%);
       box-shadow:inset 0 0 2px 2px #fff3cc,inset -7px -10px 24px rgba(67,23,10,.64),inset 5px 5px 17px rgba(255,235,163,.81),0 0 13px rgba(249,183,91,.83);
       animation:breathe ${speed} ease-in-out infinite alternate}
    .liquid{position:absolute;inset:-25%;border-radius:48%;mix-blend-mode:screen;opacity:.73;
       background:conic-gradient(from 25deg at 52% 47%,transparent 0deg,rgba(255,233,165,.85) 48deg,transparent 111deg,rgba(255,252,226,.63) 165deg,transparent 243deg,rgba(244,157,58,.65) 293deg,transparent 360deg);
       animation:spin 14s linear infinite}
    .liquid.two{animation:spinReverse 19s linear infinite;opacity:.56;transform:scale(.75)}
    .star{position:absolute;left:15%;top:15%;width:70%;height:70%;border-radius:50%;
       background:radial-gradient(circle at 50% 50%,rgba(255,255,255,1) 0%,rgba(255,253,217,.94) 7%,rgba(255,218,122,.53) 17%,transparent 55%);
       filter:blur(2px);animation:spark ${speed} ease-in-out infinite alternate}
    .mesh{position:absolute;inset:0;width:100%;height:100%;opacity:.21;mix-blend-mode:screen;animation:mesh 11s ease-in-out infinite alternate}
    .edge{position:absolute;inset:1.5%;border-radius:50%;border:1.1px solid rgba(255,246,203,.9);box-shadow:inset 0 0 10px rgba(255,250,222,.46)}
    .glint{position:absolute;width:27%;height:27%;left:13%;top:7%;border-radius:50%;background:radial-gradient(circle,#fff 0%,rgba(255,251,205,.8) 12%,transparent 65%);filter:blur(1px)}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
    @keyframes spinReverse{from{transform:rotate(0deg)}to{transform:rotate(-360deg)}}
    @keyframes breathe{from{transform:scale(.965);opacity:.86}to{transform:scale(1.035);opacity:1}}
    @keyframes spark{from{opacity:.55;transform:translate(-5%,3%)}to{opacity:1;transform:translate(5%,-3%)}}
    @keyframes mesh{from{opacity:.14;transform:rotate(-4deg)}to{opacity:.31;transform:rotate(4deg)}}
    @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important}}
  </style></head><body><div class="stage"><div class="aura"></div><div class="orb">
  <div class="liquid"></div><div class="liquid two"></div><div class="star"></div>
  <svg class="mesh" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#fff1bc" stroke-width=".34">${mesh.map(p=>`<polyline points="${p}"/>`).join("")}</g></svg>
  <div class="edge"></div><div class="glint"></div></div></div></body></html>`;
}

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

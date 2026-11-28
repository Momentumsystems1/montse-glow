import React from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

/**
 * Original illustrated skin-detail panels: neutral close-up texture, not model portraits.
 * These are explanatory visual references, not diagnostic photographs.
 */
export function SkinTexture({ kind }: { kind: "normal" | "seca" | "grasa" | "mixta" }) {
  const skins = {
    normal: ["#D8A48B", "#F2CEAF", "#D7A78C"] as const,
    seca: ["#D9A48C", "#F1CDB4", "#D6A28D"] as const,
    grasa: ["#CA9277", "#F4C4A0", "#D49B77"] as const,
    mixta: ["#D8A78D", "#EFC3A5", "#C88D72"] as const,
  };
  const pores = Array.from({ length: 60 }, (_, i) => {
    const col = i % 10, row = Math.floor(i / 10);
    const x = 7 + col * 9.5 + Math.sin(i * 2.71) * 2.3;
    const y = 12 + row * 15 + Math.cos(i * 3.13) * 3;
    const oily = kind === "grasa" || (kind === "mixta" && x > 45);
    return { left: `${x}%` as const, top: `${y}%` as const, size: oily ? 2.5 + (i % 3) : 1 + (i % 2), alpha: oily ? 0.27 : 0.11 };
  });
  return (
    <View style={styles.root} accessibilityLabel={`Ilustración de textura de piel ${kind}`}>
      <LinearGradient style={StyleSheet.absoluteFill} colors={skins[kind]} start={{x:0,y:0}} end={{x:1,y:1}} />
      <View style={styles.diffuse} />
      {pores.map((p,i) => <View key={i} style={{ position:"absolute",left:p.left,top:p.top,width:p.size,height:p.size,borderRadius:p.size/2,backgroundColor:"#754632",opacity:p.alpha }} />)}
      {kind === "normal" ? <LinearGradient colors={["rgba(255,244,218,.06)","rgba(255,247,226,.32)","rgba(255,231,211,.08)"]} style={StyleSheet.absoluteFill} start={{x:0,y:0}} end={{x:1,y:0.6}} /> : null}
      {kind === "seca" ? <>
        {Array.from({length:13},(_,i) => <View key={i} style={{
          position:"absolute",left:`${(i*17)%90+3}%`,top:`${(i*29)%80+7}%`,
          width:10+(i%4)*6,height:1,borderRadius:1,transform:[{rotate:`${i*31}deg`}],
          backgroundColor:"#FFF2DF",opacity:0.6
        }} />)}
        <View style={{position:"absolute",left:"14%",top:"52%",width:"45%",height:2,transform:[{rotate:"-22deg"}],backgroundColor:"#FFEBD6",opacity:0.65}}/>
      </> : null}
      {kind === "grasa" ? <LinearGradient colors={["rgba(255,244,221,.0)","rgba(255,250,230,.58)","rgba(255,235,201,.09)"]} style={StyleSheet.absoluteFill} start={{x:0.05,y:0.1}} end={{x:0.95,y:0.65}} /> : null}
      {kind === "mixta" ? <>
        <LinearGradient colors={["rgba(255,255,255,.0)","rgba(255,246,218,.48)"]} style={{position:"absolute",right:0,top:0,bottom:0,width:"56%"}} start={{x:0,y:0.5}} end={{x:1,y:0.3}}/>
        <View style={{position:"absolute",left:"49%",top:"12%",bottom:"12%",borderLeftWidth:1,borderColor:"rgba(255,250,230,.6)",borderStyle:"dashed"}}/>
      </> : null}
      <View style={styles.magnify}>
        <View style={styles.centerDot} />
      </View>
    </View>
  );
}
const styles=StyleSheet.create({
  root:{width:"100%",aspectRatio:1,overflow:"hidden",borderRadius:13,backgroundColor:"#EAC1A5"},
  diffuse:{position:"absolute",width:"80%",height:"85%",top:"6%",left:"10%",borderRadius:100,backgroundColor:"rgba(255,235,215,.12)"},
  magnify:{position:"absolute",right:12,bottom:12,width:28,height:28,borderRadius:14,borderWidth:1,borderColor:"rgba(255,250,235,.78)",alignItems:"center",justifyContent:"center",backgroundColor:"rgba(102,61,44,.12)"},
  centerDot:{width:8,height:8,borderRadius:4,borderColor:"rgba(255,251,242,.85)",borderWidth:1}
});
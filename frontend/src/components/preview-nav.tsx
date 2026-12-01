import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const links = [
 {label:"Portada",href:"/welcome"},
 {label:"Explorar",href:"/onboarding"},
 {label:"Mi piel",href:"/diagnostico"},
 {label:"Centro",href:"/reservar"},
 {label:"Tienda",href:"/(tabs)/tienda"}
] as const;
export function PreviewNav(){
 const router=useRouter(); const path=usePathname();const insets=useSafeAreaInsets();
 if(path==="/welcome") return null;
 return <View style={[s.root,{top:insets.top+8}]} pointerEvents="box-none" testID="demo-global-navigation">
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.list}>
   <Image source={require("../../assets/montse-v1/crystal-emblem.jpg")} style={s.emblem}/>
   {links.map(l=><Pressable key={l.label} accessibilityRole="button" testID={`demo-nav-${l.label}`} onPress={()=>router.replace(l.href as any)} style={[s.link,(path===l.href||path==="/(tabs)/tienda"&&l.label==="Tienda")&&s.active]}><Text style={s.text}>{l.label}</Text></Pressable>)}
  </ScrollView>
 </View>;
}
const s=StyleSheet.create({
 root:{position:"absolute",left:10,right:10,zIndex:1000,alignItems:"center"},
 list:{alignItems:"center",paddingHorizontal:6,paddingVertical:5,gap:5,backgroundColor:"rgba(34,20,24,.92)",borderRadius:24,borderWidth:1,borderColor:"rgba(246,203,135,.4)"},
 emblem:{width:28,height:28,borderRadius:14,marginRight:2},
 link:{paddingHorizontal:10,paddingVertical:9,borderRadius:18},
 active:{backgroundColor:"rgba(205,151,82,.35)"},
 text:{fontSize:11,fontWeight:"600",color:"#FFF3E6"}
});

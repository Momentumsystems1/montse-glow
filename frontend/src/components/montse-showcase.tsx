import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions, Platform } from "react-native";
import { Image } from "expo-image";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import Feather from "@/src/components/icon";
import { Body, PressableScale } from "@/src/components/ui";
import { ProductPhoto } from "@/src/components/shop/product-photo";
import { TEAM_PORTRAIT } from "@/src/brand-assets";
import { useApi } from "@/src/use-api";
import { Product, Staff } from "@/src/api";
import { getChosenStaff, setChosenStaff } from "@/src/chosen-staff";

// Las entradas de respaldo proceden de los mismos artículos destacados de la API.
const FEATURED_FALLBACK: Product[] = [
  { id: "cda1ea81-4974-49d8-a4f3-5deb78f3f3d6", name: "Sérum Luminosidad Vitamina C", category: "Facial", price: 39, size: "30 ml", tagline: "Ilumina y unifica el tono", description: "", image: "/api/media/prod-serum-c.jpg", featured: true, stock: 20, skin_types: [], active: true },
  { id: "e77d72f2-f823-4350-8cfd-294bc8664c14", name: "Crema Hidratante Hialurónica", category: "Facial", price: 34, size: "50 ml", tagline: "Hidratación profunda 24 h", description: "", image: "/api/media/prod-crema-hialuronica.jpg", featured: true, stock: 20, skin_types: [], active: true },
  { id: "987c592a-9e80-48b1-a0b0-18bc80d0ecd5", name: "Aceite Corporal Reafirmante", category: "Corporal", price: 31, size: "100 ml", tagline: "Tu ritual de bienestar", description: "", image: "/api/media/prod-aceite.jpg", featured: true, stock: 20, skin_types: [], active: true },
];
const STAFF_FALLBACK: Pick<Staff, "id" | "name" | "role">[] = [
  { id: "montse", name: "Montse", role: "Directora · experiencia y criterio" },
  { id: "raquel", name: "Raquel", role: "Especialista facial" },
  { id: "tamara", name: "Tamara", role: "Corporal y láser" },
];

function Glass({ children, style, testID }: { children: React.ReactNode; style?: any; testID?: string }) {
  return (
    <View testID={testID} style={[s.glass, style]}>
      <BlurView intensity={25} tint="light" style={StyleSheet.absoluteFill} pointerEvents="none" />
      <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0.47)", "rgba(255,255,255,0.12)", "rgba(255,255,255,0.27)"]} locations={[0,0.48,1]} style={StyleSheet.absoluteFill} />
      {children}
    </View>
  );
}

export function MontseShowcase({ context = "guest" }: { context?: "guest" | "home" }) {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const products = useApi<Product[]>("/products");
  const staff = useApi<Staff[]>("/staff");
  const [picked, setPicked] = useState(getChosenStaff() || "montse");
  const productWidth = width >= 820 ? 236 : width >= 520 ? 208 : Math.max(158, Math.min(182, width * 0.43));

  const recommended = useMemo(() => {
    const seen = new Set<string>();
    const available = Array.isArray(products.data) ? products.data : [];
    const live = available.filter(p => p.featured && p.active).filter(p => {
      const key = (p.image || p.name).split("/").pop() || p.name;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return live.length ? live.slice(0, 3) : FEATURED_FALLBACK;
  }, [products.data]);
  const professionals = Array.isArray(staff.data) && staff.data.length ? staff.data.slice(0, 3) : STAFF_FALLBACK;
  const chosen = professionals.find(p => p.id === picked) || professionals[0];
  const book = () => {
    const staffId = chosen?.id || "montse";
    setChosenStaff(staffId);
    router.push({ pathname: "/reservar", params: { staff: staffId } });
  };

  return <View style={s.wrap} testID={context + "-montse-crystal-showcase"}>
    <View style={[s.section,s.productSection]}>
      <LinearGradient colors={["#E3C19E","#F9E8D0","#EFE0CC","#D1A77C"]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <View style={s.shineTop} />
      <View style={s.sectionHead}>
        <View style={{ flex: 1, gap: 7 }}>
          <Body style={s.kicker}>01 / LA SELECCIÓN DE MONTSE</Body>
          <Body style={s.sectionTitle}>Recomendados por Montse</Body>
          <Body style={s.subtitle}>Tres propuestas para empezar tu ritual de cuidado.</Body>
        </View>
        <PressableScale testID={context + "-show-all-products"} label="Ver toda la colección" onPress={() => router.push("/tienda-publica")} style={s.actionArrow}>
          <Feather name="arrow-up-right" size={18} color="#573832" />
        </PressableScale>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.productRail} nestedScrollEnabled>
        {recommended.map((p,i) => <PressableScale key={p.id} testID={context + "-featured-" + i} label={"Ver " + p.name} onPress={() => router.push(`/producto/${p.id}`)} style={{ width: productWidth }}>
          <Glass style={s.productCard}>
            <View style={s.productPicture}>
              <ProductPhoto product={p} campaign testID={context + "-featured-photo-" + i} style={StyleSheet.absoluteFill} />
              <View style={s.picturePill}><Body style={s.picturePillText}>{p.category.toUpperCase()}</Body></View>
            </View>
            <View style={s.productText}>
              <Body style={s.productName} numberOfLines={2}>{p.name}</Body>
              <View style={s.productBottom}>
                <Body style={s.price}>{p.price.toFixed(2).replace(".", ",")} €</Body>
                <View style={s.productArrow}><Feather name="arrow-up-right" size={16} color="#4E3034" /></View>
              </View>
            </View>
          </Glass>
        </PressableScale>)}
      </ScrollView>
      <Body style={s.visualNote}>Imágenes conceptuales de presentación · Catálogo de demostración</Body>
    </View>

    <View style={[s.section,s.teamSection]}>
      <LinearGradient colors={["#F8E6E0","#F5D6C9","#E4BDBE","#F5E9DF"]} start={{x:0,y:0}} end={{x:1,y:1}} style={StyleSheet.absoluteFill}/>
      <View style={s.teamTitleWrap}>
        <Body style={s.kicker}>02 / EN BUENAS MANOS</Body>
        <Body style={s.sectionTitle}>Elige a tu profesional</Body>
        <Body style={s.subtitle}>La atención de siempre, ahora también desde tu móvil.</Body>
      </View>
      <Glass style={s.teamGlass} testID={context + "-team-glass"}>
        <View style={s.teamPhotoWrap}>
          <Image testID={context + "-team-photo"} source={{ uri: TEAM_PORTRAIT }} style={StyleSheet.absoluteFill} contentFit="cover" contentPosition="center" transition={350}/>
          <LinearGradient pointerEvents="none" colors={["rgba(255,255,255,0)","rgba(50,24,29,0.30)"]} style={StyleSheet.absoluteFill}/>
          <View style={s.teamPhotoCaption}><Body style={s.teamPhotoCaptionText}>Montse · Raquel · Tamara</Body></View>
        </View>
        <View style={s.teamChoices}>
          <Body style={s.pickTitle}>¿Con quién quieres tu cita?</Body>
          <View style={s.staffGroup}>
            {professionals.map(p=><PressableScale
              key={p.id}
              testID={context + "-choose-" + p.id}
              label={"Seleccionar " + p.name}
              selected={picked===p.id}
              onPress={()=>setPicked(p.id)}
              style={[s.staffButton,picked===p.id&&s.staffSelected]}>
                <Body style={[s.staffName,picked===p.id&&s.staffNameSelected]}>{p.name}</Body>
                {picked===p.id ? <Feather name="check-circle" size={14} color="#FFF4E5" /> : <Feather name="circle" size={13} color="#8C6770" />}
            </PressableScale>)}
          </View>
          <Body style={s.proRole}>{chosen?.role || "Profesional del centro"}</Body>
          <PressableScale testID={context + "-book-selected"} label={"Reservar cita con " + (chosen?.name || "Montse")} onPress={book} style={s.bookButton}>
            <Body style={s.bookText}>Pedir cita con {chosen?.name || "Montse"}</Body>
            <Feather name="arrow-right" size={19} color="#FFFFFF"/>
          </PressableScale>
          <Body style={s.confirmNote}>La cita queda pendiente hasta que el centro la aprueba.</Body>
        </View>
      </Glass>
    </View>
  </View>;
}

const s=StyleSheet.create({
 wrap:{width:"100%",maxWidth:1050,alignSelf:"center",paddingHorizontal:12,gap:16},
 section:{position:"relative",overflow:"hidden",borderRadius:23,paddingVertical:23,paddingHorizontal:17},
 productSection:{backgroundColor:"#EDD4B5"},
 teamSection:{backgroundColor:"#EAC6C1"},
 shineTop:{position:"absolute",top:0,left:"7%",right:"7%",height:1,backgroundColor:"rgba(255,255,255,.82)"},
 sectionHead:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:20},
 kicker:{fontSize:10,letterSpacing:2,color:"#805934",fontWeight:"700"},
 sectionTitle:{fontSize:28,lineHeight:34,fontWeight:"300",letterSpacing:-.75,color:"#49292C"},
 subtitle:{fontSize:12.5,lineHeight:19,color:"#795D57"},
 actionArrow:{width:39,height:39,alignItems:"center",justifyContent:"center",borderRadius:22,backgroundColor:"rgba(255,255,255,.62)",borderWidth:1,borderColor:"rgba(255,255,255,.87)"},
 productRail:{gap:12,paddingBottom:5,paddingRight:8},
 glass:{overflow:"hidden",borderRadius:17,borderWidth:1,borderColor:"rgba(255,255,255,.72)",backgroundColor:"rgba(255,255,255,.19)",boxShadow:"0 12px 30px rgba(80,50,45,.11)"},
 productCard:{padding:7,gap:4},
 productPicture:{position:"relative",overflow:"hidden",borderRadius:12,aspectRatio:0.91,backgroundColor:"#ECDCCB"},
 picturePill:{position:"absolute",bottom:9,left:8,paddingHorizontal:9,paddingVertical:5,borderRadius:15,backgroundColor:"rgba(255,255,255,.77)",borderWidth:1,borderColor:"rgba(255,255,255,.85)"},
 picturePillText:{color:"#705044",fontSize:9,fontWeight:"700",letterSpacing:1},
 productText:{paddingHorizontal:7,paddingTop:7,paddingBottom:5,gap:7},
 productName:{fontSize:13,lineHeight:18,color:"#442E2D",fontWeight:"600",minHeight:36},
 productBottom:{flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 price:{fontSize:15,color:"#4C3134",fontWeight:"700"},
 productArrow:{width:26,height:26,borderRadius:14,alignItems:"center",justifyContent:"center",backgroundColor:"rgba(255,255,255,.62)"},
 visualNote:{fontSize:10,color:"#846B59",marginTop:8,textAlign:"right"},
 teamTitleWrap:{gap:7,marginBottom:19},
 teamGlass:{padding:9,flexDirection:"column",gap:14},
 teamPhotoWrap:{width:"100%",aspectRatio:1.18,borderRadius:13,overflow:"hidden",backgroundColor:"#D3AE9F"},
 teamPhotoCaption:{position:"absolute",bottom:12,left:12,right:12,paddingHorizontal:11,paddingVertical:9,backgroundColor:"rgba(54,27,32,.54)",borderColor:"rgba(255,255,255,.31)",borderWidth:1,borderRadius:10},
 teamPhotoCaptionText:{fontSize:12,color:"#FFF6ED",letterSpacing:1,textAlign:"center"},
 teamChoices:{paddingHorizontal:5,paddingBottom:8,gap:11},
 pickTitle:{fontSize:17,fontWeight:"500",color:"#4B2D32"},
 staffGroup:{flexDirection:"row",gap:7},
 staffButton:{flex:1,minHeight:49,paddingHorizontal:8,borderRadius:11,borderWidth:1,borderColor:"rgba(255,255,255,.74)",backgroundColor:"rgba(255,255,255,.53)",flexDirection:"row",alignItems:"center",justifyContent:"space-between"},
 staffSelected:{backgroundColor:"#592B39",borderColor:"#754B4D"},
 staffName:{fontSize:12,fontWeight:"600",color:"#64454A"},
 staffNameSelected:{color:"#FFF7EC"},
 proRole:{color:"#7D5B5D",fontSize:12},
 bookButton:{backgroundColor:"#4F2635",borderRadius:12,paddingHorizontal:19,minHeight:55,flexDirection:"row",alignItems:"center",justifyContent:"space-between",boxShadow:"0 8px 18px rgba(88,46,54,.22)"},
 bookText:{color:"#FFFFFF",fontSize:15,fontWeight:"600"},
 confirmNote:{fontSize:11,color:"#8E6F69",textAlign:"center"},
});

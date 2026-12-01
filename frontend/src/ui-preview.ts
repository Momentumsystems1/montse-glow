// UI-only sample data for the GitHub Pages design review.
// Never returns a real appointment or invokes an external API.
const sampleServices = [
  {id:"preview-skin",name:"Valoración inicial de la piel",category:"Faciales",duration:30,price:0,description:"Valoración presencial con Montse. Precio y disponibilidad sujetos a confirmación.",image:""},
  {id:"preview-facial",name:"Higiene facial profunda",category:"Faciales",duration:60,price:45,description:"Limpieza estética según valoración profesional.",image:""},
  {id:"preview-laser",name:"Depilación láser",category:"Depilación",duration:30,price:0,description:"Consulta de depilación láser. Precio pendiente de confirmar.",image:""}
];
const sampleStaff = [
  {id:"montse",name:"Montse",role:"Esteticista",categories:["Faciales","Depilación","Rituales","Corporales"],image:""}
];
const iso=(d:Date)=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const slots=(date:string)=>[
  {date,start:"10:00",end:"10:30",staff_id:"montse",staff_name:"Montse",score:90,optimal:true,bonus_points:0},
  {date,start:"12:00",end:"12:30",staff_id:"montse",staff_name:"Montse",score:75,optimal:false,bonus_points:0},
  {date,start:"17:30",end:"18:00",staff_id:"montse",staff_name:"Montse",score:70,optimal:false,bonus_points:0}
];
// Fake deterministic sample times, clearly labeled as mockups in the app.
export async function previewApi(path:string,opts:{method?:string;body?:any}={}):Promise<any>{
  if(path==="/services") return sampleServices;
  if(path==="/staff") return sampleStaff;
  if(path.startsWith("/visit/month")) {
    const requested=new URLSearchParams(path.split("?")[1]||"").get("month");
    const result:Record<string,{count:number;optimal:boolean}>={};
    const today=new Date();
    for(let i=1;i<=38;i++){
      const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()+i);
      if(d.getDay()===0||d.getDay()===6)continue;
      if(requested&&iso(d).slice(0,7)!==requested)continue;
      result[iso(d)]={count:3,optimal:i%3===0};
    }
    return result;
  }
  if(path.startsWith("/visit/suggest")) {
    const today=new Date();const out=[];
    for(let i=1;i<13&&out.length<4;i++){
      const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()+i);
      if(d.getDay()===0||d.getDay()===6)continue;
      out.push(slots(iso(d))[0]);
    }
    return out;
  }
  if(path.startsWith("/visit/slots")) {
    const date=new URLSearchParams(path.split("?")[1]||"").get("date")||iso(new Date());
    return slots(date);
  }
  if(path==="/visit"||path.startsWith("/appointments")&&opts.method){
    throw new Error("Vista de diseño: no se crean reservas reales.");
  }
  if(path==="/auth/me")return null;
  if(path==="/plan")return {};
  if(path==="/skin-analysis/latest")return null;
  // La vista editorial consulta únicamente el catálogo público de lectura.
  // Cuentas, reservas y pagos siguen desactivados en modo presentación.
  if(path==="/products"||path.startsWith("/products/")){
    try {
      const base = process.env.EXPO_PUBLIC_BACKEND_URL;
      if(base){
        const res = await fetch(`${base}/api${path}`, {method:"GET"});
        if(res.ok) return await res.json();
      }
    } catch { /* sin conexión: mostrar el estado vacío, no inventar productos */ }
    return path==="/products" ? [] : null;
  }
  if(path==="/tips"||path==="/promotions"||path==="/appointments/mine"||path==="/staff")return [];
  if(opts.method||opts.body)throw new Error("Vista de diseño: operación no disponible sin backend.");
  return {};
}

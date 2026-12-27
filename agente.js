'use strict';
/* ============================================================
   AGENTE IA DE DOGBOOK
   Se carga en estudio.html después del editor y usa sus funciones.
   - Diseña: Claude cambia las piezas mediante las herramientas de abajo.
   - Programa: prepara una petición que se publica en GitHub, donde
     .github/workflows/claude.yml pone a Claude a modificar el código.
   La clave de API la pone cada persona y nunca debe escribirse en este archivo.
   ============================================================ */
{
const REPO='Frankvalero/dogbook';
/* precio en dólares por millón de tokens: entrada, salida, lectura y escritura de caché */
const MODELOS={'claude-opus-5-6':{n:'Opus 5.6 · más capaz',p:[4,20,.2,5]},'claude-sonnet-5-6':{n:'Sonnet 5.6 · más barato',p:[2,10,.1,2.5]}};
const KKEY='dogbook_agente_clave',KMOD='dogbook_agente_modelo',MAX_PASOS=25;
const leer=(s,k)=>{try{return s.getItem(k)||''}catch{return ''}},poner=(s,k,v)=>{try{v?s.setItem(k,v):s.removeItem(k)}catch{}};
let clave=leer(sessionStorage,KKEY)||leer(localStorage,KKEY),modelo=leer(localStorage,KMOD);if(!Object.hasOwn(MODELOS,modelo))modelo='claude-opus-5-6';
let mensajes=[],corte=null,gasto=0,sdk=null;

/* ---------- instrucciones para Claude ---------- */
const SISTEMA=`Eres el agente de DogBook Creator Studio, un editor 3D web para diseñar robots. Hablas en español, con frases breves y claras, para personas que quizá no sepan programar. Escribe texto corriente, sin Markdown.

Puedes hacer dos cosas:
1. Diseñar el robot abierto en el editor, con ver_robot, cambiar_robot y ver_imagen.
2. Preparar una petición para cambiar el código de la web, con preparar_cambio_de_codigo. Úsala cuando pidan algo que el editor no sabe hacer: una herramienta, un botón, una animación, un tipo de pieza o un cambio en una página. Tú no modificas el código: otro Claude lo hará en GitHub cuando la persona publique la petición, así que no digas que ya está hecho.

Cómo trabajar al diseñar:
- La persona puede editar a mano entre mensajes. Consulta ver_robot antes de modificar piezas existentes.
- Agrupa las piezas de un cambio en pocas llamadas a cambiar_robot; cada llamada es un paso de «Deshacer».
- Tras un cambio visible, mira el resultado con ver_imagen y corrige piezas flotando, mal encajadas o tapadas. Para un cambio de color sencillo no hace falta.
- Usa «desde_cero» solo si piden un robot nuevo. Si piden modificar el actual, conserva lo demás.
- Si la petición es abierta, decide tú y propón un diseño completo; pregunta solo si de verdad no puedes avanzar.
- Al terminar, resume en una o dos frases lo que cambió. No afirmes que el robot sea funcional, seguro o apto para fabricar: es un modelo visual con medidas nominales.

Espacio: milímetros nominales, eje Y hacia arriba, el frente del robot mira a +Z. El lado llamado «izquierdo» está en X negativa y el «derecho» en X positiva. El suelo está en Y=${FLOOR}: ninguna pieza debe bajar de ahí. «pos» es el centro de la pieza y «rot» son grados en X, Y, Z.

Tipos de pieza, con size=[ancho X, alto Y, fondo Z]:
- rbox: bloque de bordes redondeados (r = radio). plate: placa redondeada, delgada en Z.
- cyl: cilindro con eje en Y; rot [0,0,90] lo tumba hacia X y [90,0,0] hacia Z. capsule y cone también van a lo largo de Y; la punta del cono mira arriba.
- sphere: esfera o elipsoide. bellow: fuelle con eje en Y.
- torus: aro con eje en Y; size=[diámetro, grosor, diámetro]. gear: engranaje con eje en Y.
- wheel: rueda con eje en X; size=[grosor, diámetro, diámetro].
- smile: arco de sonrisa mirando a Z. paw: huella mirando a Z. heat: disipador de aletas mirando a Z.

Materiales: ${Object.entries(MATS).map(([k,v])=>k+' = '+v.n).join('; ')}.
Paleta de la casa: ${Object.entries(C).map(([k,v])=>k+' '+v).join(', ')}.
Grupos habituales: ${GROUPS.join(', ')}.

Articulaciones («joint»: con qué se mueve la pieza al animar) y su punto de giro en reposo:
${Object.entries(JOINTS).map(([k,[pa,q]])=>`- ${k} (${JN[k]}), pivote [${q.join(', ')}]${pa?', cuelga de '+pa:''}`).join('\n')}
Los pivotes no se pueden mover. Coloca cabeza, brazos, piernas y ruedas cerca de los suyos para que caminar, saludar, bailar o saltar se vean bien. Si una pieza no encaja con ninguna articulación, usa root o torso.
mecFL, mecFR, mecRL y mecRR son las cuatro ruedas mecanum de un rover (delantera y trasera, izquierda y derecha); giran en el eje X sobre su pivote y su radio nominal es 62 mm. Para la animación «Conducir mecanum», pon cada rueda entera (rodillos, discos y buje) centrada en el pivote de su articulación y en el grupo «Ruedas». La torreta de un rover puede ir en head para que gire a los lados. Las demás animaciones no mueven estas ruedas.`;

const TIPOS=Object.keys(TYPES).filter(t=>t!=='mesh');
const v3S=d=>({type:'array',items:{type:'number'},minItems:3,maxItems:3,description:d});
const CAMPOS={nombre:{type:'string'},grupo:{type:'string'},joint:{type:'string',enum:Object.keys(JOINTS)},type:{type:'string',enum:TIPOS},size:v3S('[ancho, alto, fondo] en mm'),pos:v3S('centro en mm'),rot:v3S('grados'),r:{type:'number',description:'radio de borde de rbox, plate y cyl'},color:{type:'string',description:'#rrggbb'},mat:{type:'string',enum:Object.keys(MATS)},visible:{type:'boolean'},funcion:{type:'string',description:'para qué sirve la pieza, en una frase'}};
const FILTRO={type:'object',description:'Piezas que cumplen todas las condiciones indicadas. Usa {"todas":true} para el robot entero.',properties:{ids:{type:'array',items:{type:'string'}},grupo:{type:'string'},nombre_contiene:{type:'string'},color:{type:'string'},mat:{type:'string',enum:Object.keys(MATS)},todas:{type:'boolean'}}};
const HERR=[
 {name:'ver_robot',description:'Lista las piezas del robot abierto con id, medidas, posición, color, material y articulación. Sin «grupo» devuelve todas.',input_schema:{type:'object',properties:{grupo:{type:'string'}}}},
 {name:'cambiar_robot',description:'Cambia el robot abierto. Primero elimina, luego modifica y al final añade. Con «desde_cero» empieza un proyecto nuevo vacío y solo hay que añadir.',input_schema:{type:'object',required:['resumen'],properties:{
  resumen:{type:'string',description:'qué hace este cambio, en pocas palabras; lo verá la persona'},desde_cero:{type:'boolean'},nombre_proyecto:{type:'string'},
  eliminar:{type:'array',items:FILTRO},
  modificar:{type:'array',items:{type:'object',required:['filtro'],properties:{filtro:FILTRO,cambios:{type:'object',description:'valores nuevos',properties:CAMPOS},mover:v3S('desplazamiento que se suma a la posición'),escalar:{type:'number',description:'factor de tamaño alrededor del centro del conjunto filtrado'}}}},
  anadir:{type:'array',items:{type:'object',required:['nombre','grupo','joint','type','size','pos','color','mat'],properties:{...CAMPOS,simetrica:{type:'boolean',description:'crea también la pieza reflejada al otro lado (X opuesta), con nombre, grupo y articulación del otro lado'}}}}}}},
 {name:'ver_imagen',description:'Devuelve una imagen del robot tal como se ve en el editor.',input_schema:{type:'object',required:['vista'],properties:{vista:{type:'string',enum:['isometrica','frontal','lateral','trasera','superior']}}}},
 {name:'preparar_cambio_de_codigo',description:'Prepara una petición para cambiar el código de la web. La persona verá una tarjeta y decidirá si la publica en GitHub.',input_schema:{type:'object',required:['titulo','descripcion','comprobaciones'],properties:{titulo:{type:'string',description:'máximo 80 caracteres'},descripcion:{type:'string',description:'qué debe hacer, dónde aparece y cómo se usa, con detalle suficiente para programarlo; máximo 2500 caracteres'},comprobaciones:{type:'array',items:{type:'string'},description:'cómo saber que funciona'}}}}
].map(h=>({...h,eager_input_streaming:true}));

/* ---------- herramientas ---------- */
const HEX=/^#[0-9a-f]{6}$/i,es3=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const TXT={nombre:'name',grupo:'group',funcion:'fn'};
/* pasa los campos de Claude a los del editor; lanza un error que Claude puede leer y corregir */
function campos(o,donde){const r={},mal=t=>{throw Error(donde+': '+t)};if(!o||typeof o!=='object'||Array.isArray(o))mal('se esperaba un objeto');
 for(const [k,v] of Object.entries(o)){
  if(k==='simetrica')continue;
  if(!Object.hasOwn(CAMPOS,k))mal('campo desconocido «'+k+'»');
  if(TXT[k]){if(typeof v!=='string'||!v.trim())mal(k+' debe ser un texto');r[TXT[k]]=v}
  else if(['size','pos','rot'].includes(k)){if(!es3(v))mal(k+' debe tener tres números');if(k==='size'&&v.some(n=>n<=0))mal('size debe ser mayor que cero');r[k]=[...v]}
  else if(k==='r'){if(!Number.isFinite(v))mal('r debe ser un número');r.r=v}
  else if(k==='color'){if(!HEX.test(v))mal('color debe ser #rrggbb');r.color=v.toLowerCase()}
  else if(k==='visible'){if(typeof v!=='boolean')mal('visible debe ser true o false');r.visible=v}
  else{if(!CAMPOS[k].enum.includes(v))mal(`${k} no admite «${v}»; opciones: ${CAMPOS[k].enum.join(', ')}`);r[k]=v}}
 return r}
function buscar(L,f,donde){if(!f||typeof f!=='object')throw Error(donde+': falta el filtro');
 const c=['ids','grupo','nombre_contiene','color','mat'].filter(k=>f[k]!==undefined);if(!c.length&&f.todas!==true)throw Error(donde+': filtro vacío; usa {"todas":true} si es a propósito');
 if(f.ids!==undefined){if(!Array.isArray(f.ids))throw Error(donde+': ids debe ser una lista');const no=f.ids.filter(i=>!L.some(p=>p.id===i));if(no.length)throw Error(donde+': no existen los ids '+no.join(', '))}
 const s=t=>String(t).toLowerCase(),R=L.filter(p=>(!f.ids||f.ids.includes(p.id))&&(f.grupo===undefined||s(p.group)===s(f.grupo))&&(f.nombre_contiene===undefined||s(p.name).includes(s(f.nombre_contiene)))&&(f.color===undefined||s(p.color)===s(f.color))&&(f.mat===undefined||p.mat===f.mat));
 if(!R.length)throw Error(donde+': ninguna pieza cumple el filtro '+JSON.stringify(f));return R}
const LADO={izquierdo:'derecho',izquierda:'derecha',derecho:'izquierdo',derecha:'izquierda','izq.':'der.','der.':'izq.'};
const otro=t=>t.replace(/izquierd[oa]|derech[oa]|izq\.|der\./gi,m=>{const x=LADO[m.toLowerCase()];return m[0]===m[0].toUpperCase()?x[0].toUpperCase()+x.slice(1):x});
function reflejo(p){const q=structuredClone(p);q.id=newId();q.pos[0]*=-1;q.rot[1]*=-1;q.rot[2]*=-1;q.name=otro(p.name);if(q.name===p.name)q.name+=' (simétrica)';q.group=otro(p.group);if(/[LR]$/.test(p.joint))q.joint=p.joint.slice(0,-1)+(p.joint.endsWith('L')?'R':'L');return q}
const lista=v=>{if(v===undefined)return [];if(!Array.isArray(v))throw Error('eliminar, modificar y anadir deben ser listas');return v};

function verRobot({grupo}){const L=grupo?parts.filter(p=>p.group.toLowerCase()===String(grupo).toLowerCase()):parts;const n=a=>a.map(v=>+v.toFixed(2));
 const V=modelBox(parts.filter(p=>p.visible&&!p.internal));
 return JSON.stringify({proyecto:proj.name,estado:proj.state,bloqueado:isLocked(),piezas_en_total:parts.length,grupos:[...new Set(parts.map(p=>p.group))],medidas_visibles:V?n(V.s):null,columnas:['id','nombre','grupo','joint','type','size','pos','rot','r','color','mat','notas'],piezas:L.map(p=>[p.id,p.name,p.group,p.joint,p.type,n(p.size),n(p.pos),n(p.rot),+p.r.toFixed(2),p.color,p.mat,[!p.visible&&'oculta',p.internal&&'interna',p.shell&&'carcasa'].filter(Boolean).join(' ')])})}

function cambiarRobot(o){
 if(!o.desde_cero&&isLocked())throw Error('El proyecto está bloqueado o aprobado. Pide a la persona que lo desbloquee; no intentes otro camino.');
 /* se prepara todo aparte: si algo falla, el robot no se toca */
 let L=o.desde_cero?[]:structuredClone(parts);const antes=L.length;let mod=new Set();
 lista(o.eliminar).forEach((f,k)=>{const R=new Set(buscar(L,f,`eliminar[${k}]`));L=L.filter(p=>!R.has(p))});const fuera=antes-L.length;
 lista(o.modificar).forEach((m,k)=>{const d=`modificar[${k}]`,R=buscar(L,m?.filtro,d),c=m.cambios===undefined?{}:campos(m.cambios,d);
  if(m.escalar!==undefined&&!(Number.isFinite(m.escalar)&&m.escalar>0))throw Error(d+': escalar debe ser mayor que cero');if(m.mover!==undefined&&!es3(m.mover))throw Error(d+': mover debe tener tres números');
  if(!Object.keys(c).length&&m.escalar===undefined&&m.mover===undefined)throw Error(d+': no indica ningún cambio');
  const ce=m.escalar!==undefined&&modelBox(R).c;
  for(const p of R){if(ce){p.size=p.size.map(v=>v*m.escalar);p.r*=m.escalar;p.pos=p.pos.map((v,j)=>ce[j]+(v-ce[j])*m.escalar)}Object.assign(p,structuredClone(c));if(m.mover)p.pos=p.pos.map((v,j)=>v+m.mover[j]);mod.add(p.id)}});
 const nuevas=[];lista(o.anadir).forEach((a,k)=>{const d=`anadir[${k}]`,c=campos(a,d);for(const f of ['name','group','joint','type','size','pos','color','mat'])if(c[f]===undefined)throw Error(d+': falta '+f);const p=mkPart(c.name,c.group,c.joint,c.type,c.size,c.pos,{rot:c.rot,r:c.r,color:c.color,mat:c.mat,fn:c.fn});if(c.visible===false)p.visible=false;nuevas.push(p);if(a.simetrica)nuevas.push(reflejo(p))});
 if(!fuera&&!mod.size&&!nuevas.length&&!o.desde_cero&&!o.nombre_proyecto)throw Error('El cambio está vacío');
 L=L.concat(nuevas);if(!L.length)throw Error('El robot quedaría sin piezas');L=clean(L);
 if(o.desde_cero){Object.assign(proj,{id:null,name:'Robot nuevo',state:'Borrador',lock:false});Sim.reset();UI.explode=0;UI.cut='';setX(false)}
 if(!edit(()=>{parts=L;if(!cur())sel=null;if(typeof o.nombre_proyecto==='string'&&o.nombre_proyecto.trim())proj.name=o.nombre_proyecto.trim().slice(0,80)}))throw Error('El editor no permitió el cambio');
 ribbon();
 const bajo=L.filter(p=>p.visible&&modelBox([p]).a[1]<FLOOR-1).map(p=>p.name);
 const cuenta=[nuevas.length&&nuevas.length+' añadidas',mod.size&&mod.size+' modificadas',fuera&&fuera+' eliminadas'].filter(Boolean).join(', ');
 burbuja('hecho',(o.resumen||'Cambio aplicado')+(cuenta?' ('+cuenta+')':''));
 return JSON.stringify({ok:true,piezas_en_total:L.length,anadidas:nuevas.map(p=>[p.id,p.name]),modificadas:mod.size,eliminadas:fuera,...(bajo.length&&{aviso:'Bajan del suelo: '+bajo.slice(0,12).join(', ')})})}

/* dibuja desde una cámara propia y deja la de la persona como estaba */
function verImagen({vista}){const Y={isometrica:.62,frontal:0,lateral:HP,trasera:Math.PI,superior:0}[vista];if(Y===undefined)throw Error('vista no válida');
 const V_=modelBox(parts.filter(p=>p.visible&&!p.internal));if(!V_)throw Error('No hay piezas visibles');
 const g={cam:{...cam,t:[...cam.t]},sel,hov,ex:UI.explode,orto:UI.ortho};
 try{sel=hov=null;UI.explode=0;UI.ortho=false;const as=stage.clientWidth/Math.max(1,stage.clientHeight),R=Math.hypot(...V_.s)/2;
  Object.assign(cam,{yaw:Y+Sim.root.yaw,pitch:vista==='superior'?HP-.0005:vista==='isometrica'?.35:.02,dist:R/Math.sin(FOV/2)/Math.min(1,as)*1.02,t:[V_.c[0]+Sim.root.x,V_.c[1],V_.c[2]+Sim.root.z]});
  draw();const s=Math.min(1,900/Math.max(cv.width,cv.height)),c=el('canvas',{width:Math.round(cv.width*s),height:Math.round(cv.height*s)});c.getContext('2d').drawImage(cv,0,0,c.width,c.height);
  return [{type:'image',source:{type:'base64',media_type:'image/jpeg',data:c.toDataURL('image/jpeg',.85).split(',')[1]}}]
 }finally{Object.assign(cam,g.cam);sel=g.sel;hov=g.hov;UI.explode=g.ex;UI.ortho=g.orto;draw()}}

function prepararCodigo(o){for(const k of ['titulo','descripcion'])if(typeof o[k]!=='string'||!o[k].trim())throw Error('falta '+k);
 const ch=lista(o.comprobaciones).map(String),titulo=o.titulo.trim().slice(0,80),cuerpo=`@claude ${o.descripcion.trim()}\n\n${ch.length?'Comprobaciones:\n'+ch.map(c=>'- [ ] '+c).join('\n')+'\n\n':''}Sigue las instrucciones de CLAUDE.md.`;
 const base=`https://github.com/${REPO}/issues/new?title=${encodeURIComponent(titulo)}`,url=base+'&body='+encodeURIComponent(cuerpo),larga=url.length>7500;
 const copiar=()=>navigator.clipboard.writeText(cuerpo).then(()=>toast('Texto copiado.'),()=>toast('No se pudo copiar el texto.','warn'));
 LOG.append(el('div',{class:'ag-cod'},el('b',{},titulo),el('p',{},cuerpo),el('div',{class:'ga'},el('a',{class:'tb pri',href:larga?base:url,target:'_blank',rel:'noopener',onclick:()=>{if(larga)copiar()}},'Publicar en GitHub'),el('button',{class:'tb out',onclick:copiar},'Copiar texto')),el('small',{},(larga?'Es un texto largo: se copia al abrir GitHub y solo tienes que pegarlo. ':'')+'Solo se pone en marcha si la publica el dueño del repositorio.')));bajar();
 return 'La tarjeta está en pantalla, sin publicar. La persona decide si la publica en GitHub.'}
const HACER={ver_robot:verRobot,cambiar_robot:cambiarRobot,ver_imagen:verImagen,preparar_cambio_de_codigo:prepararCodigo};
const ESTADO={ver_robot:'Mirando las piezas…',cambiar_robot:'Diseñando…',ver_imagen:'Revisando el resultado…',preparar_cambio_de_codigo:'Redactando la petición…'};

/* ---------- conversación con Claude ---------- */
function cargarSDK(){return sdk||=new Promise((ok,mal)=>{const s=el('script',{src:'anthropic-sdk.js',onload:()=>ok(AnthropicSDK.default),onerror:()=>{sdk=null;s.remove();mal(Error('No se pudo cargar anthropic-sdk.js. Revisa la conexión.'))}});document.head.append(s)})}
const cliente=async k=>new (await cargarSDK())({apiKey:k,dangerouslyAllowBrowser:true});/* clave propia de cada persona, nunca del sitio */
function explicar(e,A){
 if(e instanceof A.AuthenticationError)return 'La clave de API no es válida. Pulsa «Clave» para cambiarla.';
 if(e instanceof A.PermissionDeniedError)return 'Esta clave no tiene permiso para usar el modelo elegido.';
 if(e instanceof A.RateLimitError)return 'Has alcanzado el límite de uso de tu cuenta. Espera un poco y repite.';
 if(e instanceof A.APIConnectionError)return 'No hay conexión con Claude. Revisa internet y repite.';
 if(e instanceof A.APIError)return e.status>=500?'Claude no está disponible ahora mismo. Prueba en unos minutos.':'Claude rechazó la petición: '+(e.error?.error?.message||e.message);
 return 'Algo ha fallado: '+(e?.message||e)}
function sumar(u){const p=MODELOS[modelo].p;gasto+=((u.input_tokens||0)*p[0]+(u.output_tokens||0)*p[1]+(u.cache_read_input_tokens||0)*p[2]+(u.cache_creation_input_tokens||0)*p[3])/1e6;$('#agGasto').textContent='Gasto aproximado: '+gasto.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' $'}

async function enviar(texto){if(corte||!texto)return;burbuja('yo',texto);corte=new AbortController();const yo=corte;pintar();estado('Pensando…');
 const s=cur();mensajes.push({role:'user',content:[{type:'text',text:texto},{type:'text',text:`[Editor: proyecto «${proj.name}», ${parts.length} piezas, ${s?`pieza seleccionada ${s.id} «${s.name}»`:'nada seleccionado'}${isLocked()?', bloqueado':''}]`}]});
 let A;try{A=await cargarSDK();const c=await cliente(clave);let paso=0;
  for(;;){if(yo.signal.aborted)break;
   if(paso++>=MAX_PASOS){burbuja('aviso','He parado tras muchos pasos seguidos. Escribe «sigue» si quieres que continúe.');break}
   const st=c.beta.messages.stream({model:modelo,max_tokens:64000,output_config:{effort:'medium'},system:SISTEMA,tools:HERR,messages:mensajes,cache_control:{type:'ephemeral'},betas:['server-side-fallback-2026-07-01'],fallbacks:'default'},{signal:yo.signal});
   let b=null;st.on('streamEvent',e=>{if(e.type==='content_block_start'){b=null;const t=e.content_block;estado(t.type==='tool_use'?ESTADO[t.name]:t.type==='text'?'Escribiendo…':'Pensando…')}});
   st.on('text',t=>{if(!b){if(!t.trim())return;b=burbuja('ia','')}b.textContent+=t;bajar()});
   const r=await st.finalMessage();if(yo!==corte)return;sumar(r.usage);
   if(r.stop_reason==='refusal'){burbuja('aviso','Claude no puede ayudar con esa petición. Prueba a plantearla de otra forma.');break}
   /* una respuesta cortada puede traer una herramienta a medias: no se ejecuta ni se guarda */
   if(r.stop_reason!=='tool_use'&&r.content.some(x=>x.type==='tool_use')){burbuja('aviso','La respuesta se cortó a medias. Pide el cambio en partes más pequeñas.');break}
   mensajes.push({role:'assistant',content:r.content});
   if(r.stop_reason==='max_tokens')burbuja('aviso','La respuesta era demasiado larga y se ha cortado.');
   if(r.stop_reason!=='tool_use')break;
   const res=r.content.filter(x=>x.type==='tool_use').map(x=>{try{if(!Object.hasOwn(HACER,x.name))throw Error('herramienta desconocida');if(!x.input||typeof x.input!=='object')throw Error('datos no válidos');return {type:'tool_result',tool_use_id:x.id,content:HACER[x.name](x.input)}}catch(e){return {type:'tool_result',tool_use_id:x.id,is_error:true,content:String(e?.message||e)}}});
   mensajes.push({role:'user',content:res});estado('Pensando…')}
 }catch(e){if(yo!==corte)return;if(yo.signal.aborted)burbuja('aviso','Detenido. Los cambios ya aplicados se conservan; puedes deshacerlos con Ctrl+Z.');else{console.error(e);burbuja('error',A?explicar(e,A):e.message)}}
 if(yo===corte){corte=null;estado('');pintar()}}

/* ---------- panel ---------- */
document.head.append(el('style',{},`
#agente{position:fixed;right:0;top:0;bottom:0;width:min(400px,100vw);z-index:30;display:flex;flex-direction:column;background:var(--p1);border-left:1px solid var(--gold);box-shadow:-16px 0 50px #0008}
#agente .ph{padding:9px 8px 9px 14px;font-size:15px;border-bottom:1px solid var(--ln)}#agente .ph div{display:flex}
#agLog{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;font-size:14px;line-height:1.5;scrollbar-width:thin}
#agLog p{margin:0}.ag-m{white-space:pre-wrap;overflow-wrap:anywhere;padding:9px 12px;border-radius:10px;max-width:92%;align-self:flex-start;background:var(--p2)}
.ag-m.yo{align-self:flex-end;background:#214d8f}.ag-m.hecho{background:none;border:1px solid #2f7a58;color:#a9ecc9;font-size:13px}.ag-m.aviso{background:#32280f;border:1px solid #8b6a2b}.ag-m.error{background:#3c1a1a;border:1px solid #96433e}
.ag-cod{border:1px solid var(--gold);border-radius:10px;padding:12px;display:grid;gap:8px}.ag-cod p{white-space:pre-wrap;overflow-wrap:anywhere;max-height:220px;overflow:auto;color:#c3d1e6;font-size:13px}.ag-cod .ga{margin:0}.ag-cod small{color:var(--mu)}#agente a.tb{text-decoration:none;border-radius:var(--r)}
.ag-ej{display:grid;gap:6px;justify-items:start}.ag-ej button{text-align:left;padding:8px 11px;border:1px solid var(--ln)}.ag-ej button:hover{border-color:var(--gold)}
#agEst{padding:0 14px;color:var(--gold);font-size:13px;min-height:22px}
#agForm{padding:10px 14px 12px;border-top:1px solid var(--ln);display:grid;gap:8px}#agForm textarea{resize:none;height:74px;font-size:14px}.ag-pie{display:flex;gap:8px;align-items:center}.ag-pie select{width:auto;flex:1}
#agClave{padding:14px;display:grid;gap:12px;font-size:14px;overflow:auto}#agClave p{margin:0;color:#c3d1e6}#agClave a{color:var(--cy)}#agClave .ck{display:flex;gap:8px;align-items:center}
#agMenos{padding:0 14px 8px;font-size:12px;color:var(--mu);display:flex;justify-content:space-between;gap:8px}
@media(max-width:820px){#agente{top:auto!important;height:62dvh;width:100vw;border-left:0;border-top:1px solid var(--gold);border-radius:14px 14px 0 0}#agForm textarea,#agClave input{font-size:16px}#bAgente .lx{display:none}}
@media print{#agente{display:none!important}}`));
IC.agente='M12 3l1.900 5.100L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900zM18.500 15.500l.8 2.200 2.200.8-2.200.8-.8 2.200-.8-2.200-2.200-.8 2.200-.8z';
const LOG=el('div',{id:'agLog','aria-live':'polite'}),EST=el('div',{id:'agEst',role:'status'}),CLV=el('div',{id:'agClave'});
const TX=el('textarea',{class:'in',maxLength:6000,placeholder:'Pide un robot, un cambio o una función nueva','aria-label':'Mensaje para el agente',onkeydown:e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();mandar()}}});
const BT=el('button',{class:'tb pri',type:'submit'}),SM=el('select',{class:'in','aria-label':'Modelo de Claude',onchange:e=>{modelo=e.target.value;poner(localStorage,KMOD,modelo)}},Object.entries(MODELOS).map(([k,v])=>el('option',{value:k,selected:k===modelo},v.n)));
const FORM=el('form',{id:'agForm',onsubmit:e=>{e.preventDefault();corte?corte.abort():mandar()}},TX,el('div',{class:'ag-pie'},SM,BT)),MENOS=el('div',{id:'agMenos'},el('span',{id:'agGasto'},'Gasto aproximado: 0,00 $'),el('span',{},'Se cobra en tu cuenta de Claude'));
const PAN=el('section',{id:'agente',hidden:true,'aria-label':'Agente IA',onkeydown:e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s')return;e.stopPropagation();if(e.key==='Escape')abrir(false)}},el('div',{class:'ph'},el('span',{},'Agente IA'),el('div',{},el('button',{class:'tb',onclick:nueva,title:'Empezar otra conversación'},'Nueva'),el('button',{class:'tb',onclick:()=>{if(!corte)pantallaClave()},title:'Cambiar o quitar la clave de API'},'Clave'),el('button',{class:'tb','aria-label':'Cerrar agente',onclick:()=>abrir(false)},'✕'))),CLV,LOG,EST,FORM,MENOS);
document.body.append(PAN);
const bajar=()=>{LOG.scrollTop=LOG.scrollHeight},estado=t=>{EST.textContent=t||''};
function burbuja(c,t){LOG.querySelector('.ag-ej')?.remove();const b=el('div',{class:'ag-m '+c},t);LOG.append(b);bajar();return b}
function mandar(){const t=TX.value.trim();if(corte||!t)return;TX.value='';enviar(t)}
function pintar(){BT.textContent=corte?'Detener':'Enviar';SM.disabled=!!corte}
function bienvenida(){LOG.replaceChildren(el('div',{class:'ag-ej'},el('p',{},'Diseño robots contigo y preparo funciones nuevas para la web. Prueba con:'),...['Diseña desde cero un perro robot con ruedas','Pon el robot en rojo y negro','Añade unas alas detrás de la espalda','Quiero un botón nuevo para que el robot salte'].map(t=>el('button',{onclick:()=>enviar(t)},t))))}
function nueva(){const c=corte;corte=null;c?.abort();mensajes=[];estado('');pintar();bienvenida()}
function modoClave(v){CLV.hidden=!v;LOG.hidden=EST.hidden=FORM.hidden=MENOS.hidden=v}
function pantallaClave(){const i=el('input',{class:'in',type:'password',autocomplete:'off',spellcheck:false,placeholder:'sk-ant-…','aria-label':'Clave de API de Claude'}),r=el('input',{type:'checkbox'}),av=el('p',{role:'alert'}),ok=el('button',{class:'tb pri',type:'submit'},'Conectar');
 CLV.replaceChildren(el('p',{},'Para usar el agente necesitas una clave de API de Claude. Se crea en ',el('a',{href:'https://platform.claude.com/settings/keys',target:'_blank',rel:'noopener'},'Claude Console'),' y el uso se paga allí, aparte de cualquier suscripción a Claude.'),
  el('form',{style:'display:grid;gap:12px',onsubmit:async e=>{e.preventDefault();const k=i.value.trim();if(!k)return i.focus();ok.disabled=true;av.textContent='Comprobando la clave…';let A;
   try{A=await cargarSDK();await (await cliente(k)).models.retrieve(modelo);clave=k;poner(sessionStorage,KKEY,k);poner(localStorage,KKEY,r.checked?k:'');modoClave(false);if(!LOG.children.length)bienvenida();TX.focus()}
   catch(x){av.textContent=!A?x.message:x instanceof A.AuthenticationError?'La clave no es válida. Cópiala entera y prueba otra vez.':explicar(x,A)}finally{ok.disabled=false}}},
   i,el('label',{class:'ck'},r,'Recordar la clave en este navegador'),el('div',{class:'ga'},ok,clave&&el('button',{class:'tb out',type:'button',onclick:()=>modoClave(false)},'Volver'),clave&&el('button',{class:'tb dan',type:'button',onclick:()=>{clave='';poner(sessionStorage,KKEY);poner(localStorage,KKEY);nueva();pantallaClave();toast('Clave borrada de este navegador.')}},'Quitar clave')),av),
  el('p',{class:'mut'},'La clave solo se envía a Anthropic. No marques «Recordar» en un ordenador compartido, y pon un límite de gasto en Claude Console. Tus mensajes, los datos del robot y sus imágenes se envían a Anthropic para responderte.'));modoClave(true);i.focus()}
function abrir(v=PAN.hidden){PAN.hidden=!v;PAN.style.top=$('header').offsetHeight+'px';$('#bAgente').setAttribute('aria-expanded',String(v));if(!v)return $('#bAgente').focus();document.querySelectorAll('aside').forEach(x=>x.classList.remove('open'));if(D.open)D.close();if(clave){modoClave(false);if(!LOG.children.length)bienvenida();TX.focus()}else pantallaClave()}
$('#bVault').before(el('button',{class:'tb out',id:'bAgente',title:'Agente IA','aria-label':'Agente IA','aria-expanded':'false',onclick:()=>abrir()},ico('agente'),el('span',{class:'lx'},'Agente IA')));
pintar();modoClave(false);if(location.hash==='#agente')abrir(true);
}

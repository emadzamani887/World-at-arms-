/* World at Arms — optimized interactive 3D Earth globe.
   Persian country labels are anchored to their territory and collision-filtered. */
(() => {
  "use strict";

  const $ = id => document.getElementById(id);
  const EARTH_TEXTURE = "https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg";
  const BUMP_TEXTURE = "https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-topology.png";
  const SKY_TEXTURE = "https://cdn.jsdelivr.net/npm/three-globe/example/img/night-sky.png";

  const aliases = {
    "USSR":"اتحاد جماهیر شوروی","Soviet Union":"اتحاد جماهیر شوروی",
    "Germany":"آلمان","Poland":"لهستان","Czechoslovakia":"چکسلواکی",
    "Austria":"اتریش","Italy":"ایتالیا","Spain":"اسپانیا","France":"فرانسه",
    "United Kingdom":"بریتانیا","United States":"آمریکا","Japan":"ژاپن","China":"چین",
    "Iran":"ایران","Persia":"ایران","Turkey":"ترکیه","Yugoslavia":"یوگسلاوی",
    "Romania":"رومانی","Hungary":"مجارستان","Bulgaria":"بلغارستان","Greece":"یونان",
    "Afghanistan":"افغانستان","Iraq":"عراق","Saudi Arabia":"عربستان سعودی","Egypt":"مصر",
    "Netherlands":"هلند","Belgium":"بلژیک","Switzerland":"سوئیس","Sweden":"سوئد",
    "Norway":"نروژ","Finland":"فنلاند","Portugal":"پرتغال","Denmark":"دانمارک",
    "Ireland":"ایرلند","Canada":"کانادا","Mexico":"مکزیک","Brazil":"برزیل",
    "Argentina":"آرژانتین","Australia":"استرالیا","New Zealand":"نیوزیلند","India":"هند",
    "Siam":"سیام","Mongolia":"مغولستان","Manchuria":"منچوری",
    "Dutch East Indies":"هند شرقی هلند","French Indo-China":"هندوچین فرانسه",
    "Algeria (France)":"الجزایر","Belgian Congo":"کنگوی بلژیک",
    "Union of South Africa":"آفریقای جنوبی","Qatar":"قطر","Kuwait":"کویت",
    "Jordan":"اردن","Libya":"لیبی","Tunisia":"تونس","Albania":"آلبانی",
    "Chile":"شیلی","Colombia":"کلمبیا","Peru":"پرو","Venezuela":"ونزوئلا",
    "Uruguay":"اروگوئه","Paraguay":"پاراگوئه","Bolivia":"بولیوی","Ecuador":"اکوادور",
    "Cuba":"کوبا","Haiti":"هائیتی","Honduras":"هندوراس","Guatemala":"گواتمالا",
    "Nicaragua":"نیکاراگوئه","Panama":"پاناما","Costa Rica":"کاستاریکا",
    "El Salvador":"السالوادور","Dominican Republic":"جمهوری دومینیکن",
    "Liberia":"لیبریا","Sudan":"سودان","Nigeria":"نیجریه","Kenya":"کنیا",
    "Uganda":"اوگاندا","Togo":"توگو","Sierra Leone":"سیرالئون",
    "Philippines":"فیلیپین","Iceland":"ایسلند","Luxembourg":"لوکزامبورگ",
    "Estonia":"استونی","Latvia":"لتونی","Lithuania":"لیتوانی","Yemen":"یمن",
    "Oman":"عمان","Somaliland":"سومالی‌لند","Somalia":"سومالی",
    "Ethiopia":"اتیوپی","Eritrea":"اریتره","Morocco":"مراکش","Portugal":"پرتغال",
    "French West Africa":"آفریقای غربی فرانسه","French Equatorial Africa":"آفریقای استوایی فرانسه",
    "Angola":"آنگولا","Mozambique":"موزامبیک","Madagascar":"ماداگاسکار",
    "Newfoundland":"نیوفاندلند","Greenland":"گرینلند","Nepal":"نپال",
    "Bhutan":"بوتان","Burma":"برمه","Ceylon":"سیلان","Malaya":"مالایا",
    "Korea":"کره","Taiwan":"تایوان","Thailand":"تایلند","Hainan":"هاینان",
    "Iceland":"ایسلند","Congo":"کنگو","Cameroon":"کامرون","Gabon":"گابن",
    "Gold Coast":"ساحل طلا","Gambia":"گامبیا","Guinea":"گینه",
    "Senegal":"سنگال","Chad":"چاد","Niger":"نیجر","Mali":"مالی",
    "South Africa":"آفریقای جنوبی","Syria":"سوریه","Lebanon":"لبنان","Slovakia":"اسلواکی","Croatia":"کرواسی","San Marino":"سان مارینو",
    "Argentina":"آرژانتین","Bolivia":"بولیوی","Brazil":"برزیل"
  };

  const straits = [
    { id:"strait-hormuz", name:"Strait of Hormuz", lat:26.566, lng:56.25 },
    { id:"strait-suez", name:"Suez Canal", lat:30.45, lng:32.35 },
    { id:"strait-gibraltar", name:"Strait of Gibraltar", lat:35.96, lng:-5.5 },
    { id:"strait-bosphorus", name:"Bosphorus Strait", lat:41.12, lng:29.08 },
    { id:"strait-bab-el-mandeb", name:"Bab-el-Mandeb Strait", lat:12.58, lng:43.33 },
    { id:"strait-malacca", name:"Strait of Malacca", lat:2.5, lng:101.2 },
    { id:"strait-dover", name:"Dover Strait", lat:51.0, lng:1.4 },
    { id:"strait-danish", name:"Danish Straits", lat:55.65, lng:12.3 },
    { id:"strait-dardanelles", name:"Dardanelles", lat:40.2, lng:26.4 },
    { id:"strait-kerch", name:"Kerch Strait", lat:45.3, lng:36.6 },
    { id:"strait-taiwan", name:"Taiwan Strait", lat:24.0, lng:119.7 },
    { id:"strait-korea", name:"Korea Strait", lat:34.0, lng:129.2 },
    { id:"strait-bering", name:"Bering Strait", lat:65.8, lng:-168.9 },
    { id:"strait-torres", name:"Torres Strait", lat:-10.5, lng:142.3 },
    { id:"strait-cook", name:"Cook Strait", lat:-41.2, lng:174.5 },
    { id:"strait-makassar", name:"Makassar Strait", lat:-2.0, lng:117.5 },
    { id:"strait-sunda", name:"Sunda Strait", lat:-6.0, lng:105.5 },
    { id:"strait-lombok", name:"Lombok Strait", lat:-8.5, lng:115.7 },
    { id:"strait-palk", name:"Palk Strait", lat:9.5, lng:79.7 },
    { id:"strait-florida", name:"Florida Straits", lat:24.5, lng:-80.5 },
    { id:"strait-magellan", name:"Strait of Magellan", lat:-53.7, lng:-71.0 },
    { id:"strait-la-perouse", name:"La Perouse Strait", lat:45.8, lng:142.2 },
    { id:"strait-otranto", name:"Strait of Otranto", lat:40.0, lng:18.5 },
    { id:"strait-tsugaru", name:"Tsugaru Strait", lat:41.5, lng:141.5 },
    { id:"strait-skagerrak", name:"Skagerrak Strait", lat:57.8, lng:9.5 }
  ];

  // Additional named deposits and offshore platforms. These are map-only points:
  // they do not create selectable countries or change ownership/economy data.
  const namedResourceSites = [
    { id:"platform-brent", type:"oil", siteType:"platform", name:"Brent Offshore Platform", region:"North Sea", description:"Offshore oil production zone in the northern North Sea.", lat:60.7, lng:1.7 },
    { id:"platform-troll", type:"oil", siteType:"platform", name:"Troll Offshore Platform", region:"Norwegian Sea", description:"Offshore production zone west of Norway.", lat:60.6, lng:3.8 },
    { id:"platform-safaniya", type:"oil", siteType:"platform", name:"Safaniya Offshore Field", region:"Persian Gulf", description:"Large offshore oil field along the Saudi Arabian coast.", lat:27.7, lng:49.8 },
    { id:"platform-zakum", type:"oil", siteType:"platform", name:"Upper Zakum Platform", region:"Abu Dhabi Offshore", description:"Offshore oil field in the southern Persian Gulf.", lat:24.7, lng:53.5 },
    { id:"platform-acg", type:"oil", siteType:"platform", name:"Azeri–Chirag–Gunashli Field", region:"Caspian Sea", description:"Offshore oil production area east of Azerbaijan.", lat:40.0, lng:51.4 },
    { id:"platform-cantarell", type:"oil", siteType:"platform", name:"Cantarell Offshore Field", region:"Bay of Campeche", description:"Offshore oil field in the southern Gulf of Mexico.", lat:19.8, lng:-92.1 },
    { id:"platform-perdido", type:"oil", siteType:"platform", name:"Perdido Offshore Hub", region:"Gulf of Mexico", description:"Deep-water oil production area in the western Gulf of Mexico.", lat:26.1, lng:-94.9 },
    { id:"platform-jubilee", type:"oil", siteType:"platform", name:"Jubilee Offshore Field", region:"Gulf of Guinea", description:"Offshore oil field south of Ghana.", lat:4.8, lng:-2.8 },
    { id:"platform-campos", type:"oil", siteType:"platform", name:"Campos Basin Platforms", region:"South Atlantic • Brazil", description:"Offshore oil production belt along southeastern Brazil.", lat:-22.5, lng:-39.8 },
    { id:"platform-santos", type:"oil", siteType:"platform", name:"Santos Basin Platforms", region:"South Atlantic • Brazil", description:"Offshore production area southeast of Brazil.", lat:-25.1, lng:-43.0 },
    { id:"platform-natuna", type:"oil", siteType:"platform", name:"Natuna Offshore Field", region:"Natuna Sea", description:"Offshore energy field north of the Indonesian islands.", lat:5.2, lng:108.2 },
    { id:"platform-timor", type:"oil", siteType:"platform", name:"Timor Sea Offshore Field", region:"Timor Sea", description:"Offshore production zone between Australia and Timor.", lat:-10.1, lng:126.0 },
    { id:"platform-bass", type:"oil", siteType:"platform", name:"Bass Strait Platforms", region:"Bass Strait • Australia", description:"Offshore production area between mainland Australia and Tasmania.", lat:-39.5, lng:147.2 },
    { id:"platform-redsea", type:"oil", siteType:"platform", name:"Red Sea Offshore Field", region:"Red Sea", description:"Offshore energy zone in the Red Sea.", lat:21.0, lng:38.5 },

    { id:"iron-kiruna", type:"iron", name:"Kiruna Iron Mine", region:"Swedish Lapland", description:"Major iron-ore mining district in northern Sweden.", lat:67.85, lng:20.23 },
    { id:"iron-mesabi", type:"iron", name:"Mesabi Iron Range", region:"Minnesota • United States", description:"Historic iron-ore district in the Great Lakes region.", lat:47.5, lng:-92.5 },
    { id:"iron-labrador", type:"iron", name:"Labrador Trough", region:"Quebec–Labrador • Canada", description:"Large iron-ore belt in eastern Canada.", lat:54.0, lng:-66.0 },
    { id:"iron-kursk", type:"iron", name:"Kursk Magnetic Anomaly", region:"Western Russia", description:"Extensive iron-ore region southwest of Moscow.", lat:51.7, lng:36.3 },
    { id:"iron-krivoy", type:"iron", name:"Kryvyi Rih Iron Basin", region:"Ukraine", description:"Long-established iron-ore mining region.", lat:47.9, lng:33.4 },
    { id:"iron-lorraine", type:"iron", name:"Lorraine Iron Basin", region:"France • Luxembourg borderlands", description:"Historic iron-ore basin in northeastern France.", lat:49.3, lng:5.9 },
    { id:"iron-carajas", type:"iron", name:"Carajás Iron Mine", region:"Pará • Brazil", description:"Large iron-ore district in northern Brazil.", lat:-6.0, lng:-50.3 },
    { id:"iron-pilbara", type:"iron", name:"Pilbara Iron Range", region:"Western Australia", description:"Major iron-ore belt in northwestern Australia.", lat:-22.0, lng:118.5 },
    { id:"iron-anshan", type:"iron", name:"Anshan Iron District", region:"Manchuria • China", description:"Important iron-ore region in northeastern China.", lat:41.1, lng:122.9 },
    { id:"iron-odisha", type:"iron", name:"Odisha Iron Belt", region:"Eastern India", description:"Iron-ore mining belt in eastern India.", lat:21.0, lng:85.5 },
    { id:"iron-thabazimbi", type:"iron", name:"Thabazimbi Iron Mine", region:"South Africa", description:"Iron-ore district in South Africa's northern interior.", lat:-24.6, lng:27.4 },

    { id:"uranium-athabasca", type:"uranium", name:"Athabasca Uranium Basin", region:"Saskatchewan • Canada", description:"Uranium mining district in northern Saskatchewan.", lat:59.4, lng:-109.5 },
    { id:"uranium-colorado", type:"uranium", name:"Colorado Plateau Uranium District", region:"Southwestern United States", description:"Historic uranium-producing region of the Colorado Plateau.", lat:38.8, lng:-110.2 },
    { id:"uranium-rossing", type:"uranium", name:"Rössing Uranium Mine", region:"Erongo • Namibia", description:"Uranium mining district in western Namibia.", lat:-22.5, lng:15.0 },
    { id:"uranium-arlit", type:"uranium", name:"Arlit Uranium District", region:"Northern Niger", description:"Uranium mining region in the Aïr area of Niger.", lat:18.7, lng:7.4 },
    { id:"uranium-kazakhstan", type:"uranium", name:"Chu-Sarysu Uranium Province", region:"Central Kazakhstan", description:"Uranium-bearing region in central Kazakhstan.", lat:45.0, lng:67.0 },
    { id:"uranium-olympic-dam", type:"uranium", name:"Olympic Dam Deposit", region:"South Australia", description:"Copper-uranium deposit in South Australia.", lat:-30.4, lng:136.9 },
    { id:"uranium-navoi", type:"uranium", name:"Navoi Uranium District", region:"Central Uzbekistan", description:"Uranium mining region in the Kyzylkum area.", lat:41.3, lng:64.0 },
    { id:"uranium-krasnokamensk", type:"uranium", name:"Krasnokamensk Uranium District", region:"Zabaykalsky • Russia", description:"Uranium mining area in eastern Russia.", lat:50.1, lng:118.0 },
    { id:"uranium-caetite", type:"uranium", name:"Caetité Uranium District", region:"Bahia • Brazil", description:"Uranium-bearing district in northeastern Brazil.", lat:-14.1, lng:-42.3 }
  ];

  const wheatSites = [
    { id:"wheat-canada-prairies", type:"wheat", name:"Canadian Prairie Grain Belt", region:"Saskatchewan • Canada", description:"Major wheat-growing belt across the Canadian Prairies.", lat:52.3, lng:-106.0 },
    { id:"wheat-us-plains", type:"wheat", name:"Great Plains Wheat Belt", region:"Kansas • United States", description:"Central wheat-growing region of the Great Plains.", lat:38.5, lng:-98.0 },
    { id:"wheat-pampas", type:"wheat", name:"Pampas Grain Fields", region:"Buenos Aires Province • Argentina", description:"Important wheat-growing area of the Pampas.", lat:-35.2, lng:-62.3 },
    { id:"wheat-ukraine", type:"wheat", name:"Ukrainian Black Soil Belt", region:"Central Ukraine", description:"Fertile agricultural belt with extensive grain production.", lat:48.5, lng:32.0 },
    { id:"wheat-france", type:"wheat", name:"Paris Basin Wheat Fields", region:"Northern France", description:"Major wheat-producing agricultural region.", lat:48.2, lng:1.8 },
    { id:"wheat-china", type:"wheat", name:"North China Plain Grain Belt", region:"Northern China", description:"Large wheat-growing plain in eastern China.", lat:36.5, lng:116.0 },
    { id:"wheat-india", type:"wheat", name:"Punjab Wheat Fields", region:"Punjab • India", description:"Important wheat-growing region in northwestern India.", lat:30.9, lng:75.5 },
    { id:"wheat-kazakhstan", type:"wheat", name:"Northern Steppe Grain Belt", region:"Northern Kazakhstan", description:"Extensive grain-producing steppe region.", lat:51.2, lng:68.0 },
    { id:"wheat-australia", type:"wheat", name:"Australian Wheatbelt", region:"Western Australia", description:"Major grain-growing zone in southwestern Australia.", lat:-31.5, lng:118.0 },
    { id:"wheat-turkey", type:"wheat", name:"Anatolian Grain Fields", region:"Central Anatolia • Türkiye", description:"Wheat-growing agricultural region of central Anatolia.", lat:39.0, lng:34.5 },
    { id:"wheat-egypt", type:"wheat", name:"Nile Delta Farmland", region:"Northern Egypt", description:"Agricultural region around the Nile Delta.", lat:30.8, lng:31.2 },
    { id:"wheat-russia", type:"wheat", name:"Southern Russian Grain Belt", region:"Southern Russia", description:"Grain-growing region north of the Caucasus.", lat:47.0, lng:40.0 }
  ];

  const continentLabels = [
    { id:"continent-north-america", type:"continent", name:"آمریکای شمالی", lat:47, lng:-105, altitude:0.018 },
    { id:"continent-south-america", type:"continent", name:"آمریکای جنوبی", lat:-17, lng:-61, altitude:0.018 },
    { id:"continent-europe", type:"continent", name:"اروپا", lat:51, lng:18, altitude:0.018 },
    { id:"continent-africa", type:"continent", name:"آفریقا", lat:1, lng:20, altitude:0.018 },
    { id:"continent-asia", type:"continent", name:"آسیا", lat:43, lng:90, altitude:0.018 },
    { id:"continent-oceania", type:"continent", name:"اقیانوسیه", lat:-24, lng:135, altitude:0.018 },
    { id:"continent-antarctica", type:"continent", name:"جنوبگان", lat:-78, lng:0, altitude:0.018 }
  ];

  let globe = null;
  let features = [];
  let labels = [];
  let markers = [];
  let selectedFeature = null;
  let resizeObserver = null;
  let isLoading = false;
  let isReady = false;

  function normalize(value) {
    return String(value || "")
      .replace(/[يى]/g,"ی").replace(/ك/g,"ک")
      .replace(/\s+/g," ").trim().toLocaleLowerCase("fa");
  }

  function englishName(feature) {
    const p = feature?.properties || {};
    const direct=String(p.NAME_EN || p.ADMIN || p.name || p.NAME || p.SOVEREIGNT || "").trim();
    const code=String(p.ISO_A2 || p.ISO2 || p.iso_a2 || p.ISO2_CODE || "").trim().toUpperCase();
    // Never allow a localized/non-Latin fallback to leak onto the English atlas.
    if(direct && /^[\\x00-\\x7F]+$/.test(direct)) return direct;
    if(code && code!=="-99" && code.length===2) {
      try { return new Intl.DisplayNames(["en"],{type:"region"}).of(code) || "Unknown Territory"; } catch (_) {}
    }
    return direct && /^[A-Za-z0-9 .,'()&-]+$/.test(direct) ? direct : "Unknown Territory";
  }

  function countryNameFa(feature) {
    const p = feature?.properties || {};
    const en = englishName(feature);
    if (aliases[en]) return aliases[en];
    const raw = String(p.NAME || "").trim();
    if (aliases[raw]) return aliases[raw];

    const code = String(p.ISO_A2 || p.ISO2 || p.iso_a2 || p.ISO2_CODE || "").trim().toUpperCase();
    if (code && code !== "-99" && code.length === 2) {
      try {
        const localized = new Intl.DisplayNames(["fa"], { type:"region" }).of(code);
        if (localized && localized !== code) return localized;
      } catch (_) {}
    }
    return raw || en || "Unknown Territory";
  }

  function largestOuterRing(geometry) {
    if (!geometry) return null;
    const polygons = geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.type === "MultiPolygon" ? geometry.coordinates : [];
    let best = null, bestArea = -1;
    for (const polygon of polygons) {
      const ring = polygon?.[0];
      if (!Array.isArray(ring) || ring.length < 4) continue;
      let area = 0;
      for (let i=0;i<ring.length-1;i++) {
        const a=ring[i], b=ring[i+1];
        area += Number(a[0])*Number(b[1])-Number(b[0])*Number(a[1]);
      }
      if (Math.abs(area) > bestArea) {
        bestArea = Math.abs(area);
        best = ring;
      }
    }
    return best;
  }

  function ringCenter(ring) {
    if (!ring?.length) return [0,0];
    let area=0, x=0, y=0;
    for(let i=0;i<ring.length-1;i++) {
      const x1=Number(ring[i][0]), y1=Number(ring[i][1]);
      const x2=Number(ring[i+1][0]), y2=Number(ring[i+1][1]);
      const f=x1*y2-x2*y1;
      area+=f; x+=(x1+x2)*f; y+=(y1+y2)*f;
    }
    if (Math.abs(area) < 1e-8) {
      const points=ring.slice(0,-1);
      return [
        points.reduce((n,p)=>n+Number(p[0]),0)/Math.max(1,points.length),
        points.reduce((n,p)=>n+Number(p[1]),0)/Math.max(1,points.length)
      ];
    }
    return [x/(3*area),y/(3*area)];
  }

  function pointInRing(lng,lat,ring) {
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const xi=Number(ring[i][0]),yi=Number(ring[i][1]);
      const xj=Number(ring[j][0]),yj=Number(ring[j][1]);
      if(((yi>lat)!==(yj>lat)) && lng<(xj-xi)*(lat-yi)/(yj-yi+1e-12)+xi) inside=!inside;
    }
    return inside;
  }

  function ringClearance(lng,lat,ring) {
    let best=Infinity;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const ax=Number(ring[j][0]),ay=Number(ring[j][1]);
      const bx=Number(ring[i][0]),by=Number(ring[i][1]);
      const dx=bx-ax,dy=by-ay;
      const t=Math.max(0,Math.min(1,((lng-ax)*dx+(lat-ay)*dy)/(dx*dx+dy*dy+1e-12)));
      best=Math.min(best,Math.hypot(lng-(ax+t*dx),lat-(ay+t*dy)));
    }
    return best;
  }

  function featureCenter(feature) {
    const ring=largestOuterRing(feature.geometry);
    if(!ring) return [0,0];
    // Use a point guaranteed to lie inside the territory. This prevents labels
    // from drifting into neighboring countries or ocean on concave borders.
    const centroid=ringCenter(ring);
    if(Number.isFinite(centroid[0])&&Number.isFinite(centroid[1])&&pointInRing(centroid[0],centroid[1],ring)) {
      return [Math.max(-180,Math.min(180,centroid[0])),Math.max(-85,Math.min(85,centroid[1]))];
    }
    let minLng=180,maxLng=-180,minLat=90,maxLat=-90;
    for(const point of ring) {
      minLng=Math.min(minLng,Number(point[0]));maxLng=Math.max(maxLng,Number(point[0]));
      minLat=Math.min(minLat,Number(point[1]));maxLat=Math.max(maxLat,Number(point[1]));
    }
    let best=[(minLng+maxLng)/2,(minLat+maxLat)/2],clearance=-1;
    for(let gy=1;gy<16;gy++) for(let gx=1;gx<16;gx++) {
      const lng=minLng+(maxLng-minLng)*gx/16,lat=minLat+(maxLat-minLat)*gy/16;
      if(!pointInRing(lng,lat,ring)) continue;
      const d=ringClearance(lng,lat,ring);
      if(d>clearance){clearance=d;best=[lng,lat];}
    }
    return [Math.max(-180,Math.min(180,best[0])),Math.max(-85,Math.min(85,best[1]))];
  }

  function featureAreaEstimate(feature) {
    const ring=largestOuterRing(feature.geometry);
    if (!ring?.length) return 0;
    let minX=180,maxX=-180,minY=90,maxY=-90;
    for(const p of ring) {
      minX=Math.min(minX,Number(p[0])); maxX=Math.max(maxX,Number(p[0]));
      minY=Math.min(minY,Number(p[1])); maxY=Math.max(maxY,Number(p[1]));
    }
    return Math.max(0,maxX-minX)*Math.max(0,maxY-minY);
  }

  function buildCountryData(geo) {
    return (geo.features || []).filter(f => f?.geometry &&
      ["Polygon","MultiPolygon"].includes(f.geometry.type)).map(feature => {
      const en=englishName(feature);
      const fa=countryNameFa(feature);
      const [lng,lat]=featureCenter(feature);
      const location=(typeof globeMarkerLocations !== "undefined" && globeMarkerLocations[fa]) || null;
      const capital=location?.capital?.[0] || "";
      const country={
        name:{ common:en || fa, official:en || fa },
        translations:{ eng:{ common:en || fa } },
        capital:capital ? [capital] : [],
        region:"Historical Atlas 1938",
        historicName:en,
        cca2:String(feature.properties?.ISO_A2 || ""),
        latlng:[lat,lng]
      };
      feature.__englishName=en;
      feature.__faName=fa;
      feature.__markerKey=fa;
      feature.__labelPoint=[lng,lat];
      feature.__country=country;
      feature.__labelArea=featureAreaEstimate(feature);
      return feature;
    });
  }

  function makeCountryLabels(countryFeatures) {
    return countryFeatures
      .filter(f => f.__englishName && f.__labelArea > 0.02)
      .sort((a,b)=>b.__labelArea-a.__labelArea)
      .map(f => ({
        id:"country-label-"+f.__englishName,
        type:"country",
        name:f.__faName || f.__englishName,
        lat:f.__labelPoint[1],
        lng:f.__labelPoint[0],
        altitude:0.012,
        feature:f
      }));
  }

  function makeMapMarkers() {
    const result=[];
    if (typeof globeMarkerLocations !== "undefined") {
      const ownName=(typeof state!=="undefined" && (state.myCountry?.name || "")) || "";
      const ownAliases={"شوروی":"اتحاد جماهیر شوروی","ایالات متحده":"آمریکا","ایالات متحده آمریکا":"آمریکا","USA":"آمریکا","United States":"آمریکا","Germany":"آلمان","Iran":"ایران","Persia":"ایران","USSR":"اتحاد جماهیر شوروی"};
      const own=normalize(ownAliases[ownName]||aliases[ownName]||ownName);
      Object.entries(globeMarkerLocations).forEach(([country,loc]) => {
        const p=loc?.capital;
        if(!p || !Number.isFinite(Number(p[1])) || !Number.isFinite(Number(p[2]))) return;
        result.push({
          id:"capital-"+country,type:"capital",name:"Capital • "+displayCountryName(country),
          city:"Capital",country,lat:Number(p[1]),lng:Number(p[2]),altitude:0.018
        });
        // Show the classic atlas military emblems for every country.
        // These are map markers only and do not imply actual unit counts or ownership.
        {
          result.push({
            id:"own-ground-forces-"+country,type:"garrison",name:"Ground Forces",
            city:"Garrison",country,lat:Number(p[1])+0.42,lng:Number(p[2])+0.42,altitude:0.026
          });
          if(loc.airfield) result.push({
            id:"own-aircraft-"+country,type:"airfield",name:"Air Force",
            city:"Airfield",country,
            lat:Number(loc.airfield[1]),lng:Number(loc.airfield[2]),altitude:0.026
          });
          result.push({
            id:"own-missile-depot-"+country,type:"missile",name:"Missile Depot",
            city:"Missile Depot",country,lat:Number(p[1])+0.72,lng:Number(p[2])+0.72,altitude:0.026
          });
        }
      });
    }
    straits.forEach(item => result.push({
      ...item, type:"strait", city:item.name, country:"International Waters", altitude:0.022
    }));
    continentLabels.forEach(item => result.push({ ...item, country:"" }));
    wheatSites.forEach(item => result.push({
      ...item, city:item.name, country:item.region, altitude:0.022
    }));

    if (typeof globeOceanResourceLocations !== "undefined" && Array.isArray(globeOceanResourceLocations)) {
      globeOceanResourceLocations.forEach(item => {
        // Keep ocean deposits offshore-only; iron and uranium mines are placed on land below.
        if(item.resourceType !== "oil") return;
        result.push({
          id:item.id, type:"oil", name:item.name, city:item.name,
          country:"Ocean Region", region:"Offshore resource zone",
          siteType:"field", lat:Number(item.lat), lng:Number(item.lng), altitude:0.022
        });
      });
    }
    namedResourceSites.forEach(item => result.push({
      ...item, city:item.name, country:item.region, altitude:0.022
    }));
    return result;
  }

  function markerIconMarkup(type) {
    const icons = {
      strait: '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M2.5 7.5c2.1-2 4.2-2 6.3 0s4.2 2 6.3 0 4.2-2 6.4 0M2.5 12c2.1-2 4.2-2 6.3 0s4.2 2 6.3 0 4.2-2 6.4 0M2.5 16.5c2.1-2 4.2-2 6.3 0s4.2 2 6.3 0 4.2-2 6.4 0" fill="none" stroke="#a9efff" stroke-width="1.8" stroke-linecap="round"/></svg>',
      oil: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M4 20h16M6 20l5-15h2l5 15M8 14h8M9.5 10h5M10.5 6h3M12 3V1.8M4.5 14h15M7 17h10" fill="none" stroke="#ffe0a2" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"/><path d="M10 20v-3h4v3" fill="#ffb64f" stroke="#fff0c2" stroke-width=".8"/></svg>',
      iron: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="m3 9 4-5h10l4 5-4 4H7Z" fill="#f3c45d" stroke="#fff0b0" stroke-width="1.1" stroke-linejoin="round"/><path d="M7 13h10v5l-4 3H3v-6Z" fill="#b77b2d" stroke="#ffe4a0" stroke-width="1.1" stroke-linejoin="round"/><path d="m7 13-4 2m14-2 4-4v5l-4 4" fill="#8d5b22" stroke="#ffe4a0" stroke-width=".8"/></svg>',
      wheat: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 22V4M12 9C8 8 6 5 7 2c3 0 5 3 5 7ZM12 13C8 13 5 10 5 7c4 0 7 2 7 6ZM12 17c4 0 7-3 7-6-4 0-7 2-7 6ZM12 11c4 0 6-2 6-5-4 0-6 2-6 5Z" fill="#f3c55f" stroke="#fff0b0" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 22h8" stroke="#b48b3a" stroke-width="1.4" stroke-linecap="round"/></svg>'
    };
    if(icons[type]) return icons[type];
    if(typeof globeResourceIcon==="function") return globeResourceIcon(type,18);
    return '<span aria-hidden="true">☢</span>';
  }

  function makeElement(item) {
    const el=document.createElement(["country","continent"].includes(item.type) ? "div" : "button");
    if(item.type==="country" || item.type==="continent") {
      el.className=item.type==="country" ? "waa-earth-country-label" : "waa-earth-continent-label";
      el.dataset.labelId=item.id;
      el.textContent=item.name;
      el.setAttribute("aria-label",item.name);
      el.style.pointerEvents="none";
      return el;
    }

    el.type="button";
    el.className="waa-earth-marker waa-earth-marker-"+item.type;
    el.setAttribute("aria-label",item.name);
    el.title=item.name;

    if(item.type==="capital") {
      el.innerHTML='<span class="waa-earth-marker-dot">★</span>';
    } else if(item.type==="garrison") {
      el.classList.add("waa-earth-marker-ground");
      el.innerHTML='<span class="waa-earth-marker-dot">'+(typeof globeGroundTankIcon==="function"?globeGroundTankIcon():"🛡️")+'</span>';
    } else if(item.type==="airfield") {
      el.classList.add("waa-earth-marker-aircraft");
      el.innerHTML='<span class="waa-earth-marker-dot"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M21.5 3.2c-.5-.5-1.3-.5-1.9-.1L14 7.2 5.8 4.7 3.7 6.1l6.5 4.3-3.8 3.2-3-.6-1.3 1.1 3.7 2.2 2.2 3.7 1.1-1.3-.6-3 3.2-3.8 4.3 6.5 1.4-2.1-2.5-8.2 4.1-5.6c.5-.7.4-1.5-.1-2z" fill="#e9fbff" stroke="#55b9d8" stroke-width=".8" stroke-linejoin="round"/></svg></span>';
    } else if(item.type==="missile") {
      el.classList.add("waa-earth-marker-missile");
      el.innerHTML='<span class="waa-earth-marker-dot">'+(typeof globeMissileIcon==="function"?globeMissileIcon():"🚀")+'</span>';
    } else if(["strait","oil","iron","uranium","wheat"].includes(item.type)) {
      el.innerHTML='<span class="waa-earth-marker-dot waa-earth-marker-svg">'+markerIconMarkup(item.type)+'</span>';
    } else {
      el.innerHTML='<span class="waa-earth-marker-dot">•</span>';
    }

    el.addEventListener("click",event => {
      event.preventDefault();
      event.stopPropagation();
      showMapInfo(item);
    });
    return el;
  }


  function displayCountryName(country) {
    const key=normalize(country);
    const feature=features.find(f=>normalize(f.__faName)===key || normalize(f.__englishName)===key);
    return feature?.__englishName || String(country || "Unknown Territory");
  }

  function showMapInfo(item) {
    const box=$("globeCountryInfo");
    if(!box) return;
    box.replaceChildren();

    const countryLabel=displayCountryName(item.country);
    const category=item.type==="capital" ? "Capital" :
      item.type==="garrison" ? "Ground Forces" :
      item.type==="airfield" ? "Air Force" :
      item.type==="missile" ? "Missile Depot" :
      item.type==="wheat" ? "Food • Wheat Fields" :
      item.type==="continent" ? "Continent" :
      item.type==="strait" ? "International Strait" :
      item.type==="oil" ? (item.siteType==="platform" ? "Offshore Oil Platform" : "Oil Field") :
      item.type==="iron" ? "Iron Mine" : "Uranium Mine";
    const title=document.createElement("strong");
    title.textContent=item.type==="capital" ? countryLabel+" • "+category :
      ["garrison","airfield","missile"].includes(item.type) ? countryLabel+" • "+category :
      category+" • "+item.name;
    title.style.cssText="display:block;color:#ffe29a;font-size:15px;margin-bottom:8px;";

    const detail=document.createElement("div");
    const defaultDetails={
      capital:"Geographic capital marker.",
      garrison:"Your country's ground-forces marker.",
      airfield:"Your country's airfield marker.",
      missile:"Your country's strategic unit marker.",
      strait:"A named maritime passage connecting major sea regions.",
      oil:"Oil production and offshore platform region.",
      iron:"Iron-ore mining and deposit region.",
      uranium:"Uranium mining and deposit region.",
      wheat:"Food resource • wheat-growing agricultural region.",
      continent:"Geographic continent label."
    };
    detail.textContent=item.description || defaultDetails[item.type] || "Geographic map marker.";
    detail.style.cssText="color:#e2f5ff;font-size:12px;line-height:1.9;";

    const meta=document.createElement("small");
    const lat=Number(item.lat),lng=Number(item.lng);
    const coord=(value,pos,neg)=>Math.abs(value).toFixed(2)+"° "+(value>=0?pos:neg);
    const parts=[];
    if(item.region) parts.push(item.region);
    else if(item.country && !["International Waters","Ocean Region"].includes(item.country)) parts.push(item.country);
    if(Number.isFinite(lat)&&Number.isFinite(lng)) parts.push(coord(lat,"N","S")+" · "+coord(lng,"E","W"));
    meta.textContent=parts.join("  •  ");
    meta.style.cssText="display:block;margin-top:8px;color:#92c9dc;font-size:10px;line-height:1.7;";

    box.append(title,detail);
    if(meta.textContent) box.appendChild(meta);
  }

  function showCountryInfo(feature) {
    if(!feature) return;
    const box=$("globeCountryInfo");
    if(box) {
      box.replaceChildren();
      const heading=document.createElement("strong");
      heading.textContent=feature.__englishName || feature.__faName || "Country";
      heading.style.cssText="display:block;color:#ffe29a;font-size:15px;margin-bottom:8px;";
      const detail=document.createElement("div");
      const location=(typeof globeMarkerLocations!=="undefined" && globeMarkerLocations[feature.__faName]) || null;
      detail.textContent="Historical territory"+(location?.capital?.[0] ? " • Capital marker available" : "");
      detail.style.cssText="color:#e2f5ff;font-size:12px;line-height:2;";
      box.append(heading,detail);
    }
    const status=$("globeStatusText");
    if(status) status.textContent="Selected territory: "+(feature.__englishName || "Country");
  }

  function selectFeature(feature) {
    if(!feature || !globe) return;
    selectedFeature=feature;
    globe.polygonCapColor(f => f===selectedFeature ? "rgba(255,211,125,0.22)" : "rgba(4,22,39,0.025)");
    globe.polygonStrokeColor(f => f===selectedFeature ? "rgba(255,224,145,0.98)" : "rgba(250,254,255,0.90)");
    showCountryInfo(feature);
  }

  function focusFeature(feature) {
    if(!feature || !globe) return;
    const [lng,lat]=feature.__labelPoint || [0,0];
    globe.pointOfView({lat,lng,altitude:1.48},850);
    selectFeature(feature);
  }

  function fillSearchResults(query) {
    const box=$("globeSearchResults"), q=normalize(query);
    if(!box) return;
    box.replaceChildren();
    if(!q) return;

    const found=features.filter(feature => {
      const location=(typeof globeMarkerLocations!=="undefined" && globeMarkerLocations[feature.__faName]) || null;
      const values=[feature.__englishName].filter(Boolean);
      return values.some(value => String(value).toLocaleLowerCase("en").includes(String(query).trim().toLocaleLowerCase("en")));
    }).slice(0,8);

    if(!found.length) {
      const empty=document.createElement("div");
      empty.className="atlas-search-empty";
      empty.textContent="No territory found with that name.";
      box.appendChild(empty);
      return;
    }

    found.forEach(feature => {
      const button=document.createElement("button");
      button.type="button";
      button.className="atlas-search-result";
      const title=document.createElement("strong");
      title.textContent=feature.__englishName || feature.__faName;
      const sub=document.createElement("small");
      const loc=(typeof globeMarkerLocations!=="undefined" && globeMarkerLocations[feature.__faName]) || null;
      sub.textContent=feature.__englishName;
      button.append(title,sub);
      button.addEventListener("click",() => {
        focusFeature(feature);
        box.replaceChildren();
      });
      box.appendChild(button);
    });
  }

  async function loadGeoJson() {
    const urls=[
      "https://cdn.jsdelivr.net/gh/aourednik/historical-basemaps@master/geojson/world_1938.geojson",
      "https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1938.geojson"
    ];
    let lastError=null;
    for(const url of urls) {
      try {
        const response=await fetch(url,{mode:"cors",cache:"force-cache"});
        if(!response.ok) throw new Error("HTTP "+response.status);
        const data=await response.json();
        if(data?.features?.length) return data;
      } catch(error) { lastError=error; }
    }
    throw lastError || new Error("Historical country borders could not be loaded.");
  }

  let labelLayoutFrame=0,labelLayoutTimer=0,lastLabelLayoutAt=0;
  const labelElementById=new Map();
  function scheduleCountryLabelLayout() {
    if(labelLayoutFrame || labelLayoutTimer) return;
    labelLayoutFrame=requestAnimationFrame(()=>{
      labelLayoutFrame=0;
      if(!globe) return;
      const now=performance.now();
      const wait=520-(now-lastLabelLayoutAt);
      if(wait>0) {
        labelLayoutTimer=setTimeout(()=>{
          labelLayoutTimer=0;
          scheduleCountryLabelLayout();
        },wait);
        return;
      }
      lastLabelLayoutAt=now;
      const host=$("worldGlobe");
      if(!host) return;
      const cellSize=92, buckets=new Map();
      const altitude=Number(globe.pointOfView().altitude || 1.72);
      const minArea=altitude>1.45?0.34:altitude>1.05?0.11:altitude>0.78?0.026:0.006;
      for(const item of labels) {
        if((item.feature?.__labelArea||0)<minArea) {
          const hidden=labelElementById.get(item.id);
          if(hidden) hidden.style.visibility="hidden";
          continue;
        }
        const el=labelElementById.get(item.id);
        if(!el) continue;
        if(el.style.opacity==="0"){el.style.visibility="hidden";continue;}
        const point=globe.getScreenCoords(item.lat,item.lng,item.altitude||0.012);
        if(!point || !Number.isFinite(point.x) || !Number.isFinite(point.y) ||
           point.x<0 || point.y<0 || point.x>host.clientWidth || point.y>host.clientHeight) {
          el.style.visibility="hidden";continue;
        }
        const w=Math.max(16,el.offsetWidth||32),h=Math.max(10,el.offsetHeight||13);
        const box={l:point.x-w/2-7,r:point.x+w/2+7,t:point.y-h/2-5,b:point.y+h/2+5};
        const x0=Math.floor(box.l/cellSize),x1=Math.floor(box.r/cellSize);
        const y0=Math.floor(box.t/cellSize),y1=Math.floor(box.b/cellSize);
        let overlap=false;
        for(let x=x0;x<=x1&&!overlap;x++) for(let y=y0;y<=y1&&!overlap;y++) {
          const bucket=buckets.get(x+":"+y)||[];
          overlap=bucket.some(o=>box.l<o.r&&box.r>o.l&&box.t<o.b&&box.b>o.t);
        }
        el.style.visibility=overlap?"hidden":"visible";
        if(!overlap) for(let x=x0;x<=x1;x++) for(let y=y0;y<=y1;y++) {
          const key=x+":"+y;
          if(!buckets.has(key)) buckets.set(key,[]);
          buckets.get(key).push(box);
        }
      }
    });
  }

  function syncZoomLabel() {
    const label=$("atlasZoomValue");
    if(!label || !globe) return;
    const altitude=Number(globe.pointOfView().altitude || 1.72);
    const percent=Math.max(50,Math.min(240,Math.round(172/altitude*100)));
    label.textContent=percent.toLocaleString("en-US")+"%";
  }

  function bindControls() {
    $("atlasZoomIn")?.addEventListener("click",() => {
      if(!globe) return;
      const view=globe.pointOfView();
      globe.pointOfView({altitude:Math.max(0.72,Number(view.altitude||1.8)*0.82)},300);
      setTimeout(syncZoomLabel,320);
    });
    $("atlasZoomOut")?.addEventListener("click",() => {
      if(!globe) return;
      const view=globe.pointOfView();
      globe.pointOfView({altitude:Math.min(5,Number(view.altitude||1.8)*1.22)},300);
      setTimeout(syncZoomLabel,320);
    });
    $("globeReset")?.addEventListener("click",() => {
      if(!globe) return;
      selectedFeature=null;
      globe.polygonCapColor(()=>"rgba(4,22,39,0.025)");
      globe.polygonStrokeColor(()=>"rgba(250,254,255,0.90)");
      globe.pointOfView({lat:20,lng:24,altitude:1.72},700);
      setTimeout(syncZoomLabel,720);
      const status=$("globeStatusText");
      if(status) status.textContent="Earth overview • 1938";
    });

    const input=$("globeSearchInput");
    const button=$("globeSearchButton");
    if(input && !input.dataset.threeGlobeBound) {
      input.dataset.threeGlobeBound="1";
      input.addEventListener("input",() => fillSearchResults(input.value));
      input.addEventListener("keydown",event => {
        if(event.key==="Enter") {
          const first=$("globeSearchResults")?.querySelector("button");
          first?.click();
        }
      });
    }
    if(button && !button.dataset.threeGlobeBound) {
      button.dataset.threeGlobeBound="1";
      button.addEventListener("click",() => fillSearchResults(input?.value || ""));
    }
  }

  function updateDimensions() {
    if(!globe) return;
    const host=$("worldGlobe");
    if(!host) return;
    const width=Math.max(280,Math.floor(host.clientWidth));
    const height=Math.max(360,Math.floor(host.clientHeight));
    globe.width(width).height(height);
    scheduleCountryLabelLayout();
  }

  const GLOBE_BUILD_ID = "waa-three-earth-20261220-v2";

  async function initializeThreeEarthGlobe() {
    const host=$("worldGlobe");
    if(!host) return;

    // Drop any canvas/DOM left by an older globe renderer before starting this build.
    if(host.dataset.waaGlobeBuild !== GLOBE_BUILD_ID) {
      host.replaceChildren();
      host.dataset.waaGlobeBuild = GLOBE_BUILD_ID;
      isReady = false;
      globe = null;
      selectedFeature = null;
      labelElementById.clear();
    }
    if(isReady || isLoading) return;
    if(typeof Globe!=="function") {
      const status=$("globeStatusText");
      if(status) status.textContent="The 3D globe engine could not be loaded. Check your connection.";
      host.innerHTML='<div class="waa-atlas-loading">The 3D globe engine is unavailable.</div>';
      return;
    }

    isLoading=true;
    const status=$("globeStatusText");
    const error=$("globeError");
    if(error) { error.hidden=true; error.textContent=""; }
    if(status) status.textContent="Building the 3D globe and loading country borders...";
    host.innerHTML='<div class="waa-atlas-loading">Loading 3D Earth…</div>';

    try {
      const geo=await loadGeoJson();
      features=buildCountryData(geo);
      labels=makeCountryLabels(features);
      markers=makeMapMarkers();

      host.replaceChildren();
      const waterStyle=document.createElement("style");
      waterStyle.id="waa-globe-deep-ocean-performance";
      waterStyle.textContent="#mapPage #worldGlobe.waa-three-earth{background:radial-gradient(ellipse at 48% 42%,#0b5b8f 0%,#06436e 42%,#032746 76%,#010b19 100%)!important}#mapPage #worldGlobe.waa-three-earth canvas{filter:saturate(1.62) contrast(1.10) brightness(.98)!important}#mapPage .waa-earth-country-label{direction:rtl!important;unicode-bidi:plaintext!important;font-family:Tahoma,Arial,sans-serif!important}#mapPage .waa-earth-continent-label{color:rgba(226,244,255,.82)!important;font:800 12px/1.4 Tahoma,Arial,sans-serif!important;white-space:nowrap!important;text-shadow:0 1px 5px #00101e,0 0 10px #00101e!important;pointer-events:none!important;opacity:.82!important}#mapPage .waa-earth-marker-wheat{width:27px!important;height:27px!important;min-width:27px!important;min-height:27px!important;border-radius:9px!important;border-color:#f6d46f!important;background:linear-gradient(145deg,#655018,#d4a52c)!important;color:#fff4bb!important;box-shadow:0 0 12px #f4c84c77!important}";
      if(!document.getElementById(waterStyle.id)) document.head.appendChild(waterStyle);
      globe=new Globe(host,{animateIn:false,waitForGlobeReady:true})
        .width(Math.max(280,host.clientWidth))
        .height(Math.max(360,host.clientHeight))
        .backgroundColor("rgba(0,0,0,0)")
        .globeImageUrl(EARTH_TEXTURE)
        .bumpImageUrl(BUMP_TEXTURE)
        .backgroundImageUrl(SKY_TEXTURE)
        .showAtmosphere(true)
        .atmosphereColor("#4fc3ff")
        .atmosphereAltitude(0.20)
        .showGraticules(false)
        .polygonsData(features)
        .polygonGeoJsonGeometry(feature=>feature.geometry)
        .polygonCapColor(()=>"rgba(4,22,39,0.025)")
        .polygonSideColor(()=>"rgba(0,0,0,0)")
        .polygonStrokeColor(()=>"rgba(244,252,255,0.78)")
        .polygonAltitude(0.0008)
        .polygonCapCurvatureResolution(6)
        .polygonsTransitionDuration(0)
        .onPolygonClick(feature=>selectFeature(feature))
        .htmlElementsData(labels.concat(markers))
        .htmlLat(item=>item.lat)
        .htmlLng(item=>item.lng)
        .htmlAltitude(item=>item.altitude ?? 0.012)
        .htmlElement(item=>{
          const element=makeElement(item);
          if(item.type==="country") labelElementById.set(item.id,element);
          return element;
        })
        .htmlTransitionDuration(0)
        .htmlElementVisibilityModifier((element,isVisible) => {
          element.style.opacity=isVisible ? "1" : "0";
          element.style.pointerEvents=isVisible ? (element.classList.contains("waa-earth-marker") ? "auto" : "none") : "none";
        });

      const renderer=globe.renderer?.();
      if(renderer?.setPixelRatio) {
        const mobile=window.matchMedia?.("(max-width: 700px)")?.matches || false;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobile?0.72:0.88));
      }
      const controls=globe.controls();
      controls.enableDamping=false;
      controls.dampingFactor=0.065;
      controls.rotateSpeed=0.58;
      controls.zoomSpeed=0.78;
      controls.enablePan=false;
      controls.autoRotate=false;
      controls.minDistance=118;
      controls.maxDistance=480;

      globe.pointOfView({lat:20,lng:24,altitude:1.72},0);

      if(typeof globeRuntime!=="undefined") {
        globeRuntime.globe=globe;
        globeRuntime.features=features;
        globeRuntime.countries=features.map(feature=>feature.__country);
        globeRuntime.markerData=[];
        globeRuntime.started=true;
        globeRuntime.loading=false;
        globeRuntime.paused=false;
      }

      const legendRows=host.parentElement?.querySelectorAll(".globe-legend");
      if(legendRows?.length>1) legendRows[1].innerHTML='<span>🌊 Straits</span><span>🛢️ Oil Platforms</span><span>🪙 Iron Mines</span><span>☢️ Uranium Mines</span><span>🌾 Wheat Fields</span>';
      bindControls();
      updateDimensions();
      scheduleCountryLabelLayout();
      controls.addEventListener("change",scheduleCountryLabelLayout);
      if(typeof globe.onGlobeReady==="function") globe.onGlobeReady(scheduleCountryLabelLayout);
      syncZoomLabel();
      if(resizeObserver) resizeObserver.disconnect();
      if(typeof ResizeObserver!=="undefined") {
        resizeObserver=new ResizeObserver(updateDimensions);
        resizeObserver.observe(host);
      } else {
        window.addEventListener("resize",updateDimensions,{passive:true});
      }

      isReady=true;
      if(status) status.textContent="3D Earth ready • "+features.length+" territories • Touch rotation enabled";
      const progress=$("globeProgressWrap");
      if(progress) progress.hidden=true;
      const resourceStatus=$("globeResourceStatus");
      if(resourceStatus) resourceStatus.textContent=markers.length+" map points • straits, oil platforms, iron mines, uranium deposits and wheat fields";
      const info=$("globeCountryInfo");
      if(info) info.textContent="Rotate the globe. Select a country or marker to view its information.";
    } catch(errorValue) {
      console.error("3D Earth globe:",errorValue);
      if(status) status.textContent="The 3D globe failed to load.";
      if(error) {
        error.hidden=false;
        error.textContent="Globe error: "+String(errorValue?.message || errorValue);
      }
      host.innerHTML='<div class="waa-atlas-loading">Could not load the 3D globe. Check your connection and reopen the map.</div>';
      if(typeof globeRuntime!=="undefined") {
        globeRuntime.started=false;
        globeRuntime.loading=false;
        globeRuntime.globe=null;
      }
    } finally {
      isLoading=false;
    }
  }

  // Replace the former flat SVG initializer with the actual WebGL globe.
  window.initializeWorldGlobe=initializeThreeEarthGlobe;
  window.focusGlobeCountry=country => {
    if(!globe || !country) return;
    const feature=features.find(item=>item.__country===country ||
      normalize(item.__faName)===normalize(country?.name?.common || country?.name) ||
      normalize(item.__englishName)===normalize(country?.historicName));
    if(feature) focusFeature(feature);
  };

  // Keep the 3D map independent of the old flat-map and combat-overlay renderer.
  // This screen only needs geographic points, country borders and labels.
  window.updateGlobeForceOverlay=()=>{};
  window.refreshGlobeForceMarkers=async()=>{};
  window.refreshGlobeAirMissionRoutes=async()=>{};

  if(document.readyState==="loading") {
    document.addEventListener("DOMContentLoaded",() => {
      if($("mapPage")?.classList.contains("active")) initializeThreeEarthGlobe();
    },{once:true});
  } else if($("mapPage")?.classList.contains("active")) {
    initializeThreeEarthGlobe();
  }
})();

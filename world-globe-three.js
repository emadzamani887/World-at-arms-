/* World at Arms — optimized interactive 3D Earth globe.
   Country labels are English, anchored to their territory, and collision-filtered. */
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
    { id:"strait-malacca", name:"Strait of Malacca", lat:2.5, lng:101.2 }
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
        name:f.__englishName,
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
        // The current viewer sees the original game's military emblems on their own country.
        if(own && normalize(country)===own) {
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

    if (typeof globeOceanResourceLocations !== "undefined" && Array.isArray(globeOceanResourceLocations)) {
      globeOceanResourceLocations.forEach(item => {
        const type = item.resourceType === "oil" ? "oil" :
          item.resourceType === "iron" ? "iron" : "uranium";
        result.push({
          id:item.id, type, name:item.name, city:item.name,
          country:"Ocean Region", lat:Number(item.lat), lng:Number(item.lng), altitude:0.022
        });
      });
    }
    return result;
  }

  function makeElement(item) {
    const el=document.createElement(item.type==="country" ? "div" : "button");
    if(item.type==="country") {
      el.className="waa-earth-country-label";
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
    } else if(item.type==="strait") {
      el.innerHTML='<span class="waa-earth-marker-dot waa-earth-strait-icon">≋</span>';
    } else if(item.type==="oil") {
      el.innerHTML='<span class="waa-earth-marker-dot waa-earth-oil-icon">◆</span>';
    } else if(item.type==="iron") {
      el.innerHTML='<span class="waa-earth-marker-dot waa-earth-iron-icon">▰</span>';
    } else {
      el.innerHTML='<span class="waa-earth-marker-dot waa-earth-uranium-icon">☢</span>';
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
    const title=document.createElement("strong");
    title.textContent=item.type==="capital" ? countryLabel+" • Capital" :
      item.type==="garrison" ? countryLabel+" • Ground Forces" :
      item.type==="airfield" ? countryLabel+" • Air Force" :
      item.type==="missile" ? countryLabel+" • Missile Depot" :
      item.type==="strait" ? item.name :
      item.type==="oil" ? "Oil Platform • "+item.name :
      item.type==="iron" ? "Iron Deposit • "+item.name : "Uranium Site • "+item.name;
    title.style.cssText="display:block;color:#ffe29a;font-size:15px;margin-bottom:8px;";
    const detail=document.createElement("div");
    detail.textContent=item.type==="capital" ? "Geographic capital marker" :
      item.type==="garrison" ? "Your country's ground forces marker" :
      item.type==="airfield" ? "Your country's air force marker" :
      item.type==="missile" ? "Your country's missile depot marker" :
      item.type==="strait" ? "Sea passage and international strait" :
      "Ocean resource marker";
    detail.style.cssText="color:#e2f5ff;font-size:12px;line-height:2;";
    box.append(title,detail);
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
    globe.polygonStrokeColor(f => f===selectedFeature ? "rgba(255,224,145,0.98)" : "rgba(244,252,255,0.78)");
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
      globe.polygonStrokeColor(()=>"rgba(244,252,255,0.78)");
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

  async function initializeThreeEarthGlobe() {
    if(isReady || isLoading) return;
    const host=$("worldGlobe");
    if(!host) return;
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
      waterStyle.textContent="#mapPage #worldGlobe.waa-three-earth{background:radial-gradient(ellipse at 48% 42%,#07527d 0%,#06375d 42%,#031d38 76%,#010b19 100%)!important}#mapPage #worldGlobe.waa-three-earth canvas{filter:saturate(1.82) contrast(1.16) brightness(.79)!important}";
      if(!document.getElementById(waterStyle.id)) document.head.appendChild(waterStyle);
      globe=new Globe(host,{animateIn:false,waitForGlobeReady:true})
        .width(Math.max(280,host.clientWidth))
        .height(Math.max(360,host.clientHeight))
        .backgroundColor("rgba(0,0,0,0)")
        .globeImageUrl(EARTH_TEXTURE)
        .bumpImageUrl(BUMP_TEXTURE)
        .backgroundImageUrl(SKY_TEXTURE)
        .showAtmosphere(true)
        .atmosphereColor("#55c9ff")
        .atmosphereAltitude(0.17)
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
      if(resourceStatus) resourceStatus.textContent=markers.length+" geographic markers • capitals, sea routes and ocean resources";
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

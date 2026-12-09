/* WorldInWar — Fantasy 3D atlas
 * 55 fixed strategic markers: country capitals, straits, ocean resources and player-owned service emblems.
 * Player-country service symbols are shown as a compact overlay at its capital.
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const hostId = 'worldGlobe';
  const aliases = {
    'USSR':'اتحاد جماهیر شوروی','Germany':'آلمان','Poland':'لهستان','Czechoslovakia':'چکسلواکی',
    'Austria':'اتریش','Italy':'ایتالیا','Spain':'اسپانیا','France':'فرانسه',
    'United Kingdom':'بریتانیا','United States':'آمریکا','Japan':'ژاپن','China':'چین',
    'Iran':'ایران','Persia':'ایران','Turkey':'ترکیه','Yugoslavia':'یوگسلاوی',
    'Romania':'رومانی','Hungary':'مجارستان','Bulgaria':'بلغارستان','Greece':'یونان',
    'Afghanistan':'افغانستان','Iraq':'عراق','Saudi Arabia':'عربستان سعودی','Egypt':'مصر',
    'Netherlands':'هلند','Belgium':'بلژیک','Switzerland':'سوئیس','Sweden':'سوئد',
    'Norway':'نروژ','Finland':'فنلاند','Portugal':'پرتغال','Denmark':'دانمارک',
    'Ireland':'ایرلند','Canada':'کانادا','Mexico':'مکزیک','Brazil':'برزیل',
    'Argentina':'آرژانتین','Australia':'استرالیا','New Zealand':'نیوزیلند','India':'هند',
    'Siam':'سیام','Mongolia':'مغولستان','Manchuria':'منچوری',
    'Dutch East Indies':'هند شرقی هلند','French Indo-China':'هندوچین فرانسه',
    'Algeria (France)':'الجزایر','Belgian Congo':'کنگوی بلژیک',
    'Union of South Africa':'آفریقای جنوبی','Qatar':'قطر','Kuwait':'کویت',
    'Jordan':'اردن','Libya':'لیبی','Tunisia':'تونس','Albania':'آلبانی',
    'Chile':'شیلی','Colombia':'کلمبیا','Peru':'پرو','Venezuela':'ونزوئلا',
    'Uruguay':'اروگوئه','Paraguay':'پاراگوئه','Bolivia':'بولیوی','Ecuador':'اکوادور',
    'Cuba':'کوبا','Haiti':'هائیتی','Honduras':'هندوراس','Guatemala':'گواتمالا',
    'Nicaragua':'نیکاراگوئه','Panama':'پاناما','Costa Rica':'کاستاریکا',
    'El Salvador':'السالوادور','Dominican Republic':'جمهوری دومینیکن',
    'Liberia':'لیبریا','Sudan':'سودان','Nigeria':'نیجریه','Kenya':'کنیا',
    'Uganda':'اوگاندا','Togo':'توگو','Sierra Leone':'سیرالئون',
    'Philippines':'فیلیپین','Iceland':'ایسلند','Luxembourg':'لوکزامبورگ',
    'Estonia':'استونی','Latvia':'لتونی','Lithuania':'لیتوانی','Yemen':'یمن'
  };
  const palette = ['#9b9b70','#7fa38a','#8ca8b8','#b59a79','#a78e9c','#7faaa7','#c0aa72','#829a75','#b58b72','#8295a9','#a97872','#6f9b86'];
  const straits = [
    {id:'strait-hormuz',name:'تنگه هرمز',lat:26.566,lng:56.25,kind:'strait'},
    {id:'strait-suez',name:'کانال سوئز',lat:30.45,lng:32.35,kind:'strait'},
    {id:'strait-gibraltar',name:'تنگه جبل‌الطارق',lat:35.96,lng:-5.5,kind:'strait'},
    {id:'strait-bosphorus',name:'تنگه بسفر',lat:41.12,lng:29.08,kind:'strait'},
    {id:'strait-bab-el-mandeb',name:'تنگه باب‌المندب',lat:12.58,lng:43.33,kind:'strait'},
    {id:'strait-malacca',name:'تنگه مالاکا',lat:2.5,lng:101.2,kind:'strait'}
  ];
  let canvas, ctx, features = [], markers = [], yaw = -0.55, pitch = 0.12, zoom = 1, selectedFeature = null;
  let width = 0, height = 0, dpr = 1, dragging = false, moved = false, lastX = 0, lastY = 0, downX = 0, downY = 0, raf = 0;
  let paths = [];

  function normalize(s) {
    return String(s || '').replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/\s+/g,' ').trim().toLowerCase();
  }
  function countryLabel(feature) {
    const p = feature.properties || {};
    const en = String(p.NAME_EN || p.ADMIN || p.name || p.NAME || p.SOVEREIGNT || '').trim();
    let localized='';
    const iso2=String(p.ISO_A2 || p.ISO2 || p.iso_a2 || '').trim().toUpperCase();
    if(iso2 && iso2!=='-99'){
      try{localized=new Intl.DisplayNames(['fa'],{type:'region'}).of(iso2)||'';}catch(_){}
    }
    const fa=aliases[en] || aliases[String(p.NAME || '').trim()] || localized || en || 'کشور ناشناخته';
    return {en,fa};
  }
  function buildMarkers() {
    const capitalSource = (typeof globeMarkerLocations !== 'undefined') ? globeMarkerLocations : {};
    const ownName = (typeof state !== 'undefined' && state.myCountry && state.myCountry.name) || '';
    const ownId = (typeof state !== 'undefined' && state.myCountry && state.myCountry.id) || null;
    const capitals = Object.entries(capitalSource).map(([country, loc]) => ({
      id:'capital-' + country, name:'پایتخت ' + country, country, city:loc.capital && loc.capital[0] || 'پایتخت',
      lat:Number(loc.capital && loc.capital[1]), lng:Number(loc.capital && loc.capital[2]),
      kind:'capital', countryId:normalize(country) === normalize(ownName) ? ownId : null
    })).filter(m => Number.isFinite(m.lat) && Number.isFinite(m.lng));
    const own = capitals.find(m => normalize(m.country) === normalize(ownName));
    const ocean = (typeof globeOceanResourceLocations !== 'undefined') ? globeOceanResourceLocations : [];
    const quotas = own ? {oil:7,iron:7,uranium:6} : {oil:8,iron:8,uranium:8};
    const resources = [];
    ['oil','iron','uranium'].forEach(type => {
      ocean.filter(x => x.resourceType === type).slice(0,quotas[type]).forEach(x => resources.push({
        id:x.id, name:x.name, lat:Number(x.lat), lng:Number(x.lng), kind:'resource', resourceType:type
      }));
    });
    markers = capitals.concat(straits, resources).slice(0,55);
    if (own) {
      const loc = capitalSource[own.country];
      markers.push(
        {id:'own-garrison',name:'پادگان نیروهای کشور شما',country:own.country,countryId:ownId,lat:own.lat+0.9,lng:own.lng+0.65,kind:'garrison'},
        {id:'own-airfield',name:'فرودگاه کشور شما',country:own.country,countryId:ownId,lat:Number(loc.airfield && loc.airfield[1]),lng:Number(loc.airfield && loc.airfield[2]),kind:'airfield'},
        {id:'own-port',name:'بندر کشور شما',country:own.country,countryId:ownId,lat:Number(loc.port && loc.port[1]),lng:Number(loc.port && loc.port[2]),kind:'port'},
        {id:'own-missile-depot',name:'نماد انبار موشکی کشور شما',country:own.country,countryId:ownId,lat:own.lat-0.8,lng:own.lng+0.7,kind:'missile'}
      );
    }
  }
  function spherePoint(lat, lng) {
    const p = lat * Math.PI / 180, l = lng * Math.PI / 180;
    const x = Math.cos(p) * Math.sin(l + yaw);
    const y = Math.sin(p) * Math.cos(pitch) - Math.cos(p) * Math.cos(l + yaw) * Math.sin(pitch);
    const z = Math.sin(p) * Math.sin(pitch) + Math.cos(p) * Math.cos(l + yaw) * Math.cos(pitch);
    return {x,y,z};
  }
  function project(lat,lng) {
    const p = spherePoint(lat,lng);
    const radius = Math.min(width,height) * 0.425 * zoom;
    return {x:width*0.5+p.x*radius,y:height*0.51-p.y*radius,z:p.z,r:radius};
  }
  function traceRing(ring) {
    let open = false, count = 0;
    for (let i=0;i<ring.length;i++) {
      const pt = ring[i], q = project(Number(pt[1]),Number(pt[0]));
      if (q.z > -0.025) {
        if (!open) { ctx.moveTo(q.x,q.y); open = true; }
        else ctx.lineTo(q.x,q.y);
        count++;
      } else if (open) { ctx.closePath(); open = false; }
    }
    if (open) ctx.closePath();
    return count;
  }
  function featurePath(feature) {
    const g = feature.geometry;
    const polygons = !g ? [] : g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
    ctx.beginPath();
    let n=0;
    polygons.forEach(poly => (poly || []).forEach(ring => { if (ring && ring.length>2) n += traceRing(ring); }));
    return n;
  }
  function drawGrid(cx,cy,r) {
    ctx.save();
    ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
    ctx.strokeStyle='rgba(185,235,255,.16)';ctx.lineWidth=1;
    for(let lat=-60;lat<=60;lat+=30){
      ctx.beginPath();
      for(let lng=-180;lng<=180;lng+=3){const p=project(lat,lng);if(lng===-180)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}
      ctx.stroke();
    }
    for(let lng=-150;lng<=180;lng+=30){
      ctx.beginPath();
      for(let lat=-88;lat<=88;lat+=3){const p=project(lat,lng);if(lat===-88)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y);}
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawIcon(marker,x,y,size) {
    ctx.save();ctx.translate(x,y);ctx.scale(size/30,size/30);
    ctx.shadowColor='rgba(0,0,0,.42)';ctx.shadowBlur=7;ctx.shadowOffsetY=3;
    let badge='#173b58';
    if(marker.kind==='resource')badge=marker.resourceType==='oil'?'#d85b31':marker.resourceType==='iron'?'#788c9b':'#299c70';
    else if(marker.kind==='strait')badge='#168eb0';
    else if(marker.kind==='capital')badge='#bd8c2c';
    else if(marker.kind==='garrison')badge='#168b70';
    ctx.fillStyle=badge;ctx.strokeStyle='rgba(255,255,255,.94)';ctx.lineWidth=1.8;
    ctx.beginPath();ctx.arc(0,0,13.2,0,Math.PI*2);ctx.fill();ctx.stroke();
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    if(marker.kind==='resource' && marker.resourceType==='oil'){
      const g=ctx.createLinearGradient(-7,-12,8,12);g.addColorStop(0,'#fff0a1');g.addColorStop(.45,'#ffad32');g.addColorStop(1,'#b63d14');
      ctx.fillStyle=g;ctx.strokeStyle='#fff0c4';ctx.beginPath();ctx.moveTo(0,-11);ctx.bezierCurveTo(-3,-6,-9,0,-9,5);ctx.arc(0,5,9,Math.PI,0);ctx.bezierCurveTo(9,0,3,-6,0,-11);ctx.fill();ctx.stroke();
    } else if(marker.kind==='resource' && marker.resourceType==='iron'){
      ctx.fillStyle='#b9c9d6';ctx.strokeStyle='#f3fbff';ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(-4,-10);ctx.lineTo(8,-10);ctx.lineTo(11,-5);ctx.lineTo(5,1);ctx.lineTo(-10,1);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#71899c';ctx.beginPath();ctx.moveTo(-10,2);ctx.lineTo(5,2);ctx.lineTo(11,-4);ctx.lineTo(11,7);ctx.lineTo(3,11);ctx.lineTo(-10,11);ctx.closePath();ctx.fill();ctx.stroke();
    } else if(marker.kind==='resource' && marker.resourceType==='uranium'){
      ctx.fillStyle='#7dff79';ctx.strokeStyle='#e3ffc4';ctx.beginPath();ctx.arc(0,0,10,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.fillStyle='#123c31';ctx.beginPath();ctx.arc(0,0,2.4,0,Math.PI*2);ctx.fill();
      for(let a=0;a<3;a++){ctx.save();ctx.rotate(a*Math.PI*2/3);ctx.beginPath();ctx.moveTo(-2,-3);ctx.lineTo(-5,-10);ctx.quadraticCurveTo(0,-13,5,-10);ctx.lineTo(2,-3);ctx.closePath();ctx.fillStyle='#b8ff65';ctx.fill();ctx.restore();}
    } else if(marker.kind==='strait'){
      ctx.strokeStyle='#63dcff';ctx.lineWidth=2.2;ctx.lineCap='round';
      for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(-10,k*5);ctx.bezierCurveTo(-5,k*5-4,0,k*5+4,5,k*5);ctx.bezierCurveTo(7,k*5-2,9,k*5-2,11,k*5);ctx.stroke();}
      ctx.strokeStyle='#effcff';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(0,10);ctx.stroke();
    } else if(marker.kind==='capital'){
      ctx.fillStyle='#ffdc78';ctx.strokeStyle='#fff4c2';ctx.lineWidth=1;
      ctx.beginPath();ctx.moveTo(0,-11);ctx.lineTo(3,-4);ctx.lineTo(11,-4);ctx.lineTo(5,1);ctx.lineTo(7,9);ctx.lineTo(0,5);ctx.lineTo(-7,9);ctx.lineTo(-5,1);ctx.lineTo(-11,-4);ctx.lineTo(-3,-4);ctx.closePath();ctx.fill();ctx.stroke();
    } else if(marker.kind==='garrison'){
      // Recreated original game's ground-force tank emblem.
      ctx.fillStyle='#d5e0d0';ctx.strokeStyle='#ffffff';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(-13,4);ctx.lineTo(13,4);ctx.lineTo(10,10);ctx.lineTo(-10,10);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#8fb18b';ctx.beginPath();ctx.moveTo(-11,1);ctx.lineTo(-6,-6);ctx.lineTo(7,-6);ctx.lineTo(13,3);ctx.lineTo(-13,3);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#c4d5bd';ctx.fillRect(-5,-9,9,4);ctx.strokeRect(-5,-9,9,4);
      ctx.strokeStyle='#e8f0df';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(2,-7);ctx.lineTo(13,-7);ctx.stroke();
      ctx.fillStyle='#263d35';[-8,8].forEach(x=>{ctx.beginPath();ctx.arc(x,7,2,0,Math.PI*2);ctx.fill();});
    } else if(marker.kind==='missile'){
      // Original game's detailed missile emblem.
      ctx.fillStyle='#e7edf4';ctx.strokeStyle='#ffffff';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(0,-13);ctx.quadraticCurveTo(-8,-5,-7,5);ctx.lineTo(0,12);ctx.lineTo(7,5);ctx.quadraticCurveTo(8,-5,0,-13);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.strokeStyle='#71879b';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(0,8);ctx.stroke();
      ctx.fillStyle='#8aa7bb';ctx.beginPath();ctx.moveTo(-7,1);ctx.lineTo(-13,7);ctx.lineTo(-12,12);ctx.lineTo(-4,7);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(7,1);ctx.lineTo(13,7);ctx.lineTo(12,12);ctx.lineTo(4,7);ctx.closePath();ctx.fill();ctx.stroke();
      ctx.fillStyle='#ffb24c';ctx.beginPath();ctx.moveTo(-3,9);ctx.lineTo(0,15);ctx.lineTo(3,9);ctx.closePath();ctx.fill();
      ctx.fillStyle='#d18b42';ctx.beginPath();ctx.arc(0,-1,2.2,0,Math.PI*2);ctx.fill();
    } else if(marker.kind==='airfield'){
      // Original game's airplane silhouette used by the former globe overlay.
      ctx.fillStyle='#e9fbff';ctx.strokeStyle='#55b9d8';ctx.lineWidth=.8;
      const planePath=new Path2D('M21.5 3.2c-.5-.5-1.3-.5-1.9-.1L14 7.2 5.8 4.7 3.7 6.1l6.5 4.3-3.8 3.2-3-.6-1.3 1.1 3.7 2.2 2.2 3.7 1.1-1.3-.6-3 3.2-3.8 4.3 6.5 1.4-2.1-2.5-8.2 4.1-5.6c.5-.7.4-1.5-.1-2z');
      ctx.save();ctx.scale(1.05,1.05);ctx.translate(-12,-12);ctx.fill(planePath);ctx.stroke(planePath);ctx.restore();
    } else if(marker.kind==='port'){
      ctx.strokeStyle='#ffe2a1';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(0,7);ctx.moveTo(-7,-5);ctx.lineTo(0,2);ctx.lineTo(7,-5);ctx.moveTo(-10,6);ctx.quadraticCurveTo(0,14,10,6);ctx.stroke();
    }
    ctx.restore();
  }
  // Photorealistic Blue Marble texture, reprojected onto the interactive sphere.
  let earthPixels=null, earthW=0, earthH=0, sphereBuffer=null, sphereCtx=null;
  function loadEarthTexture(){
    // Prefer a CORS-enabled NASA Blue Marble + cloud composite; keep a NASA-hosted fallback.
    const urls=[
      'https://clouds.matteason.co.uk/images/1024/earth.jpg',
      'https://assets.science.nasa.gov/content/dam/science/esd/eo/images/bmng/bmng-base/july/world.200407.3x5400x2700.jpg'
    ];
    let attempt=0;
    const loadNext=()=>{
      if(attempt>=urls.length){console.warn('Earth satellite texture unavailable; retaining shaded ocean fallback');return;}
      const img=new Image();
      img.crossOrigin='anonymous';
      img.onload=()=>{
        try{
          const tex=document.createElement('canvas');tex.width=1024;tex.height=512;
          const tctx=tex.getContext('2d',{willReadFrequently:true});
          tctx.drawImage(img,0,0,tex.width,tex.height);
          earthPixels=tctx.getImageData(0,0,tex.width,tex.height).data;
          earthW=tex.width;earthH=tex.height;render();
        }catch(err){console.warn('Earth texture CORS/read failed:',err);attempt++;loadNext();}
      };
      img.onerror=()=>{attempt++;loadNext();};
      img.src=urls[attempt];
    };
    loadNext();
  }
  function drawEarthTexture(cx,cy,r){
    if(!earthPixels)return;
    const size=384;
    if(!sphereBuffer){sphereBuffer=document.createElement('canvas');sphereBuffer.width=sphereBuffer.height=size;sphereCtx=sphereBuffer.getContext('2d',{willReadFrequently:true});}
    const frame=sphereCtx.createImageData(size,size),data=frame.data;
    const cp=Math.cos(pitch),sp=Math.sin(pitch),half=(size-1)/2;
    for(let py=0;py<size;py++)for(let px=0;px<size;px++){
      const nx=(px-half)/half,ny=(half-py)/half,rr=nx*nx+ny*ny,di=(py*size+px)*4;
      if(rr>1){data[di+3]=0;continue;}
      const nz=Math.sqrt(1-rr);
      const y0=ny*cp+nz*sp,z0=-ny*sp+nz*cp;
      const lat=Math.asin(Math.max(-1,Math.min(1,y0)));
      const lon=Math.atan2(nx,z0)-yaw;
      const u=((lon/(Math.PI*2)+.5)%1+1)%1;
      const v=Math.max(0,Math.min(.99999,.5-lat/Math.PI));
      const si=(Math.floor(v*earthH)*earthW+Math.floor(u*earthW))*4;
      const light=Math.max(.48,Math.min(1.2,.82+nz*.22+(-nx*.12+ny*.16)));
      data[di]=Math.min(255,earthPixels[si]*light);
      data[di+1]=Math.min(255,earthPixels[si+1]*light);
      data[di+2]=Math.min(255,earthPixels[si+2]*light);
      data[di+3]=255;
    }
    sphereCtx.putImageData(frame,0,0);
    ctx.drawImage(sphereBuffer,cx-r,cy-r,r*2,r*2);
  }
  function drawOceanTexture(cx,cy,r) {
    ctx.save();ctx.globalCompositeOperation='screen';
    for(let i=0;i<190;i++){
      const a=i*2.3999632297,rr=r*(.12+((i*37)%83)/100);
      const x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr*.72;
      const len=5+((i*13)%17),bend=Math.sin(i*1.7)*3;
      ctx.beginPath();ctx.moveTo(x-len,y);
      ctx.quadraticCurveTo(x,y+bend,x+len,y+Math.sin(i)*1.5);
      ctx.strokeStyle=i%4===0?'rgba(151,225,239,.16)':'rgba(80,176,207,.12)';
      ctx.lineWidth=i%5===0?1.35:.7;ctx.stroke();
    }
    const sheen=ctx.createRadialGradient(cx-r*.35,cy-r*.4,r*.05,cx,cy,r*1.05);
    sheen.addColorStop(0,'rgba(163,226,229,.13)');
    sheen.addColorStop(.58,'rgba(44,144,177,.025)');
    sheen.addColorStop(1,'rgba(0,20,48,.23)');
    ctx.fillStyle=sheen;ctx.fillRect(cx-r,cy-r,r*2,r*2);ctx.restore();
  }
  function pointInRing(lng,lat,ring) {
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const xi=Number(ring[i][0]),yi=Number(ring[i][1]),xj=Number(ring[j][0]),yj=Number(ring[j][1]);
      if(((yi>lat)!==(yj>lat))&&(lng<(xj-xi)*(lat-yi)/(yj-yi+1e-12)+xi))inside=!inside;
    }
    return inside;
  }
  function ringClearance(lng,lat,ring) {
    let best=Infinity;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const ax=Number(ring[j][0]),ay=Number(ring[j][1]),bx=Number(ring[i][0]),by=Number(ring[i][1]);
      const dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((lng-ax)*dx+(lat-ay)*dy)/(dx*dx+dy*dy+1e-12)));
      best=Math.min(best,Math.hypot(lng-(ax+t*dx),lat-(ay+t*dy)));
    }
    return best;
  }
  function buildCountryLabelAnchors() {
    features.forEach(f=>{
      const g=f.geometry;if(!g)return;
      const polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
      let chosen=null,bestArea=0;
      polys.forEach(poly=>{
        const ring=poly&&poly[0];if(!ring||ring.length<4)return;
        let minLng=180,maxLng=-180,minLat=90,maxLat=-90,area=0,cx=0,cy=0;
        for(let i=0,j=ring.length-1;i<ring.length;j=i++){
          const x=Number(ring[j][0]),y=Number(ring[j][1]),xx=Number(ring[i][0]),yy=Number(ring[i][1]);
          minLng=Math.min(minLng,xx);maxLng=Math.max(maxLng,xx);minLat=Math.min(minLat,yy);maxLat=Math.max(maxLat,yy);
          const cross=x*yy-xx*y;area+=cross;cx+=(x+xx)*cross;cy+=(y+yy)*cross;
        }
        const signedArea=area/2;area=Math.abs(signedArea);if(area<=bestArea)return;
        bestArea=area;
        let anchor=null;
        if(Math.abs(signedArea)>1e-9){
          const c=[cx/(6*signedArea),cy/(6*signedArea)];
          if(pointInRing(c[0],c[1],ring)&&!(poly.slice(1)||[]).some(h=>pointInRing(c[0],c[1],h)))anchor=c;
        }
        if(!anchor){
          let clearance=-1;
          for(let gy=1;gy<12;gy++)for(let gx=1;gx<12;gx++){
            const x=minLng+(maxLng-minLng)*gx/12,y=minLat+(maxLat-minLat)*gy/12;
            if(!pointInRing(x,y,ring))continue;
            if((poly.slice(1)||[]).some(h=>pointInRing(x,y,h)))continue;
            const d=ringClearance(x,y,ring);if(d>clearance){clearance=d;anchor=[x,y];}
          }
        }
        if(anchor)chosen={lng:anchor[0],lat:anchor[1],area,minLng,maxLng,minLat,maxLat};
      });
      if(chosen){f.__labelAnchor=chosen;f.__labelFa=countryLabel(f).fa;}
    });
    features.sort((a,b)=>(b.__labelAnchor?.area||0)-(a.__labelAnchor?.area||0));
  }
  function drawCountryLabels() {
    ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
    const occupied=[];
    features.forEach(f=>{
      const a=f.__labelAnchor,label=f.__labelFa;
      if(!a||!label||label==='کشور ناشناخته')return;
      const p=project(a.lat,a.lng);if(p.z<.20)return;
      const span=Math.max(a.maxLng-a.minLng,a.maxLat-a.minLat);
      const fontSize=Math.max(7,Math.min(10,7.1+Math.log2(1+a.area)*.28));
      ctx.font='800 '+fontSize+'px Vazirmatn, Tahoma, sans-serif';
      const tw=ctx.measureText(label).width+8,th=fontSize+7;
      const box={l:p.x-tw/2,r:p.x+tw/2,t:p.y-th/2,b:p.y+th/2};
      if(occupied.some(o=>box.l<o.r+3&&box.r>o.l-3&&box.t<o.b+3&&box.b>o.t-3))return;
      occupied.push(box);
      ctx.lineWidth=2.5;ctx.strokeStyle='rgba(5,24,39,.9)';ctx.fillStyle='rgba(255,255,255,.97)';
      ctx.strokeText(label,p.x,p.y,Math.max(28,Math.min(tw+8,span*2.2)));ctx.fillText(label,p.x,p.y,Math.max(28,Math.min(tw+8,span*2.2)));
    });
    ctx.restore();
  }
  function render() {
    if(!canvas || !ctx) return;
    const w=width,h=height,cx=w/2,cy=h*.51,r=Math.min(w,h)*.425*zoom;
    ctx.clearRect(0,0,w,h);
    const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#06182e');bg.addColorStop(.55,'#0b3453');bg.addColorStop(1,'#071b32');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const glow=ctx.createRadialGradient(cx,cy,r*.15,cx,cy,r*1.4);glow.addColorStop(0,'rgba(49,184,220,.18)');glow.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.shadowColor='#26c8ff';ctx.shadowBlur=30;ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);
    const ocean=ctx.createRadialGradient(cx-r*.34,cy-r*.38,r*.06,cx,cy,r*1.08);ocean.addColorStop(0,'#287f9e');ocean.addColorStop(.28,'#17698c');ocean.addColorStop(.62,'#105477');ocean.addColorStop(.86,'#0a3b61');ocean.addColorStop(1,'#062642');ctx.fillStyle=ocean;ctx.fill();ctx.restore();
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.clip();
    drawEarthTexture(cx,cy,r);
    // The satellite image already contains ocean color and clouds; avoid artificial wireframe strokes.
    paths=[];
    features.forEach((f,i)=>{
      const count=featurePath(f);if(count<3)return;
      const color=palette[i%palette.length];
      ctx.fillStyle=color;ctx.globalAlpha=.13;ctx.fill('evenodd');
      ctx.globalAlpha=1;ctx.strokeStyle='rgba(244,252,255,.88)';ctx.lineWidth=Math.max(.65,r/380);ctx.stroke();
      if(selectedFeature===f){ctx.strokeStyle='#fff1a1';ctx.lineWidth=2.5;ctx.stroke();}
      paths.push({feature:f});
    });
    // No latitude/longitude mesh: the reference globe uses natural satellite imagery.
    drawCountryLabels();
    ctx.restore();
    ctx.save();ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle='rgba(134,233,255,.95)';ctx.lineWidth=2;ctx.stroke();
    ctx.beginPath();ctx.ellipse(cx-r*.18,cy-r*.8,r*.46,r*.09,-.16,Math.PI,Math.PI*2);ctx.strokeStyle='rgba(255,255,255,.15)';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    markers.forEach(m=>{
      const p=project(m.lat,m.lng);if(p.z<=.035)return;
      const size=m.kind==='capital'?23:m.kind==='strait'?21:22;
      drawIcon(m,p.x,p.y,size);
    });
    const vignette=ctx.createRadialGradient(cx,cy,r*.75,cx,cy,r*1.3);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(1,'rgba(0,0,0,.38)');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
  }
  function scheduleRender(){if(raf)return;raf=requestAnimationFrame(()=>{raf=0;render();});}
  function resize() {
    if(!canvas)return;
    const rect=canvas.getBoundingClientRect();dpr=Math.min(1.5,window.devicePixelRatio||1);
    width=Math.max(280,rect.width);height=Math.max(340,rect.height);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);render();
  }
  function setInfo(title, lines) {
    const box=$('globeCountryInfo');if(!box)return;
    box.replaceChildren();
    const h=document.createElement('strong');h.textContent=title;h.style.cssText='display:block;color:#ffe29a;font-size:15px;margin-bottom:8px;';
    box.appendChild(h);
    lines.forEach(line=>{const p=document.createElement('div');p.textContent=line;p.style.cssText='color:#e2f5ff;font-size:12px;line-height:2;';box.appendChild(p);});
  }
  function selectMarker(m) {
    if (typeof globeRuntime !== 'undefined' && globeRuntime.stationTargetMode && ['capital','airfield','port'].includes(m.kind) && typeof completeGlobeStationTarget === 'function') {
      completeGlobeStationTarget(m);
      return;
    }
    if(m.kind==='resource') {
      const names={oil:'سکوی نفتی',iron:'معدن آهن',uranium:'معدن اورانیوم'};
      setInfo(m.name,['نوع نقطه: '+names[m.resourceType],'موقعیت: '+m.lat.toFixed(2)+'° ، '+m.lng.toFixed(2)+'°','این نشانگر برای نمایش و مدیریت منابع نقشه است.']);
    } else if(m.kind==='strait') {
      setInfo(m.name,['نوع: آبراه و تنگه بین‌المللی','موقعیت: '+m.lat.toFixed(2)+'° ، '+m.lng.toFixed(2)+'°','وضعیت: قابل مشاهده روی نقشه']);
    } else {
      setInfo(m.name,['کشور: '+(m.country||'—'),'موقعیت: '+m.lat.toFixed(2)+'° ، '+m.lng.toFixed(2)+'°',m.kind==='missile'?'نماد نمایشی تأسیسات؛ بدون کنترل هدف‌گیری یا شلیک.':'نشانگر اطلاعاتی کشور و زیرساخت.']);
    }
  }
  function selectCountryAt(x,y) {
    for(let i=features.length-1;i>=0;i--){
      const f=features[i];featurePath(f);
      if(ctx.isPointInPath(x,y,'evenodd')){
        selectedFeature=f;const label=countryLabel(f);
        const capital=(typeof globeMarkerLocations!=='undefined' && globeMarkerLocations[label.fa]?.capital?.[0])||'در داده تاریخی ثبت نشده';
        setInfo(label.fa,['نام تاریخی: '+label.en,'پایتخت: '+capital,'برای دیدن نقاط دیگر، نشانگرهای روی کره را انتخاب کن.']);
        const status=$('globeStatusText');if(status)status.textContent='کشور انتخاب‌شده: '+label.fa;
        render();return true;
      }
    }
    return false;
  }
  function pointerDown(e) { dragging=true;moved=false;downX=lastX=e.clientX;downY=lastY=e.clientY;canvas.setPointerCapture(e.pointerId); }
  function pointerMove(e) {
    if(!dragging)return;
    const dx=e.clientX-lastX,dy=e.clientY-lastY;
    if(Math.abs(e.clientX-downX)+Math.abs(e.clientY-downY)>5)moved=true;
    yaw+=dx/(Math.min(width,height)*.425*zoom);
    pitch=Math.max(-1.15,Math.min(1.15,pitch+dy/(Math.min(width,height)*.425*zoom)));
    lastX=e.clientX;lastY=e.clientY;scheduleRender();
  }
  function pointerUp(e) {
    if(!dragging)return;dragging=false;
    if(!moved){
      const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
      let found=false;
      for(let i=markers.length-1;i>=0;i--){const m=markers[i],p=project(m.lat,m.lng);if(p.z>.035&&Math.hypot(p.x-x,p.y-y)<18){selectMarker(m);found=true;break;}}
      if(!found)selectCountryAt(x,y);
    }
  }
  function bindControls() {
    canvas.addEventListener('pointerdown',pointerDown);
    canvas.addEventListener('pointermove',pointerMove);
    canvas.addEventListener('pointerup',pointerUp);
    canvas.addEventListener('pointercancel',pointerUp);
    canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.82,Math.min(1.42,zoom*(e.deltaY<0?1.08:.92)));render();},{passive:false});
    $('atlasZoomIn')?.addEventListener('click',()=>{zoom=Math.min(1.42,zoom*1.14);render();});
    $('atlasZoomOut')?.addEventListener('click',()=>{zoom=Math.max(.82,zoom/1.14);render();});
    $('globeReset')?.addEventListener('click',()=>{yaw=-.55;pitch=.12;zoom=1;selectedFeature=null;render();});
    const input=$('globeSearchInput'),button=$('globeSearchButton');
    const search=()=>{
      const q=normalize(input?.value);if(!q)return;
      const m=markers.find(x=>normalize(x.name).includes(q)||normalize(x.country).includes(q)||normalize(x.city).includes(q));
      if(m){yaw=-m.lng*Math.PI/180;pitch=m.lat*Math.PI/180;render();selectMarker(m);return;}
      const f=features.find(x=>{const n=countryLabel(x);return normalize(n.fa).includes(q)||normalize(n.en).includes(q);});
      if(f){const n=countryLabel(f);const capital=(typeof globeMarkerLocations!=='undefined'&&globeMarkerLocations[n.fa]?.capital)||null;if(capital){yaw=-capital[2]*Math.PI/180;pitch=capital[1]*Math.PI/180;}selectedFeature=f;setInfo(n.fa,['نام تاریخی: '+n.en,'برای مشاهده جزئیات بیشتر کشور را روی کره انتخاب کن.']);render();}
    };
    button?.addEventListener('click',search);
    input?.addEventListener('keydown',e=>{if(e.key==='Enter')search();});
  }
  async function initFantasyGlobe() {
    const host=$(hostId);if(!host||host.dataset.fantasyReady==='1')return;
    host.dataset.fantasyReady='1';
    host.innerHTML='<div class="waa-fantasy-globe-shell"><canvas id="waaFantasyGlobeCanvas" aria-label="کره زمین فانتزی و تعاملی"></canvas><div class="waa-fantasy-globe-hint">برای چرخاندن کره، آن را بکشید • برای بزرگ‌نمایی از چرخ ماوس یا دکمه‌ها استفاده کنید</div></div>';
    canvas=$('waaFantasyGlobeCanvas');
    try {
      const urls=[
        'https://cdn.jsdelivr.net/gh/aourednik/historical-basemaps@master/geojson/world_1938.geojson',
        'https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/world_1938.geojson'
      ];
      let geo=null,last=null;
      for(const url of urls){try{const response=await fetch(url,{mode:'cors',cache:'force-cache'});if(!response.ok)throw new Error('HTTP '+response.status);geo=await response.json();if(geo?.features?.length)break;}catch(e){last=e;}}
      if(!geo?.features?.length)throw last||new Error('داده مرزهای جهان دریافت نشد');
      features=geo.features.map(f=>{const n=countryLabel(f);return {...f,__fa:n.fa,__en:n.en};}).filter(f=>f.geometry);
      buildCountryLabelAnchors();
      buildMarkers();resize();bindControls();loadEarthTexture();
      if(typeof ResizeObserver!=='undefined'){const ro=new ResizeObserver(resize);ro.observe(host);}
      else window.addEventListener('resize',resize);
      const status=$('globeStatusText');if(status)status.textContent='اطلس فانتزی آماده است • ۵۵ نشانگر اصلی';
      const progress=$('globeProgressWrap');if(progress)progress.hidden=true;
      const res=$('globeResourceStatus');if(res)res.textContent='۲۵ پایتخت • ۶ آبراه • ۲۴ نقطه منابع';
      const legend=document.querySelector('#mapPage .globe-legend[style]');
      if(legend)legend.innerHTML='<span>🌊 آبراه‌ها</span><span>🛢️ نفت</span><span>▰ آهن</span><span>☢️ اورانیوم</span><span>⭐ پایتخت‌ها</span>';
      const info=$('globeCountryInfo');if(info)info.textContent='یک کشور یا نشانگر را روی کره انتخاب کن تا اطلاعاتش نمایش داده شود.';
    } catch(e) {
      host.innerHTML='<div class="waa-atlas-loading">بارگذاری کره زمین ناموفق بود. اتصال اینترنت را بررسی و دوباره وارد نقشه شو.</div>';
      const status=$('globeStatusText');if(status)status.textContent='خطا در دریافت داده‌های نقشه';
      console.warn('Fantasy globe:',e);
    }
  }
  window.initializeWorldGlobe = initFantasyGlobe;
  document.addEventListener('DOMContentLoaded',()=>{const page=$('mapPage');if(page?.classList.contains('active'))initFantasyGlobe();});
})();
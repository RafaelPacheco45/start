(function() {
  "use strict";
  var VERSION = "ai-artwork-typeset-v3";
  function load(src) {
    return new Promise(function(resolve, reject) {
      var img = new Image();
      img.onload = function() { resolve(img); };
      img.onerror = function() { reject(new Error("brand_artwork_decode_failed")); };
      img.src = src;
    });
  }
  function escape(value) {
    return String(value || "").replace(/[&<>"']/g, function(c) {
      return {"&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&apos;"}[c];
    });
  }
  function rgb(hex) {
    var text = hex.slice(1);
    if (text.length === 3) text = text.split("").map(function(c) { return c+c; }).join("");
    return [0,2,4].map(function(i) { return parseInt(text.slice(i,i+2),16); });
  }
  async function prepareGraphic(source, colors, wordmark) {
    var img = await load(source);
    var canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1024;
    var ctx = canvas.getContext("2d", {willReadFrequently:true});
    ctx.fillStyle = "#fff";
    ctx.fillRect(0,0,1024,1024);
    ctx.drawImage(img,0,0,1024,1024);
    var image = ctx.getImageData(0,0,1024,1024), data = image.data;
    // Estimate the matte from the corners rather than assuming white. Image
    // providers may return a black or colored canvas despite the prompt.
    var cornerPoints=[[4,4],[1019,4],[4,1019],[1019,1019]];
    var background=[0,1,2].map(function(channel){
      var values=cornerPoints.map(function(point){return data[(point[1]*1024+point[0])*4+channel];}).sort(function(a,b){return a-b;});
      return (values[1]+values[2])/2;
    });
    // Some providers wrap the symbol in a large rounded panel, with white
    // corners outside it. Both flat mattes must be removed, not just corners.
    var bins=new Map(),sampleCount=0;
    for(var sample=0;sample<data.length;sample+=64) {
      var key=(data[sample]>>5)*64+(data[sample+1]>>5)*8+(data[sample+2]>>5);
      var bin=bins.get(key)||{count:0,r:0,g:0,b:0};
      bin.count++;bin.r+=data[sample];bin.g+=data[sample+1];bin.b+=data[sample+2];
      bins.set(key,bin);sampleCount++;
    }
    var dominant=null;
    bins.forEach(function(bin){if(!dominant||bin.count>dominant.count)dominant=bin;});
    var panel=dominant && dominant.count/sampleCount>.45 ? [dominant.r,dominant.g,dominant.b].map(function(v){return v/dominant.count;}) : null;
    var palette = colors.map(rgb), left=1024, top=1024, right=0, bottom=0, count=0, edgeCount=0;
    for (var y=0;y<1024;y++) for (var x=0;x<1024;x++) {
      var i=(y*1024+x)*4, r=data[i], g=data[i+1], b=data[i+2];
      var ink = Math.max(Math.abs(r-background[0]),Math.abs(g-background[1]),Math.abs(b-background[2]));
      if(panel) ink=Math.min(ink,Math.max(Math.abs(r-panel[0]),Math.abs(g-panel[1]),Math.abs(b-panel[2])));
      if (ink < 28) { data[i+3]=0; continue; }
      if (x<8 || y<8 || x>1015 || y>1015) edgeCount++;
      var best=0, distance=Infinity;
      palette.forEach(function(color,index) {
        var d=(color[0]-r)**2+(color[1]-g)**2+(color[2]-b)**2;
        if(d<distance){distance=d;best=index;}
      });
      data[i]=palette[best][0]; data[i+1]=palette[best][1]; data[i+2]=palette[best][2];
      data[i+3]=ink<65?Math.round((ink-28)/37*255):255;
      if(data[i+3]>100){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);count++;}
    }
    // A filled page or full-bleed background is not a usable isolated mark.
    if(count<600 || count>650000 || edgeCount>6000) throw new Error("brand_artwork_not_isolated");
    ctx.putImageData(image,0,0);
    if(!wordmark && (right-left)/Math.max(1,bottom-top)>2.4) {
      var bands=0, active=false;
      for(var column=left;column<=right;column++) {
        var filled=false;
        for(var row=top;row<=bottom;row++) if(data[(row*1024+column)*4+3]>160){filled=true;break;}
        if(filled&&!active)bands++;
        active=filled;
      }
      if(bands>=4) throw new Error("brand_artwork_contains_wordmark");
    }
    var crop=document.createElement("canvas");
    crop.width=right-left+1;crop.height=bottom-top+1;
    crop.getContext("2d").drawImage(canvas,left,top,crop.width,crop.height,0,0,crop.width,crop.height);
    return {url:crop.toDataURL("image/png"),width:crop.width,height:crop.height};
  }
  async function compose(source, brand) {
    var wordmark=brand.logoStyle==="Nome completo";
    var graphic=await prepareGraphic(source,brand.colors,wordmark);
    var family=/premium|elegante/i.test(brand.style)?"Georgia":"Arial";
    var luminance=function(color){var c=rgb(color);return .299*c[0]+.587*c[1]+.114*c[2];};
    var darkSurface=luminance(brand.colors[0])>191;
    var captionInk=brand.colors[1];
    if(darkSurface ? luminance(captionInk)<145 : luminance(captionInk)>180) captionInk=brand.colors[0];
    var name=String(brand.name||"").trim(), slogan=String(brand.slogan||"").trim();
    var measure=document.createElement("canvas").getContext("2d");
    var maxWidth=wordmark?2120:1640, size=250;
    measure.font="700 "+size+"px "+family;
    size=Math.min(size,maxWidth/Math.max(1,measure.measureText(name).width)*size);
    if(size<48) throw new Error("brand_name_too_long");
    measure.font="700 "+size+"px "+family;
    var nameWidth=measure.measureText(name).width;
    var x=wordmark?120:650, y=wordmark?330:345;
    var sloganSize=64;
    measure.font=sloganSize+"px Arial";
    sloganSize=Math.min(sloganSize,maxWidth/Math.max(1,measure.measureText(slogan).width)*sloganSize);
    if(slogan && sloganSize<24) throw new Error("brand_slogan_too_long");
    var text='<text x="'+x+'" y="'+y+'" font-family="'+family+',sans-serif" font-weight="700" font-size="'+size+'">'+escape(name)+'</text>';
    var shape=wordmark
      ? '<defs><clipPath id="wordmark">'+text+'</clipPath><mask id="graphic" mask-type="alpha"><image href="'+graphic.url+'" x="'+x+'" y="'+(y-size*.15)+'" width="'+nameWidth+'" height="'+(size*.15)+'" preserveAspectRatio="none"/></mask></defs>'
      : '<image href="'+graphic.url+'" x="110" y="130" width="430" height="430" preserveAspectRatio="xMidYMid meet"/>';
    var viewWidth=Math.ceil(x+Math.max(nameWidth, slogan?measure.measureText(slogan).width*(sloganSize/64):0)+120);
    var outputHeight=Math.round(2400*650/viewWidth);
    // The AI creates the artwork; exact text and palette are applied deterministically.
    var svg='<svg xmlns="http://www.w3.org/2000/svg" width="2400" height="'+outputHeight+'" viewBox="0 0 '+viewWidth+' 650"><title>'+escape(name)+'</title>'+shape+
      '<g fill="'+brand.colors[0]+'">'+text+'</g>'+
      (wordmark?'<g clip-path="url(#wordmark)"><rect x="'+x+'" y="'+(y-size*.15)+'" width="'+nameWidth+'" height="'+(size*.15)+'" fill="'+brand.colors[2]+'" mask="url(#graphic)"/></g>':'')+
      (slogan?'<text x="'+x+'" y="475" font-family="Arial,sans-serif" font-size="'+sloganSize+'" fill="'+captionInk+'">'+escape(slogan)+'</text>':'')+
      '<rect x="'+x+'" y="550" width="100" height="12" rx="6" fill="'+brand.colors[2]+'"/></svg>';
    var rendered=await load('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg));
    var canvas=document.createElement("canvas"); canvas.width=2400;canvas.height=outputHeight;
    canvas.getContext("2d").drawImage(rendered,0,0);
    return {imageDataUrl:canvas.toDataURL("image/png"), logoSvg:svg, width:2400,height:outputHeight,version:VERSION,
      typography:family+" Bold", background:"transparent"};
  }
  window.AutoZapBrandArtwork={compose:compose,version:VERSION};
})();

(function(root) {
  "use strict";
  function colorDescription(hex) {
    var value = String(hex).replace("#", "");
    if (value.length === 3) value = value.split("").map(function(c) { return c + c; }).join("");
    var rgb = [0, 2, 4].map(function(i) { return parseInt(value.slice(i, i + 2), 16); });
    var max = Math.max.apply(null, rgb), min = Math.min.apply(null, rgb);
    var label;
    if (max - min < 25) label = max < 65 ? "near black" : min > 220 ? "near white" : "gray";
    else {
      var delta = max - min;
      var hue = max === rgb[0] ? ((rgb[1] - rgb[2]) / delta + 6) % 6 : max === rgb[1] ? (rgb[2] - rgb[0]) / delta + 2 : (rgb[0] - rgb[1]) / delta + 4;
      hue *= 60;
      label = hue < 20 || hue >= 345 ? "red" : hue < 45 ? "orange" : hue < 70 ? "yellow" : hue < 165 ? "green" : hue < 195 ? "cyan" : hue < 260 ? "blue" : hue < 290 ? "purple" : "pink";
      if (max < 100) label = "dark " + label;
    }
    return hex + " (" + label + ", RGB " + rgb.join(",") + ")";
  }
  function build(brand) {
    var name = String(brand.name || "").trim();
    var slogan = String(brand.slogan || "").trim();
    var colors = brand.colors.slice(0, 3);
    var palette = colors.map(function(hex, index) {
      return ["primary dominant", "secondary supporting", "accent visible detail"][index] + ": " + colorDescription(hex);
    }).join("; ");
    var initial = name.split(/\s+/).filter(Boolean).slice(0,2).map(function(word){return word.charAt(0);}).join("").toUpperCase();
    var format = brand.logoStyle === "Monograma" ? 'One compact monogram made only from the initials '+JSON.stringify(initial)+'. No other letters.' :
      brand.logoStyle === "Emblema" ? "One enclosed geometric emblem with one central abstract symbol." :
      brand.logoStyle === "Nome completo" ? "One short abstract geometric ornament for a typographic wordmark. The ornament must contain no lettering." :
      brand.logoStyle === "Ícone tecnológico" ? "One compact abstract technology icon with clean connected geometric forms." :
      brand.logoStyle === "Minimalista" ? "One minimal abstract mark using simple geometry and intentional negative space." :
      "One compact distinctive abstract brand symbol.";
    var prompt = [
      "Design a SINGLE graphic mark, not a page or brand presentation. "+format,
      brand.logoStyle === "Monograma" ? "Only the requested initials are allowed." : "Purely pictorial. Absolutely no letters, typography, words, numbers or captions.",
      "MANDATORY palette: " + palette + ". Use ALL three with these roles; no substitute hues or extra ink. White/transparent canvas allowed; strong contrast.",
      "Shop vision: " + brand.style + ". Products/services: " + brand.products.join(", ") + ".",
      "Logo format: " + brand.logoStyle + ". Communicate: " + brand.message + ".",
      "ONE graphic on PURE WHITE with generous clear margins. Flat sharp shapes. No background panel, brand board, mockup, product photo, 3D, shadow, watermark, text or color labels."
    ].join(" ");
    return {
      prompt: prompt, storeName: name, slogan: slogan, description: slogan || brand.message,
      style: brand.style, colors: colors, products: brand.products.slice(), logoStyle: brand.logoStyle,
      brandMessage: brand.message, city: brand.city, state: brand.uf,
      artworkOnly: true, source: "autozap-start-desktop"
    };
  }
  var api = { build: build };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.AutoZapBrandBrief = api;
})(typeof window !== "undefined" ? window : globalThis);

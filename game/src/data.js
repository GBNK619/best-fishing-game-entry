/* Tideledger data: 18 species, 4 spots, 3 baits. Original, no external assets. */
window.TL_DATA = (function () {
  'use strict';

  // depth: 0 shallow, 1 mid, 2 deep. pattern: plain|stripes|spots|bands|fin
  var species = [
    { id:'minnow',   name:'Silver Minnow',   rarity:'common',    minKg:0.08, maxKg:0.35, coins:6,   spot:0, bait:0, depth:0, c1:'#c9d6da', c2:'#7d97a3', pattern:'plain',  shape:0.75 },
    { id:'perch',    name:'Reed Perch',      rarity:'common',    minKg:0.25, maxKg:0.90, coins:11,  spot:0, bait:0, depth:0, c1:'#8fbf6a', c2:'#4c7a3d', pattern:'bands',  shape:0.95 },
    { id:'guppy',    name:'Sun Guppy',       rarity:'common',    minKg:0.05, maxKg:0.22, coins:9,   spot:0, bait:0, depth:0, c1:'#ffb84d', c2:'#e06a1f', pattern:'spots',  shape:0.7 },
    { id:'mullet',   name:'Grey Mullet',     rarity:'common',    minKg:0.40, maxKg:1.40, coins:14,  spot:1, bait:0, depth:1, c1:'#aebfc4', c2:'#5f767f', pattern:'plain',  shape:1.05 },
    { id:'tilapia',  name:'Pier Tilapia',    rarity:'common',    minKg:0.35, maxKg:1.20, coins:13,  spot:1, bait:0, depth:1, c1:'#7fa8a0', c2:'#3d635c', pattern:'bands',  shape:1.0 },
    { id:'catfish',  name:'Mud Catfish',     rarity:'common',    minKg:0.60, maxKg:2.20, coins:17,  spot:2, bait:1, depth:2, c1:'#6b6257', c2:'#3a342c', pattern:'plain',  shape:1.15 },
    { id:'shrimpEel',name:'Shrimp Eel',      rarity:'uncommon',  minKg:0.30, maxKg:1.10, coins:26,  spot:2, bait:1, depth:1, c1:'#e89a7a', c2:'#b4522e', pattern:'bands',  shape:1.5 },
    { id:'bass',     name:'Mangrove Bass',   rarity:'uncommon',  minKg:0.70, maxKg:2.60, coins:32,  spot:2, bait:1, depth:1, c1:'#5d8a5a', c2:'#2e4d2c', pattern:'stripes',shape:1.1 },
    { id:'snapper',  name:'Red Snapper',     rarity:'uncommon',  minKg:0.80, maxKg:3.00, coins:38,  spot:1, bait:1, depth:2, c1:'#e05a4e', c2:'#9c2b21', pattern:'plain',  shape:1.05 },
    { id:'trout',    name:'Rainbow Trout',   rarity:'uncommon',  minKg:0.50, maxKg:2.00, coins:36,  spot:3, bait:1, depth:1, c1:'#7fb3c8', c2:'#e07a9a', pattern:'spots',  shape:1.1 },
    { id:'koi',      name:'Golden Koi',      rarity:'rare',      minKg:0.90, maxKg:3.40, coins:85,  spot:0, bait:2, depth:1, c1:'#ffcf4d', c2:'#e07b1f', pattern:'spots',  shape:1.1 },
    { id:'pike',     name:'Channel Pike',    rarity:'rare',      minKg:1.20, maxKg:4.50, coins:78,  spot:3, bait:1, depth:2, c1:'#4e7a52', c2:'#223d26', pattern:'spots',  shape:1.45 },
    { id:'arowana',  name:'Jade Arowana',    rarity:'rare',      minKg:1.00, maxKg:3.80, coins:110, spot:2, bait:2, depth:0, c1:'#3fae8a', c2:'#17614a', pattern:'fin',    shape:1.35 },
    { id:'tuna',     name:'Bluefin Runner',  rarity:'rare',      minKg:2.00, maxKg:6.50, coins:125, spot:3, bait:2, depth:2, c1:'#2e6fb8', c2:'#c9d6da', pattern:'stripes',shape:1.3 },
    { id:'moonfish', name:'Moonfish',        rarity:'rare',      minKg:0.60, maxKg:2.40, coins:95,  spot:3, bait:2, depth:1, c1:'#d9d3f2', c2:'#7b6fc9', pattern:'fin',    shape:0.85 },
    { id:'sturgeon', name:'Old Sturgeon',    rarity:'legendary', minKg:4.00, maxKg:11.0, coins:260, spot:3, bait:1, depth:2, c1:'#5a6b72', c2:'#2c383d', pattern:'bands',  shape:1.5 },
    { id:'opah',     name:'Ember Opah',      rarity:'legendary', minKg:2.50, maxKg:7.50, coins:320, spot:3, bait:2, depth:2, c1:'#e06a2e', c2:'#8a2e5a', pattern:'spots',  shape:0.95 },
    { id:'levi',     name:'Dusk Leviathan',  rarity:'legendary', minKg:6.00, maxKg:16.0, coins:500, spot:2, bait:2, depth:2, c1:'#2c3e6b', c2:'#101a33', pattern:'fin',    shape:1.6 }
  ];

  var spots = [
    { id:'reeds',    name:'Reed Shallows', desc:'calm · small & golden', depth:0, tint:'#2e8a8a' },
    { id:'pier',     name:'Stone Pier',    desc:'steady · snapper water', depth:1, tint:'#22708f' },
    { id:'mangrove', name:'Mangrove Shade',desc:'dark · bass & arowana', depth:1, tint:'#1d6b5e' },
    { id:'deep',     name:'Deep Channel',  desc:'deep · leviathan water', depth:2, tint:'#174a7d', locked:true }
  ];

  var baits = [
    { id:'bread',  name:'Bread Crumb', desc:'cheap · commons', price:5,  start:8, rareBoost:0 },
    { id:'shrimp', name:'River Shrimp',desc:'hearty · mid fish', price:12, start:5, rareBoost:0.6 },
    { id:'glow',   name:'Glow Lure',   desc:'rare fish magnet', price:30, start:2, rareBoost:1.8 }
  ];

  var rarityWeight = { common: 100, uncommon: 42, rare: 13, legendary: 3.2 };
  var rarityLabel = { common:'COMMON', uncommon:'UNCOMMON', rare:'RARE', legendary:'LEGENDARY' };

  return { species: species, spots: spots, baits: baits,
           rarityWeight: rarityWeight, rarityLabel: rarityLabel };
})();

// Run from the repository with node tests/filter.test.cjs. No browser or third-party dependencies.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('Min-POE2-Studio.html');
const source = html.split('<script>')[1].split('const $=id=>')[0];
const { defaults, redDefaults, auroraDefaults, classicDefaults, catalog, palettes, generate, parseFilter, resolve, preflight, verified,
  money, item, mapStone, gem, flask, ex, div, mirror, retiredFlasks, robes, validSettings, setCraftColor, priorityBases, prioritySupplies } =
  runInNewContext(source + '\n;({ defaults, redDefaults, auroraDefaults, classicDefaults, catalog, palettes, generate, parseFilter, resolve, preflight, verified, money, item, mapStone, gem, flask, ex, div, mirror, retiredFlasks, robes, validSettings, setCraftColor, priorityBases, prioritySupplies })');

if (process.argv.includes('--write')) {
  assert.equal(preflight(generate()).ok, true);
  fs.writeFileSync(path.join(__dirname, '..', 'Min-POE2.filter'), generate());
}
assert.equal(read('Min-POE2.filter'), generate(), 'Export differs. Use node tests/filter.test.cjs --write');
const old = generate(classicDefaults);
assert.equal(createHash('sha256').update(old).digest('hex'), '7cde9e94488650e4744017781d4ed6027ab467d2370470631e67f5a359830f14');
assert(verified({ t: 1, config: classicDefaults, text: old }));
assert(!verified({ t: 1, config: defaults, text: old }));
assert(!validSettings({ ...defaults, cleanup: 'false' }));
assert(!validSettings({ ...defaults, theme: 'missing' }));

// Preserve earlier exports exactly, including the default used before Red.
const previousAurora = generate(auroraDefaults);
assert.equal(createHash('sha256').update(previousAurora).digest('hex'), 'b4612851048f78ce456eba438e97edb676d6e581aa7af62cafbaeb2c033c9b6a');
assert(verified({t:1,config:auroraDefaults,text:previousAurora}));
const rulesFor = (cfg = auroraDefaults) => parseFilter(generate(cfg));
const current = rulesFor();
const style = x => resolve(current, x).style;
const has = (x, k) => style(x)[k]?.join(' ');
assert.equal(has(mirror, 'MinimapIcon'), '0 Pink Star');
assert.equal(has(money(div), 'MinimapIcon'), '0 Yellow Diamond');
assert.equal(has(gem(20), 'MinimapIcon'), '0 Purple Raindrop');
assert.equal(has(mirror, 'PlayAlertSound'), '6 255');
assert.equal(has(money(div), 'PlayAlertSound'), '3 200');
assert.equal(has(gem(20), 'PlayAlertSound'), '5 185');
const annul = 'Orb of Annulment';
const beforeCraft = { ...auroraDefaults };
delete beforeCraft.craftGlow;
delete beforeCraft.craftColors;
delete beforeCraft.priorityDrops;
const oldOrbs = generate(beforeCraft);
assert.equal(createHash('sha256').update(oldOrbs).digest('hex'), '86b7474de4f7f5975f190462fccb3401f118e2f7177b6eb7944ee552ff1c23c9');
assert(verified({t:1, config:beforeCraft, text:oldOrbs}));
assert.equal(generate({...auroraDefaults,craftGlow:false,priorityDrops:false}),oldOrbs);
assert(!validSettings({...auroraDefaults,craftGlow:'yes'}));
const previous = { ...beforeCraft };
delete previous.orbPillars;
const previousText = generate(previous);
assert.equal(createHash('sha256').update(previousText).digest('hex'), '514c8eef4da6588e6bdd29ff0fb095bfb0d81003d18bdcc8783b7a0180fa39d5');
assert(verified({t:1, config:previous, text:previousText}));
assert.equal(generate({...auroraDefaults,orbPillars:false,craftGlow:false,priorityDrops:false}),previousText);
assert(!validSettings({...auroraDefaults,orbPillars:'no'}));
const former = rulesFor(previous);
for (const key of ['SetFontSize','SetTextColor','SetBackgroundColor','SetBorderColor','PlayEffect']) {
  assert.equal(has(money(ex), key), resolve(former, money(annul)).style[key].join(' '),key);
}
assert.equal(has(money(ex), 'MinimapIcon'), '2 Cyan Diamond');
assert.equal(has(money(ex, 10), 'MinimapIcon'), '1 Cyan Diamond');
assert.equal(has(money(ex), 'PlayAlertSoundPositional'), undefined);
assert.equal(has(money(ex, 10), 'PlayAlertSoundPositional'), '2 90');
assert.equal(has(money(annul), 'PlayEffect'), 'Blue');
assert.equal(has(money(annul), 'SetBackgroundColor'), '10 33 86 255');
assert.equal(has(money(annul), 'SetTextColor'), '200 230 255 255');
assert.equal(has(money(annul), 'SetBorderColor'), '90 167 255 255');
assert.equal(has(money(annul), 'MinimapIcon'), '1 Blue Diamond');
assert(!preflight(generate().replace('PlayEffect Cyan\n    MinimapIcon 2 Cyan Diamond', 'PlayEffect Cyan Temp\n    MinimapIcon 2 Cyan Diamond')).ok);
assert(!preflight(generate().replace('PlayEffect Blue\n    MinimapIcon 1 Blue Diamond', 'PlayEffect Blue Temp\n    MinimapIcon 1 Blue Diamond')).ok);
for (const theme of ['aurora','classic']) for (const extra of [true,false]) {
  for (const overrides of [{}, {watch:[ex,annul,'Chaos Orb']}, ...['S','SS','SSS'].map(t=>({boost:{[ex]:t,[annul]:t,'Chaos Orb':t}}))]) {
    const config = {...auroraDefaults,...palettes[theme],theme,extra,...overrides};
    const after = rulesFor(config), before = rulesFor({...config,orbPillars:false});
    const audit = preflight(generate(config));
    assert(audit.ok, audit.errors.join(', '));
    for(const [name,cap,color] of [[ex,10,'Cyan'],[annul,20,'Blue']])for(let n=1;n<=cap;n++){
      const drop=money(name,n), a=resolve(after,drop), b=resolve(before,drop);
      assert.equal(a.band,b.band);
      assert.equal(a.style.PlayEffect.join(' '),color);
      assert.equal(a.style.MinimapIcon[1],color);
      for(const k of ['PlayAlertSound','PlayAlertSoundPositional','DisableDropSoundIfAlertSound'])assert.deepEqual(a.style[k],b.style[k]);
    }
    for(const name of ['Chaos Orb','Greater Exalted Orb','Perfect Exalted Orb','Orb of Extraction'])for(const n of [1,3,10]){
      assert.deepEqual(resolve(after,money(name,n)).style,resolve(before,money(name,n)).style);
    }
  }
}
// Test the first matching rule, including normal equipment with zero sockets.
const beforeRules = rulesFor({...auroraDefaults,craftGlow:false});
const gear = (base, group, level, sockets=0) => item(base,group,{ItemLevel:level,Sockets:sockets});
const primeBow = gear('Warmonger Bow','Bows',82,3);
const goldRing = gear('Gold Ring','Rings',79);
const amulet = gear('Gold Amulet','Amulets',81);
const sword = gear('Greatsword','Two Hand Swords',81);
const craftCases = [
  [primeBow,255],[{...sword,ItemLevel:82,Sockets:3},255],
  [sword,230],[{...sword,ItemLevel:80,Sockets:3},230],
  [amulet,230],[{...amulet,ItemLevel:80},150],[{...amulet,ItemLevel:79},150],[goldRing,150],
  [gear('Heavy Belt','Belts',10),230],[gear('Utility Belt','Belts',50),230],
  [gear('Warmonger Bow','Bows',81),150],[gear('Warmonger Bow','Bows',82),230],
  [gear('Sekhema Sandals','Boots',82),230],[gear('Refined Breach Ring','Rings',82),230],
  [gear('Ruby Ring','Rings',82),150],[gear('Golden Charm','Charms',81),150],
  [gear('Dueling Wand','Wands',82,2),230],[gear('Dueling Wand','Wands',81,2),230],
  [gear('Vile Robe','Body Armours',78,3),230],
  [gear('Torn Gloves','Gloves',65,2),150],[{...robes,Sockets:3},150],
  ...[25,28,30].map(Quality=>[{...robes,Quality},230])
];
for(const [drop,volume] of craftCases){
  const top=volume===255,core=volume===230;
  assert.equal(resolve(current,drop).band,top?'SSS':core?'SS':'S',drop.BaseType);
  assert.equal(has(drop,'SetFontSize'),top?'45':volume===230?'44':'42');
  assert.equal(has(drop,'SetTextColor'),'255 255 255 255');
  assert.equal(has(drop,'PlayEffect'),top?'Red':core?'Green':'White');
  assert.equal(has(drop,'MinimapIcon'),top?'0 Red Star':core?'0 Green Pentagon':'1 White Circle');
  assert.equal(has(drop,volume===150?'PlayAlertSoundPositional':'PlayAlertSound'),(top?'6 ':core?'8 ':'2 ')+volume);
  for(const attrs of [{Rarity:'Magic'},{Rarity:'Rare'},{Rarity:'Unique'},{Corrupted:true},{Mirrored:true}]){
    const sample={...drop,...attrs};
    assert.deepEqual(style(sample),resolve(beforeRules,sample).style,drop.BaseType);
  }
}
for(const drop of [
  {...amulet,ItemLevel:78},{...goldRing,ItemLevel:78},{...sword,ItemLevel:80},
  gear('Warmonger Bow','Bows',80,2),gear('Vile Robe','Body Armours',81,2),
  gear('Dueling Wand','Wands',82,1),gear('Torn Gloves','Gloves',82,1),
  gear('Sekhema Sandals','Boots',81),gear('Ruby Ring','Rings',81),
  {...robes,Quality:24},{...goldRing,ItemLevel:1,Quality:25}
]){
  assert.notEqual(has(drop,'PlayEffect'),'Green');
  assert.deepEqual(style(drop),resolve(beforeRules,drop).style,drop.BaseType);
}
const fixedWhite=rulesFor({...auroraDefaults,extra:false,mode:'strict',watch:['Gold Ring','Heavy Belt','Warmonger Bow','Tattered Robe']});
for(const [drop,volume] of craftCases) {
  const r=resolve(fixedWhite,drop);
  if(volume===150 && ['Gold Ring','Warmonger Bow','Tattered Robe'].includes(drop.BaseType))assert.equal(r.band,'SS');
  else assert.deepEqual(r.style,style(drop));
}
assert.equal(has(item('Heavy Belt','Belts',{Rarity:'Unique'}),'MinimapIcon'),'0 Orange Triangle');
assert.equal(has(item('Key','Quest Items'),'PlayEffect'),'Green Temp');

for (const [n, light] of [[13,undefined],[14,'White Temp'],[15,'Blue'],[16,'Red'],[17,'Red']]) {
  assert.equal(has(mapStone(n),'PlayEffect'),light);
}
for (const name of ['Breach Splinter','Simulacrum Splinter']) {
  for (const [n,light,icon,volume] of [[1,'White Temp',2,name==='Breach Splinter'?0:40],[2,'White Temp',2,55],
    [3,'White Temp',2,55],[4,'Purple',1,80],[7,'Purple',1,80],[8,'Purple',0,120],
    [19,'Purple',0,120],[20,'Pink',0,185],[21,'Pink',0,185]]) {
    const drop=money(name,n);
    assert.equal(has(drop,'PlayEffect'),light);
    assert.equal(has(drop,'MinimapIcon'),icon+' '+light.split(' ')[0]+' Hexagon');
    assert.equal(+(style(drop).PlayAlertSoundPositional?.[1]||style(drop).PlayAlertSound?.[1]||0),volume);
  }
}
assert.equal(has(money('Gold', 1999), 'PlayEffect'), undefined);
assert.equal(has(money('Gold', 2000), 'PlayEffect'), 'Orange Temp');
assert.equal(has(money('Gold', 5000), 'PlayEffect'), 'Orange');
assert.equal(resolve(current, { ...robes, Rarity:'Unique', Quality:21 }).band, 'SS');
assert.equal(resolve(current, { ...robes, Rarity:'Unique', TwiceCorrupted:true }).band, 'SS');
assert.equal(resolve(current, { ...robes, Rarity:'Unique', Sockets:3 }).band, 'SS');
assert.equal(resolve(current, item('Amanamu\'s Tithe','Support Gems')).band,'S');
assert.equal(resolve(current, item('Perfect Stone Rune','Augment')).band,'S');
// Priority tiers in the supplied reference are examples, not price guarantees.
const tierSamples=[
  ['Abyss Tablet','Tablet','Normal','0 Yellow Square'],['Abyss Tablet','Tablet','Unique','0 Orange Triangle'],
  ['Ritual Tablet','Tablet','Magic','0 Yellow Square'],['Ritual Tablet','Tablet','Unique','1 White Triangle'],
  ['Dusk Ring','Rings','Normal','0 Green Pentagon'],['Dusk Ring','Rings','Rare','0 Orange Triangle'],
  ['An Audience with the King','Map Fragments','Normal','0 Yellow Square'],
  ['Deadly Fate','Map Fragments','Normal','0 Yellow Square'],['Victorious Fate','Map Fragments','Normal','0 Yellow Square'],
  ["Raven's Reflection",'Map Fragments','Normal','0 Yellow Square'],
  ["Olroth's Reliquary Key",'Vault Keys','Normal','0 Yellow Square'],
  ['Ritualistic Reliquary Key','Vault Keys','Normal','0 Yellow Square'],
  ['Raw Bloodstone','Stackable Currency','Normal','1 White Hexagon']
];
for(const [base,group,Rarity,icon] of tierSamples){
  const x=item(base,group,{Rarity});
  assert.equal(has(x,'MinimapIcon'),icon,base);
  assert.equal(style(x).PlayEffect.length,1,base);
  assert(style(x).PlayAlertSound||style(x).PlayAlertSoundPositional,base);
}
assert.equal(resolve(current,item("Raven's Reflection",'Quest Items')).band,'Q');
const magicCharm=item('Golden Charm','Charms',{Rarity:'Magic',Quality:18});
assert.equal(has(magicCharm,'MinimapIcon'),'0 Orange Triangle');
for(const attrs of [{Quality:17},{ItemLevel:81},{AreaLevel:64},{Corrupted:true},{Mirrored:true}])
  assert.notEqual(resolve(current,{...magicCharm,...attrs}).band,'SS');
for(const r of ['Normal','Magic','Rare']){
  const x={...robes,Rarity:r,Corrupted:true,TwiceCorrupted:true};
  assert.equal(has(x,'MinimapIcon'),'0 Orange Triangle');
}
for(const name of ['Twisted Wand','Ultimate Mana Flask','Time-Lost Diamond']){
  const x=item(name,name==='Twisted Wand'?'Wands':name==='Ultimate Mana Flask'?'Mana Flasks':'Jewels',{Rarity:'Unique'});
  assert.equal(resolve(current,x).action,'Show');
  assert.equal(style(x).PlayEffect.length,1);
}
const magicRing={...amulet,Rarity:'Magic',UnidentifiedItemTier:4};
assert.equal(resolve(current,magicRing).band,'SS');
assert.equal(resolve(current,{...magicRing,UnidentifiedItemTier:2}).band,'S');
assert.equal(resolve(current,{...magicRing,UnidentifiedItemTier:1}).band,'A');
const recombine=item('Rough Greaves','Boots',{Rarity:'Magic',Identified:true,Mods:["Hellion's"]});
assert.equal(resolve(current,recombine).band,'S');
for(const attrs of [{Identified:false},{Mods:[]},{Corrupted:true},{Mirrored:true}])
  assert.notEqual(resolve(current,{...recombine,...attrs}).band,'S');
const map14={...mapStone(14),Identified:true,Corrupted:true,Mods:Array(7).fill('Scorching')};
assert.equal(has(map14,'PlayEffect'),'Red');
assert.equal(has({...map14,Mods:map14.Mods.slice(1)},'PlayEffect'),'White Temp');
assert.equal(has({...map14,Identified:false},'PlayEffect'),'White Temp');
assert.equal(has({...mapStone(14),AnyEnchantment:true},'PlayEffect'),'Red');
assert.equal(has({...mapStone(13),AnyEnchantment:true},'PlayEffect'),'Blue');
for(const [area,n,light] of [[24,500,'Orange Temp'],[25,500,undefined],[64,1000,'Orange Temp'],[65,1000,undefined]])
  assert.equal(has({...money('Gold',n),AreaLevel:area},'PlayEffect'),light);

// Each of the 11 native colours must work on all three ranks. Swaps never merge two ranks.
for(const bad of [null,{},[],['Red','Red','White'],['Red','Blue','Gold'],['Green','Red','White','Cyan']])
  assert(!validSettings({...auroraDefaults,craftColors:bad}));
assert(!validSettings({...auroraDefaults,priorityDrops:1}));
const nativeColors='Red Orange Yellow Green Cyan Blue Purple Pink White Grey Brown'.split(' ');
for(const color of nativeColors)for(let rank=0;rank<3;rank++){
  const palette=setCraftColor(auroraDefaults.craftColors,rank,color);
  const cfg={...auroraDefaults,craftColors:palette}, code=generate(cfg), rr=parseFilter(code);
  assert(validSettings(cfg));
  assert.equal(new Set(palette).size,3);
  assert.equal(palette[rank],color);
  assert(verified({t:2,config:cfg,text:code}),palette.join(','));
  for(const [i,drop] of [primeBow,amulet,goldRing].entries()){
    const st=resolve(rr,drop).style;
    assert.equal(st.PlayEffect.join(' '),palette[i]);
    assert.equal(st.MinimapIcon[1],palette[i]);
    assert.equal(st.MinimapIcon[2],['Star','Pentagon','Circle'][i]);
  }
  for(const drop of [mirror,money(ex),money(annul),money(div)])assert.deepEqual(resolve(rr,drop).style,style(drop));
}
for(const priorityDrops of [true,false])for(const craftGlow of [true,false])for(const extra of [true,false]){
  const config={...auroraDefaults,priorityDrops,craftGlow,extra,mode:'strict',watch:['Gold Ring','Torn Gloves']};
  const report=preflight(generate(config));
  assert(report.ok,report.errors.join(', '));
  const rr=rulesFor(config);
  assert.equal(resolve(rr,goldRing).band,'SS');
  assert.equal(resolve(rr,magicCharm).band,priorityDrops?'SS':'A');
  assert.equal(resolve(rr,mapStone(16)).band,extra?'SS':'S');
  assert.equal(resolve(rr,item('Abyss Tablet','Tablet',{Rarity:'Unique'})).band,priorityDrops?'SS':'S');
}

// The previous Aurora release used both cues for A-tier supplies and unique candidates.
const bothCues=x=>{
  const s=style(x);
  assert.equal(s.PlayEffect?.length,1,x.BaseType);
  assert(s.PlayAlertSound||s.PlayAlertSoundPositional,x.BaseType);
};
const supplies=new Set();
for(const [kind,title,classes,names] of prioritySupplies)for(const name of names.split('|')){
  supplies.add(name);
  for(const group of classes?classes.split('|'):['Stackable Currency']){
    const x=item(name,group);
    bothCues(x);
    assert.equal(has(x,'PlayEffect'),'White',name);
  }
}
assert.equal(supplies.size,181);
const uniqueNames=new Set();
for(const [key,count] of [['uniqueFirst',35],['uniqueSecond',66],['special',55]]){
  const list=priorityBases[key].split('|');
  assert.equal(new Set(list).size,count);
  for(const base of list){
    const group=base.endsWith(' Tablet')?'Tablet':base.endsWith(' Flask')?'Mana Flasks':'Other';
    if(key==='special'){
      for(const Rarity of ['Normal','Magic','Rare'])bothCues(item(base,group,{Rarity}));
    }else{
      const drop=item(base,group,{Rarity:'Unique'});
      uniqueNames.add(base);
      bothCues(drop);
      if(key==='uniqueFirst')assert.equal(resolve(current,drop).band,'SS');
      assert.equal(style(drop).MinimapIcon[2],'Triangle');
    }
  }
}
assert.equal(uniqueNames.size,101);

const oldRules = rulesFor(classicDefaults);
const additions = current.filter(r => r.desc.startsWith('추가 확인'));
const covered = new Set();
for (const rule of additions) {
  const names = rule.raw.find(line => line.includes('BaseType')).matchAll(/"([^"]+)"/g);
  const type = rule.raw.find(line => line.includes('Class')).match(/"([^"]+)"/)[1];
  for (const [, name] of names) {
    const drop = item(name, type);
    assert.equal(resolve(current, drop), rule, name);
    assert(['KEEP', 'A'].includes(resolve(oldRules, drop).band), name);
    covered.add(name);
  }
}
assert.equal(covered.size, 63);

const pin = rulesFor({ ...auroraDefaults, mode:'strict', watch:['Scroll of Wisdom','Transmutation Shard','Tattered Robe','Gargantuan Life Flask'] });
for (const drop of [money('Scroll of Wisdom'), money('Transmutation Shard'), robes, flask({})]) {
  assert.equal(resolve(pin, drop).band, 'SS');
}
const promoted = rulesFor({ ...auroraDefaults, boost:{ 'Orb of Annulment':'SSS', 'Exalted Orb':'SS' } });
assert.equal(resolve(promoted, money('Orb of Annulment')).band, 'SSS');
assert.equal(resolve(promoted, money(ex, 10)).band, 'SS');

for (const mode of ['show', 'balanced', 'strict']) for (const cleanup of [true, false]) {
  const rules = rulesFor({ ...auroraDefaults, mode, cleanup });
  const hidden = drop => resolve(rules, drop).action === 'Hide';
  const strict = mode === 'strict', hide = mode !== 'show';
  for (const area of [1, 64, 65, 79, 80, 82]) {
    const active = hide && cleanup && area >= 65;
    const here = x => hidden({ ...x, AreaLevel: area });
    assert.equal(here(money('Scroll of Wisdom')), active);
    assert.equal(here(money('Transmutation Shard')), strict && cleanup && area >= 80);
    for (const base of catalog.bases.filter(name => name.endsWith(' Shard'))) {
      assert(!here(money(base, 2)), base);
    }
    assert(!here(money('Scroll of Wisdom', 2)));
    assert(!here(money('Scroll of Wisdom', 40)));
    assert(!here(money('Transmutation Shard', 2)));
    for (const base of ['Chance Shard', 'Regal Shard', "Artificer's Shard", 'Breach Splinter', 'Exalted Orb', 'Divine Orb'])assert(!here(money(base)));
    for (const name of retiredFlasks) {
      const f = item(name, name.includes('Mana') ? 'Mana Flasks' : 'Life Flasks');
      assert.equal(here(f), active);
      assert.equal(here({...f, Rarity:'Magic'}), active);
      assert(!here({...f, Quality:1}));
      assert(!here({...f, Rarity:'Unique'}));
    }
    assert.equal(here(robes), hide && area >= 65);
    assert.equal(here({ ...robes, Rarity:'Magic' }), strict && area >= 80);
    for (const k of ['Sockets','Quality','AlwaysShow','Corrupted','Mirrored'])assert(!here({...robes,[k]:1}));
    if (cleanup) for (const k of ['AnyEnchantment','FracturedItem','UnidentifiedItemTier'])assert(!here({...robes,[k]:2}));
    for (const k of [30,31,50,51])assert.equal(here(item('Example','Gloves',{DropLevel:k})),(active && k<=30)||(strict && area>=80 && k<=50));
    for (const rarity of ['Rare','Unique'])assert(!here({...robes,Rarity:rarity}));
    assert(!here(item('Anemic Flask','Mana Flasks')));
    assert(!here(item('Ultimate Life Flask','Life Flasks')));
    assert(!here(item('Ultimate Mana Flask','Mana Flasks')));
    assert(!here(item('Scroll of Wisdom','Quest Items')));
    assert(!here(item('New drop','Future Class')));
  }
}

const text = previousAurora;
for (const [from,to] of [
 ['StackSize = 1\n','StackSize >= 1\n'],['Quality = 0','Quality <= 1'],['DropLevel <= 30','DropLevel <= 60'],
 ['PlayEffect Pink','PlayEffect Purple'],['0 Pink Star','2 Pink Star'],['PlayAlertSound 6 255','PlayAlertSound 6 355'],
 ['PlayEffect Cyan','PlayEffect Gold'],['"Scroll of Wisdom"','"Exalted Orb"'],['"Lesser Life Flask"','"Ultimate Life Flask"'],
 ['PlayEffect Pink','CustomAlertSound sound.wav'],['AlwaysShow True','AlwaysShow False'],
 ['0 Red Star','0 Green Pentagon'],['0 Green Pentagon','1 Green Pentagon'],
 ['PlayEffect Red\n    MinimapIcon 0 Red Star','PlayEffect Red Temp\n    MinimapIcon 0 Red Star'],
 ['Rarity Normal\n    Corrupted False','Rarity Normal Magic\n    Corrupted False'],
 ['"Gold Amulet" "Gold Ring"','"Gold Amulet" "Ruby Ring"'],
 ['PlayEffect Pink\n    MinimapIcon 0 Pink Star','PlayEffect Green\n    MinimapIcon 0 Green Star']
]) {
  const unsafe=text.replace(from,to);
  assert.notEqual(unsafe,text,from);
  assert.equal(preflight(unsafe).ok, false, to);
}
assert(!preflight(text.trimEnd().replace(/Show$/, 'Hide')).ok);
for(const color of ['#000000','#777777','#FFFFFF']){
  assert(preflight(generate({...auroraDefaults,red:color,gold:color})).ok);
}
// Restoring a saved Red profile must reproduce the pre-gold filter byte for byte.
const release = generate(), redRules = rulesFor(defaults);
const prevRed = generate(redDefaults), prevRedRules=rulesFor(redDefaults);
assert.equal(createHash('sha256').update(prevRed).digest('hex'),'fae8b3bdff05ad982454873ceeb030c6b94032f754d84699cc9c4a39e2daf94d');
assert(verified({t:1,config:redDefaults,text:prevRed}));
// The campaign defaults reproduce the complete supplied account filter.
const campaignConfig={...defaults};
delete campaignConfig.lastingBeams;
const campaignText=generate(campaignConfig),originalCampaign=parseFilter(campaignText);
assert(verified({t:1,config:campaignConfig,text:campaignText}));
assert.equal(generate({...defaults,lastingBeams:false}),campaignText);
assert(!validSettings({...defaults,lastingBeams:'false'}));
assert.equal(createHash('sha256').update(campaignText).digest('hex'),'22090fb6941ce53bfb848ee85b7c567d02c138a54925d68e8864b27e80bd5a00');
const mapConfig={...campaignConfig};
delete mapConfig.campaignDrops;
const mapText=generate(mapConfig),mapRules=parseFilter(mapText);
assert.equal(createHash('sha256').update(mapText).digest('hex'),'e72a15043d48c0bfa546a194683c1cc99256cf0469623a1e4f2eb5e496045ba1');
assert(verified({t:1,config:mapConfig,text:mapText}));
assert.equal(generate({...campaignConfig,campaignDrops:false}),mapText);
assert(!validSettings({...defaults,campaignDrops:'false'}));
const champagneConfig={...mapConfig};
delete champagneConfig.quietBases;
const champagneText=generate(champagneConfig),champagneRules=parseFilter(champagneText);
assert.equal(createHash('sha256').update(champagneText).digest('hex'),'898602a439e56a25dffc83e4d3c56d5063c30d4241dc2200f543dfe25f7a4e07');
assert(verified({t:1,config:champagneConfig,text:champagneText}));
assert.equal(generate({...mapConfig,quietBases:false}),champagneText);
assert.equal(generate({...champagneConfig,goldSupplies:[]}),prevRed);
assert(!validSettings({...defaults,quietBases:'false'}));
const conditions = rr => rr.map(r=>[r.band, r.desc, ...r.raw.filter(line=>!/^\s*(Set|Play|Minimap|Disable)/.test(line))]);
assert.deepEqual(conditions(prevRedRules),conditions(current));
const outsideSupplies=rr=>rr.filter(r=>!r.desc.match(/^(추가 등급|샴페인 골드) · /));
assert.deepEqual(conditions(outsideSupplies(champagneRules)),conditions(outsideSupplies(prevRedRules)));
// Only two exact, silent map-marker rules may differ from the previous release.
const isMarker=r=>r.desc.startsWith('미니맵 표시 · ');
assert.equal(redRules.filter(isMarker).length,2);
assert.deepEqual(mapRules.filter(r=>!isMarker(r)).map(r=>r.raw),champagneRules.map(r=>r.raw));
const mapCases=[
  ['Warbow','Bows',75],['Visceral Quiver','Quivers',61],['Primed Quiver','Quivers',51],
  ['Ashen Staff','Staves',1],['Chiming Staff','Staves',25],['Pyrophyte Staff','Staves',16],
  ['Voltaic Staff','Staves',2],['Omen Sceptre','Sceptres',16],['Shrine Sceptre','Sceptres',26]
];
// Earlier priorities, exact conditions and hide rules must survive the insertions.
const campaignRules=redRules.filter(r=>r.band==='ACT');
assert.equal(campaignRules.length,11);
assert.deepEqual(originalCampaign.filter(r=>r.band!=='ACT').map(r=>r.raw),mapRules.map(r=>r.raw));
for(const r of campaignRules){
  assert.equal(r.action,'Show');
  assert.equal(r.raw[1].trim(),'AreaLevel <= 64');
  assert(!Object.keys(r.style).some(k=>k.includes('Sound')));
}
const rareBow=item('Shortbow','Bows',{Rarity:'Rare'});
const levelSamples=[
  [rareBow,'희귀 활과 화살통','Cyan','1 Cyan Kite'],
  [item('Primed Quiver','Quivers',{Rarity:'Rare'}),'희귀 활과 화살통','Cyan','1 Cyan Kite'],
  [gem(5,false),'미가공 젬','Purple','1 Purple Raindrop'],
  [gem(5,true),'미가공 젬','Purple','1 Purple Raindrop'],
  [item('Uncut Support Gem (Level 1)','Support Gems'),'미가공 젬','Purple','1 Purple Raindrop'],
  [money('Regal Orb'),'주요 화폐','Yellow','2 Yellow Diamond'],
  [money('Orb of Transmutation'),'변환과 확장','White Temp'],
  [money('Orb of Augmentation'),'변환과 확장','White Temp'],
  [money('Transmutation Shard'),'품질과 제작 재료','White Temp'],
  [money('Gold',50),'소량 골드'],
  [item('Primed Quiver','Quivers'),'일반 활과 화살통',undefined,'0 Blue Circle'],
  [item('Chiming Staff','Staves'),'일반 지팡이와 셉터',undefined,'2 Purple Circle'],
  [item('Torn Gloves','Gloves',{Rarity:'Rare'}),'기타 희귀 장비','Yellow Temp'],
  [item('Shortbow','Bows',{Rarity:'Magic'}),'육성용 활과 화살통'],
  [item('Torn Gloves','Gloves'),'일반 및 마법 장비']
];
for(const [sample,title,beam,icon] of levelSamples){
  for(const AreaLevel of [1,54,64,65,82]){
    const drop={...sample,AreaLevel,ItemLevel:54},r=resolve(redRules,drop);
    if(AreaLevel>=65){
      assert.deepEqual(resolve(originalCampaign,drop).raw,resolve(mapRules,drop).raw,sample.BaseType);
      assert.notEqual(r.band,'ACT');
      continue;
    }
    assert.equal(r.band,'ACT',sample.BaseType);
    assert.equal(r.desc,title);
    assert.equal(r.style.PlayEffect?.join(' '),beam);
    assert.equal(r.style.MinimapIcon?.join(' '),icon);
  }
}
for(const sample of [money(ex),money(annul),money('Regal Orb',10),money('Gold',1000),gem(8),gem(20,false),
                     {...rareBow,Sockets:3},{...rareBow,Rarity:'Unique'},money('Regal Orb extra')]){
  const drop={...sample,AreaLevel:64};
  assert.deepEqual(resolve(originalCampaign,drop).raw,resolve(mapRules,drop).raw,sample.BaseType);
  assert.notEqual(resolve(redRules,drop).band,'ACT');
}
const campaignOffMarkers=rulesFor({...defaults,quietBases:false});
for(const [n,group] of mapCases){
  const drop=item(n,group,{AreaLevel:64,ItemLevel:54});
  assert(!resolve(campaignOffMarkers,drop).style.MinimapIcon);
  for(const flag of ['Corrupted','Mirrored'])
    assert(!resolve(redRules,{...drop,[flag]:true}).style.MinimapIcon);
}
const campaignPin=rulesFor({...defaults,watch:['Shortbow']});
assert.equal(resolve(campaignPin,{...rareBow,AreaLevel:54}).band,'SS');
for(const [from,to] of [
  ['AreaLevel <= 64','AreaLevel <= 65'],
  ['BaseType "Uncut Skill Gem"','BaseType "Gem"'],
  ['BaseType "Uncut Skill Gem"','BaseType == "Invented Gem"'],
  ['SetTextColor 255 239 153 255','SetTextColor 255 239 153 0'],
  ['MinimapIcon 1 Cyan Kite','MinimapIcon 1 Cyan Kite\n    DisableDropSound']
]){
  const start=release.indexOf("# [ACT 1-4] 희귀 활과 화살통");
  const changed=release.slice(0,start)+release.slice(start).replace(from,to);
  assert.notEqual(changed,release);
  assert(!preflight(changed).ok,to);
}
for(const [n,group,DropLevel] of mapCases){
  const caster=DropLevel<=30,level=caster?82:75;
  const ordinary=item(n,group,{DropLevel,ItemLevel:level});
  const icon=caster?'2 Purple Circle':'0 Blue Circle';
  const prev=resolve(champagneRules,ordinary);
  assert.equal(prev.action,caster?'Hide':'Show');
  assert(!prev.style.MinimapIcon);
  for(const mode of ['show','balanced','strict'])for(const volume of ['full','off','selective','focus']){
    const cfg={...defaults,mode,volume},next=rulesFor(cfg);
    for(const AreaLevel of [65,82])for(const ItemLevel of [level,level+1]){
      const r=resolve(next,{...ordinary,AreaLevel,ItemLevel});
      assert(isMarker(r),n);
      assert.equal(r.action,'Show');
      assert.equal(r.style.MinimapIcon.join(' '),icon);
      assert.deepEqual(Object.keys(r.style).sort(),['MinimapIcon','SetBackgroundColor','SetBorderColor','SetFontSize']);
    }
  }
  for(const patch of [{AreaLevel:64},{ItemLevel:level-1},{Corrupted:true},{Mirrored:true},{Rarity:'Magic'},
                     {Rarity:'Rare'},{Rarity:'Unique'},{Class:'Quest Items'},{BaseType:n+' extra'}]){
    const x={...ordinary,...patch};
    assert.deepEqual(resolve(mapRules,x).raw,resolve(champagneRules,x).raw,n);
  }
  const pinned={...defaults,watch:[n]};
  assert(preflight(generate(pinned)).ok);
  assert.equal(resolve(rulesFor(pinned),ordinary).band,'SS');
  if(group!=='Quivers'){
    for(const attributes of [{Quality:25},{Sockets:group==='Sceptres'?2:3}]){
      const enhanced={...ordinary,...attributes};
      assert.deepEqual(resolve(redRules,enhanced).raw,resolve(champagneRules,enhanced).raw,n);
      assert(resolve(redRules,enhanced).style.PlayEffect);
    }
  }
}
for(const [from,to] of [
  ['MinimapIcon 2 Purple Circle','MinimapIcon 2 Purple Circle\n    PlayEffect Purple'],
  ['MinimapIcon 0 Blue Circle','MinimapIcon 1 Blue Circle'],
  ['"Warbow" "Visceral Quiver" "Primed Quiver"','"Warbow" "Visceral Quiver"'],
  ['"Chiming Staff" "Pyrophyte Staff"','"Chiming Staff" "Warbow"']
]){
  const changed=release.replace(from,to);
  assert.notEqual(changed,release);
  assert(!preflight(changed).ok,to);
}
const selected=new Set(defaults.goldSupplies);
assert.equal(selected.size,17);
for (const name of ['Greater Chaos Orb','Breachstone','Perfect Iron Rune','Omen of Sanctification','Raw Bloodstone'])
  assert(selected.has(name),name);
assert(!selected.has('Orb of Chance'));
for (const goldSupplies of [null,true,'Breachstone',['Breachstone','Breachstone'],['Mirror of Kalandra'],['Exalted Orb'],['invalid'],[1]])
  assert(!validSettings({...defaults,goldSupplies}));
assert(verified({t:1,config:defaults,text:release}));
assert.equal(defaults.theme,'red');
assert.equal(defaults.volume,'selective');
assert(!validSettings({...defaults,volume:'toString'}));
assert(!validSettings({...defaults,theme:'__proto__'}));
const redStyle = drop => resolve(redRules,drop).style;
const redCue = drop => {
  const st=redStyle(drop);
  return st.PlayAlertSound?.join(' ') || (st.PlayAlertSoundPositional && 'P'+st.PlayAlertSoundPositional.join(' '));
};
for(const [x,ray,icon,sound] of [
  [mirror,'Red','0 Red Star','6 235'],[money(div),'Red','0 Red Diamond','1 165'],
  [gem(20),'Purple','0 Purple Raindrop','5 145'],[primeBow,'Red','0 Red Star','6 235'],
  [amulet,'Green','0 Green Pentagon','8 135'],[{...amulet,ItemLevel:79},'White','1 White Circle'],
  [goldRing,'White','1 White Circle'],[money(ex,1),'Cyan','2 Cyan Diamond'],
  [money(ex,10),'Cyan','1 Cyan Diamond','P2 80'],[money(annul),'Blue','1 Blue Diamond','P3 90'],
  [money(annul,3),'Blue','1 Blue Diamond','P3 90'],[mapStone(16),'Red','0 Red Square','7 130'],
  [item('An Audience with the King','Map Fragments'),'Red','0 Red Square','1 165'],
  [item('Abyss Tablet','Tablet',{Rarity:'Unique'}),'Red','0 Red Triangle','4 105'],
  [item('Ritual Tablet','Tablet',{Rarity:'Unique'}),'White','1 White Triangle'],
  [money('Raw Bloodstone'),'Yellow','2 Yellow Hexagon'],
  [money('Greater Chaos Orb'),'Yellow','2 Yellow Diamond'],
  [item('Breachstone','Map Fragments'),'Yellow','2 Yellow Square'],
  [money('Orb of Chance'),'White','2 White Diamond']
]){
  assert.equal(redStyle(x).PlayEffect.join(' '),ray,x.BaseType);
  assert.equal(redStyle(x).MinimapIcon.join(' '),icon,x.BaseType);
  assert.equal(redCue(x),sound,x.BaseType);
}
assert.equal(redStyle(mirror).SetTextColor.join(' '),'181 0 31 255');
assert.equal(redStyle(mirror).SetBackgroundColor.join(' '),'255 249 243 255');
assert.equal(redStyle(money(div)).SetBackgroundColor.join(' '),'135 14 39 255');
for(const t of [14,15])assert.equal(redCue(mapStone(t)),undefined);
for(const base of ['Breach Splinter','Simulacrum Splinter'])for(const count of [1,2,3,4,7,8,19,20,21]){
  const x=money(base,count);
  assert.equal(redCue(x),count>=20?'5 130':count>=8?'P2 70':undefined,base+' '+count);
  if(count>=20)assert.equal(redStyle(x).PlayEffect.join(' '),'Red');
}
// Persistent priority beams change only the lifetime. No extra alerts, icons or hides.
const noBeam=rules=>rules.map(r=>r.raw.filter(l=>!l.trim().startsWith('PlayEffect ')));
const newLights=redRules.filter(r=>r.band==='A'&&r.desc.endsWith('지속광'));
assert.equal(newLights.length,3);
assert.deepEqual(noBeam(redRules.filter(r=>!newLights.includes(r))),noBeam(originalCampaign));
const countRays=(rules,n)=>rules.filter(r=>r.style.PlayEffect?.length===n).length;
assert.equal(countRays(redRules,1),168);
assert.equal(countRays(redRules,2),10);
let extended=0;
redRules.filter(r=>!newLights.includes(r)).forEach((r,i)=>{
  const old=originalCampaign[i].style.PlayEffect,now=r.style.PlayEffect;
  assert.equal(now?.[0],old?.[0]);
  if(now?.length!==old?.length){
    assert.equal(old[1],'Temp');
    assert.equal(now.length,1);
    extended++;
  }
});
assert.equal(extended,18);
for(const [drop,expected] of [
  [item('Key','Quest Items'),'Green'],[item('Torn Gloves','Gloves',{Rarity:'Unique'}),'Cyan'],
  [money('Chaos Orb'),'Yellow'],[money('Chaos Orb',3),'Cyan'],[money('Greater Exalted Orb'),'Yellow'],
  [money('Regal Orb',10),'Cyan'],[money("Artificer's Orb"),'White'],[money('Orb of Alchemy'),'White'],
  [money("Greater Jeweller's Orb"),'White'],[gem(18),'Purple'],[gem(18,false),undefined],
  [gem(19),'White'],[gem(20),'Purple'],[gem(8),'Red'],
  [money('Gold',2000),'Orange Temp'],[money('Gold',5000),'Orange'],
  [mapStone(14),'White Temp'],[mapStone(15),'Blue'],[mapStone(16),'Red'],
  [money('Breach Splinter',3),'White Temp'],[money('Breach Splinter',4),'Purple'],
  [money('Simulacrum Splinter',3),'White Temp'],[money('Simulacrum Splinter',4),'Purple']
]){
  for(const AreaLevel of [65,82]){
    const x={...drop,AreaLevel},now=resolve(redRules,x),before=resolve(originalCampaign,x);
    assert.equal(now.style.PlayEffect?.join(' '),expected,drop.BaseType);
    assert.equal(now.action,before.action);
    assert.deepEqual({...now.style,PlayEffect:undefined},{...before.style,PlayEffect:undefined},drop.BaseType);
  }
}
for(const [drop,beam] of [[money('Chaos Orb'),'Yellow'],[gem(5),'Purple']]){
  const r=resolve(redRules,{...drop,AreaLevel:64});
  assert.equal(r.band,'ACT');
  assert.equal(r.style.PlayEffect[0],beam);
}
for(const drop of [money('Chaos Orb'),gem(18),money('Orb of Chance'),item('Key','Quest Items')]){
  const r=resolve(redRules,drop),lines=release.split('\n');
  const i=lines.findIndex((line,j)=>j>=r.ln&&line.trim().startsWith('PlayEffect '));
  assert(i>=r.ln&&i<r.ln+r.raw.length);
  lines[i]+=' Temp';
  assert(!preflight(lines.join('\n')).ok,drop.BaseType);
}
for(const theme of ['red','classic','aurora'])for(const priorityDrops of [true,false])for(const extra of [true,false]){
  const cfg={...defaults,...palettes[theme],theme,priorityDrops,extra,watch:['Chaos Orb','Uncut Spirit Gem']};
  const report=preflight(generate(cfg)),active=rulesFor(cfg);
  assert(report.ok,report.errors.join(', '));
  for(const x of [money('Chaos Orb'),gem(18)]){
    const r=resolve(active,x);
    assert.equal(r.band,'SS');
    assert.equal(r.style.PlayEffect.length,1);
  }
}
// Every supply retains the same matching conditions, shape and sound in all sound modes.
for(const volume of ['selective','full','focus','off']){
 const prior=rulesFor({...redDefaults,volume});
 for(const goldSupplies of [defaults.goldSupplies,[...supplies],['Orb of Chance']]){
  const cfg={...defaults,volume,goldSupplies}, next=rulesFor(cfg);
  assert(validSettings(cfg)&&preflight(generate(cfg)).ok);
  for(const [,,classes,names] of prioritySupplies)for(const n of names.split('|')){
   for(const group of classes?classes.split('|'):['Stackable Currency']){
    const x=item(n,group),old=resolve(prior,x),now=resolve(next,x), gold=goldSupplies.includes(n);
    assert.equal(now.action,old.action,n);
    assert.equal(now.band,old.band,n);
    assert.deepEqual(now.raw.filter(l=>/^\s*(Class|Rarity)/.test(l)),old.raw.filter(l=>/^\s*(Class|Rarity)/.test(l)),n);
    const st=now.style;
    assert.equal(st.PlayEffect.join(' '),gold?'Yellow':'White',n);
    assert.equal(st.MinimapIcon.join(' '),'2 '+(gold?'Yellow ':'White ')+old.style.MinimapIcon[2],n);
    for(const key of ['PlayAlertSound','PlayAlertSoundPositional','DisableDropSoundIfAlertSound','SetFontSize'])
      assert.deepEqual(st[key],old.style[key],n);
    if(!gold)assert.deepEqual({...st,PlayEffect:old.style.PlayEffect},{...old.style},n);
    else{
      assert.equal(st.SetTextColor.join(' '),'255 241 196 255');
      assert.equal(st.SetBackgroundColor.join(' '),'53 35 9 255');
      assert.equal(st.SetBorderColor.join(' '),'255 205 118 255');
    }
    assert.equal(redCue(x),undefined,n);
   }
  }
 }
}
for(const custom of [{watch:['Breachstone']},{boost:{'Greater Chaos Orb':'SSS'}},{priorityDrops:false}]){
 const before=rulesFor({...redDefaults,...custom}), after=rulesFor({...defaults,...custom});
 for(const x of [item('Breachstone','Map Fragments'),money('Greater Chaos Orb')]){
  if(custom.priorityDrops===false||custom.watch?.includes(x.BaseType)||custom.boost?.[x.BaseType])
    assert.deepEqual(resolve(after,x).style,resolve(before,x).style);
 }
}
for(const base of uniqueNames){
  const group=base.endsWith(' Tablet')?'Tablet':base.endsWith(' Flask')?'Mana Flasks':'Other';
  const drop=item(base,group,{Rarity:'Unique'});
  const top=priorityBases.uniqueFirst.split('|').includes(base);
  // Diamond matches the existing high-value identification rule first.
  assert.equal(redCue(drop),top||base==='Diamond'?'4 105':undefined,base);
  assert.equal(redStyle(drop).MinimapIcon.join(' '),top?'0 Red Triangle':base==='Diamond'?'0 Orange Triangle':'1 White Triangle',base);
}
for(const [from,to] of [
  ['PlayEffect Yellow','PlayEffect Yellow Temp'],['2 Yellow Hexagon','2 White Hexagon'],
  ['255 205 118 255\n    PlayEffect Yellow','251 205 118 255\n    PlayEffect Yellow'],
  ['# Champagne gold: 17','# Champagne gold: 16'],
  ['PlayEffect Yellow','PlayEffect Yellow\n    PlayAlertSoundPositional 2 80\n    DisableDropSoundIfAlertSound'],
  ['PlayAlertSound 6 235','PlayAlertSound 6 300'],['PlayAlertSound 1 165','PlayAlertSound 1 300'],
  ['PlayAlertSoundPositional 2 80','PlayAlertSoundPositional 2 150'],
  ['DisableDropSoundIfAlertSound',''],['255 249 243 255','180 0 32 255']
]){
  const bad=release.replace(from,to);
  assert.notEqual(bad,release);
  assert(!preflight(bad).ok,to);
}
// Changing sound must leave the colour palette, beam duration and drawn icons alone.
const visual = rr => rr.map(r=>r.raw.filter(l=>!/^\s*(PlayAlertSound|DisableDropSound)/.test(l)));
for(const volume of ['full','focus','off'])assert.deepEqual(visual(rulesFor({...defaults,volume})),visual(redRules));
let runs=0;
for(const theme of ['red','aurora','classic'])
for(const mode of ['show','balanced','strict'])
for(const build of ['all','bow','summon'])
for(const volume of ['selective','full','focus','off'])
for(const size of [-2,0,2])
for(const fill of [false,true])
for(let stack=2;stack<=10;stack++){
  const config={...defaults,...palettes[theme],theme,mode,build,volume,size,fill,stack};
  const text=generate(config), audit=preflight(text), rules=parseFilter(text);
  assert(validSettings(config));
  assert.equal(resolve(rules,money('Chaos Orb')).style.PlayEffect.join(' '),'Yellow');
  assert.equal(resolve(rules,money('Orb of Chance')).style.PlayEffect.length,1);
  assert.equal(resolve(rules,mapStone(14)).style.PlayEffect[1],'Temp');
  const campaign=resolve(rules,{...rareBow,AreaLevel:64});
  assert.equal(campaign.style.PlayEffect.join(' '),build==='bow'?'Cyan':'Yellow Temp');
  assert.equal(+campaign.style.SetFontSize[0],(build==='bow'?41:36)+size);
  assert.equal(resolve(rules,{...rareBow,AreaLevel:65}).band==='ACT',false);
  assert(audit.ok, audit.errors.join(', '));
  assert.equal(rules.filter(r=>r.action==='Hide').length,({balanced:4,strict:7,show:0})[mode]);
  assert.equal(text.includes('PlayAlertSound'),volume!=='off');
  assert(!text.includes('CustomAlertSound') && !text.includes('Import '));
  assert.equal(resolve(rules,money(ex,stack-1)).band,'A');
  assert.equal(resolve(rules,money(ex,stack)).band,'S');
  const supply=resolve(rules,money('Greater Chaos Orb')).style;
  if(theme==='red'){
    assert.equal(supply.PlayEffect.join(' '),'Yellow');
    assert.equal(supply.MinimapIcon.join(' '),'2 Yellow Diamond');
    assert.equal(supply.PlayAlertSoundPositional?.join(' '),volume==='full'?'2 75':undefined);
  }
  assert.equal(resolve(rules,money(ex,stack-1)).style.PlayEffect.join(' '),'Cyan');
  assert.equal(resolve(rules,money(ex,stack)).style.PlayEffect.join(' '),'Cyan');
  if(volume==='selective'){
    assert.equal(resolve(rules,money(ex,stack-1)).style.PlayAlertSoundPositional,undefined);
    assert.equal(resolve(rules,money(ex,stack)).style.PlayAlertSoundPositional.join(' '),'2 80');
    assert.equal(resolve(rules,mirror).style.PlayAlertSound.join(' '),'6 235');
  }
  const top=resolve(rules,primeBow).style;
  assert.equal(top.MinimapIcon.join(' '),'0 Red Star');
  assert.deepEqual(top.PlayAlertSound,resolve(rules,mirror).style.PlayAlertSound);
  const core=resolve(rules,amulet).style, secondary=resolve(rules,goldRing).style;
  assert.equal(core.PlayEffect.join(' '),'Green');
  assert.equal(secondary.PlayEffect.join(' '),'White');
  assert.equal(core.PlayAlertSound?.join(' '),volume==='off'?undefined:'8 '+(volume==='focus'?130:volume==='selective'?135:230));
  assert.equal(secondary.PlayAlertSoundPositional?.join(' '),volume==='full'?'2 150':undefined);
  for(const n of [1,2,3,20])assert.equal(resolve(rules,money(annul,n)).style.PlayEffect.join(' '),'Blue');
  for(const r of rules){
    assert.equal(!!(r.style.PlayAlertSound||r.style.PlayAlertSoundPositional),!!r.style.DisableDropSoundIfAlertSound);
    assert(!(r.style.PlayAlertSound&&r.style.PlayAlertSoundPositional));
    if (volume==='focus'&&r.band==='S') assert(!r.style.PlayAlertSound&&!r.style.PlayAlertSoundPositional);
  }
  runs++;
}
console.log('OK –',runs,'combinations,',covered.size,'new bases,',rulesFor(defaults).length,'rules,',preflight(generate()).checks,'preflight checks');

// Run from the repository with node tests/filter.test.cjs. No browser or third-party dependencies.
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { runInNewContext } = require('node:vm');

const read = name => fs.readFileSync(path.join(__dirname, '..', name), 'utf8');
const html = read('Min-POE2-Studio.html');
const source = html.split('<script>')[1].split('const $=id=>')[0];
const { defaults, classicDefaults, catalog, palettes, generate, parseFilter, resolve, preflight, verified,
  money, item, mapStone, gem, flask, ex, div, mirror, retiredFlasks, robes, validSettings } =
  runInNewContext(source + '\n;({ defaults, classicDefaults, catalog, palettes, generate, parseFilter, resolve, preflight, verified, money, item, mapStone, gem, flask, ex, div, mirror, retiredFlasks, robes, validSettings })');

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

const rulesFor = (cfg = defaults) => parseFilter(generate(cfg));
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
const previous = { ...defaults };
delete previous.orbPillars;
const previousText = generate(previous);
assert.equal(createHash('sha256').update(previousText).digest('hex'), '514c8eef4da6588e6bdd29ff0fb095bfb0d81003d18bdcc8783b7a0180fa39d5');
assert(verified({t:1, config:previous, text:previousText}));
assert.equal(generate({...defaults,orbPillars:false}),previousText);
assert(!validSettings({...defaults,orbPillars:'no'}));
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
    const config = {...defaults,...palettes[theme],theme,extra,...overrides};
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
for (const [n, light] of [[13, undefined], [14, 'Cyan Temp'], [15, 'Blue'], [16, 'Blue'], [17, 'Blue']]) {
  assert.equal(has(mapStone(n), 'PlayEffect'), light);
}
for (const [n, light] of [[3, undefined], [4, 'Purple Temp'], [7, 'Purple Temp'], [8, 'Purple'], [19, 'Purple'], [20, 'Purple']]) {
  assert.equal(has(money('Breach Splinter', n), 'PlayEffect'), light);
  assert.equal(!!has(money('Breach Splinter', n), 'PlayAlertSoundPositional'), n >= 20);
}
assert.equal(has(money('Simulacrum Splinter'), 'PlayEffect'), 'Purple Temp');
assert.equal(has(money('Gold', 1999), 'PlayEffect'), undefined);
assert.equal(has(money('Gold', 2000), 'PlayEffect'), 'Orange Temp');
assert.equal(has(money('Gold', 5000), 'PlayEffect'), 'Orange');
assert.equal(resolve(current, { ...robes, Rarity:'Unique', Quality:21 }).band, 'SS');
assert.equal(resolve(current, { ...robes, Rarity:'Unique', TwiceCorrupted:true }).band, 'SS');
assert.equal(resolve(current, { ...robes, Rarity:'Unique', Sockets:3 }).band, 'SS');
assert.equal(resolve(current, item('Amanamu\'s Tithe','Support Gems')).band,'S');
assert.equal(resolve(current, item('Perfect Stone Rune','Augment')).band,'S');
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

const pin = rulesFor({ ...defaults, mode:'strict', watch:['Scroll of Wisdom','Transmutation Shard','Tattered Robe','Gargantuan Life Flask'] });
for (const drop of [money('Scroll of Wisdom'), money('Transmutation Shard'), robes, flask({})]) {
  assert.equal(resolve(pin, drop).band, 'SS');
}
const promoted = rulesFor({ ...defaults, boost:{ 'Orb of Annulment':'SSS', 'Exalted Orb':'SS' } });
assert.equal(resolve(promoted, money('Orb of Annulment')).band, 'SSS');
assert.equal(resolve(promoted, money(ex, 10)).band, 'SS');

for (const mode of ['show', 'balanced', 'strict']) for (const cleanup of [true, false]) {
  const rules = rulesFor({ ...defaults, mode, cleanup });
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

const text = generate();
for (const [from,to] of [
 ['StackSize = 1\n','StackSize >= 1\n'],['Quality = 0','Quality <= 1'],['DropLevel <= 30','DropLevel <= 60'],
 ['PlayEffect Pink','PlayEffect Purple'],['0 Pink Star','2 Pink Star'],['PlayAlertSound 6 255','PlayAlertSound 6 355'],
 ['PlayEffect Cyan','PlayEffect Gold'],['"Scroll of Wisdom"','"Exalted Orb"'],['"Lesser Life Flask"','"Ultimate Life Flask"'],
 ['PlayEffect Pink','CustomAlertSound sound.wav'],['AlwaysShow True','AlwaysShow False']
]) {
  const unsafe=text.replace(from,to);
  assert.notEqual(unsafe,text,from);
  assert.equal(preflight(unsafe).ok, false, to);
}
assert(!preflight(text.trimEnd().replace(/Show$/, 'Hide')).ok);
for(const color of ['#000000','#777777','#FFFFFF']){
  assert(preflight(generate({...defaults,red:color,gold:color})).ok);
}
let runs=0;
for(const theme of ['aurora','classic'])
for(const mode of ['show','balanced','strict'])
for(const build of ['all','bow','summon'])
for(const volume of ['full','focus','off'])
for(const size of [-2,0,2])
for(const fill of [false,true])
for(let stack=2;stack<=10;stack++){
  const config={...defaults,...palettes[theme],theme,mode,build,volume,size,fill,stack};
  const text=generate(config), audit=preflight(text), rules=parseFilter(text);
  assert(validSettings(config));
  assert(audit.ok, audit.errors.join(', '));
  assert.equal(rules.filter(r=>r.action==='Hide').length,({balanced:4,strict:7,show:0})[mode]);
  assert.equal(text.includes('PlayAlertSound'),volume!=='off');
  assert(!text.includes('CustomAlertSound') && !text.includes('Import '));
  assert.equal(resolve(rules,money(ex,stack-1)).band,'A');
  assert.equal(resolve(rules,money(ex,stack)).band,'S');
  assert.equal(resolve(rules,money(ex,stack-1)).style.PlayEffect.join(' '),'Cyan');
  assert.equal(resolve(rules,money(ex,stack)).style.PlayEffect.join(' '),'Cyan');
  for(const n of [1,2,3,20])assert.equal(resolve(rules,money(annul,n)).style.PlayEffect.join(' '),'Blue');
  for(const r of rules){
    assert.equal(!!(r.style.PlayAlertSound||r.style.PlayAlertSoundPositional),!!r.style.DisableDropSoundIfAlertSound);
    if (volume==='focus'&&r.band==='S') assert(!r.style.PlayAlertSound&&!r.style.PlayAlertSoundPositional);
  }
  runs++;
}
console.log('OK –',runs,'combinations,',covered.size,'new bases,',current.length,'rules,',preflight(text).checks,'preflight checks');

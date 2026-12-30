// Portable schema checks, run from repository root with macOS jsc.
var memory={};
globalThis.localStorage={getItem:function(k){return memory[k]||null;},setItem:function(k,v){memory[k]=v;}};
load('src/layout-schema.js');
var S=globalThis.PallaLayoutSchema, n=0;
function check(c,m){if(!c)throw new Error(m);n++;}
check(Object.keys(S.PRESETS).join(',')==='study-canvas','Single curated preset');
check(S.getDefaultConfig().presetId==='study-canvas','New default');
check(S.validateAndMigrate({presetId:'classic'}).presetId==='study-canvas','Legacy preset migrates');
check(S.validateAndMigrate({presetId:'focus',optionsMode:'stack',expPlacement:'side'}).optionsMode==='stack','Manual options preference preserved');
check(S.validateAndMigrate({presetId:'focus',optionsMode:'stack',expPlacement:'side'}).expPlacement==='side','Manual explanation preference preserved');
check(S.applyPreset('classic').presetId==='study-canvas','Retired preset reset');
check(S.loadConfig().presetId==='study-canvas','New preset persists');
print('PASS '+n+' Study Canvas schema checks');

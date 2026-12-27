// Named islands let letters, levers and respawn flags follow their own landing.
// Coordinates in this file mark the centre of the walkable top, in world units.
(() => {
  'use strict';
  const originals = window.Worlds;
  const chapters = originals.map(level => [level]);
  const rock = (id, x, y, w = 144, extra = {}) => ({id, x: x-w/2, y, w, h: 24, type:'solid', ...extra});
  const bridge = group => ({type:'bridge', group});
  const gold = {onlyRole:0}, pink = {onlyRole:1};
  const ice = {type:'ice'}, bounce = {type:'bounce'};
  const fragile = (on = 1) => ({type:'crumble', on});
  const pulse = (phase, on = 3.2, period = 5) => ({type:'blink', on, period, phase});
  const ferry = (x, y, period, phase = 0) => ({type:'moving', move:{x,y,period,phase}});
  const tide = (base, amp, period, phase = 0) => ({base,amp,period,phase});
  const gust = (x, y, w, bottom, opts = {}) => ({x, y, w, h:bottom-y, ay:-3200,...opts});
  const teeth = (x,y,w) => ({x,y:y-25,w,h:25});
  const patrol = (x,y,w,dx,dy,period,phase=0) => ({x:x-w/2,y:y-27,w,h:27,move:{x:dx,y:dy,period,phase}});
  // These barriers withdraw while the partner holds the named switch.
  const lock = (offGroup, safeGroup, x, floorY, width, sweep, period) =>
    ({...patrol(x,floorY,width,sweep,0,period),offGroup,safeGroup});
  const lever = (id, role, group, grace = null) => ({id,role,group,grace});
  const twins = (a,b,group='pair') => [{id:a,role:0,group,both:true},{id:b,role:1,group,both:true}];

  function add(chapter, name, tip, platforms, route) {
    const at = Object.fromEntries(platforms.map(r => [r.id,{x:r.x+r.w/2,y:r.y}]));
    const start = route.start || ['a','b'];
    const spawn = start.map((id,role) => ({
      x:at[id].x+(start[0]===start[1] ? (role ? 39 : -39) : 0), y:at[id].y
    }));
    const letters = route.mail.flatMap((ids,role) => ids.map(id => ({
      x:at[id].x, y:at[id].y-54, role, move:platforms.find(r=>r.id===id).move
    })));
    const pads = route.pads.map(({id,role,group,grace,both}) => ({
      ...at[id], role, group, w:76, latch:grace==null, grace:grace??0, both:!!both
    }));
    const checkpoints = (route.flags || []).map(flag => {
      const [id,role] = Array.isArray(flag) ? flag : [flag,null];
      const here = at[id];
      const crowded = letters.some(l => l.x === here.x && l.y === here.y-54) ||
        pads.some(p => p.x === here.x && p.y === here.y);
      // Put the flag pole at the side when a collectible occupies the centre.
      return crowded ? {x:here.x-55, y:here.y, role, respawn:here} : {...here,role};
    });
    chapters[chapter].push({
      name, subtitle: originals[chapter].subtitle, tip, width:1440, height:720,
      platforms, spawn, letters, pads, checkpoints, stack:!!route.stack,
      requiredGroups: [...new Set(pads.filter(p=>p.latch).map(p=>p.group))],
      goal: {x:at.end.x-65,y:at.end.y-98,w:130,h:100},
      wind:route.wind || [], water:route.water, spikes:route.spikes || []
    });
  }

  // Chapter 1. Learn to split, relay, give a boost and hold a bridge.
  add(0,'邮差分两路','先往两边爬，再同时踩住双心踏板。',[
    rock('a',720,635,272),rock('c',503,548),rock('d',937,548),
    rock('e',315,464,170),rock('f',1125,464,170),rock('g',123,371,178,gold),rock('h',1317,371,178,pink),
    rock('i',303,275,182),rock('j',1137,275,182),rock('k',495,208,182,bridge('pair')),
    rock('m',945,208,182,bridge('pair')),rock('end',720,150,245),rock('safety',720,697,1440)
  ],{start:['a','a'],mail:[['c','g'],['d','h']],pads:twins('i','j'),flags:[['g',0],['h',1]]});

  add(0,'回执接力','从高台边缘起跳。小老虎在最高点冲刺，小羊按住飘浮。',[
    rock('a',132,614,264),rock('b',1308,614,264),rock('safety',720,694,1440),
    rock('c',586,532,188),rock('d',854,532,188),
    rock('i',395,436,177,bridge('moon')),rock('j',1045,436,177,bridge('sun')),
    rock('k',208,345,159,gold),rock('m',1232,345,159,pink),
    rock('n',396,255,158),rock('q',1044,255,158),
    rock('o',559,176,154),rock('r',881,176,154),rock('end',720,134,145)
  ],{mail:[['c','k'],['d','m']],pads:[lever('c',0,'sun'),lever('d',1,'moon')],flags:[['c',0],['d',1]]});

  add(0,'借我一双耳朵','小羊站在高墙下。小老虎先跳到羊头上，再起跳开桥。',[
    rock('a',135,628,251),rock('c',333,548),rock('d',520,548,195),
    rock('e',619,379,172,gold),rock('f',767,455,166,bridge('sun')),rock('g',944,370,175),
    rock('h',1123,292,139),rock('i',1314,211,168),rock('j',1101,148,133,bridge('moon')),
    rock('k',926,202,147,bridge('moon')),rock('end',733,127,168)
  ],{start:['a','a'],stack:true,mail:[['e','h'],['c','i']],
    pads:[lever('e',0,'sun'),lever('i',1,'moon')],flags:['g']});

  add(0,'等你过桥','小羊在右边压住粉灯。小老虎过桥后，踩金灯接小羊。',[
    rock('a',105,625,196),rock('b',1332,608,190),rock('c',294,532),rock('d',1132,508),
    rock('e',483,430,148,bridge('hold')),rock('f',655,334,142,bridge('hold')),
    rock('g',832,274,158),rock('h',1004,407,126,bridge('sun')),
    rock('i',1186,315,142,bridge('sun')),rock('j',1337,211,155,pink),
    rock('k',1028,199,140,bridge('sun')),rock('m',632,196),rock('n',446,275),
    rock('end',230,188,215)
  ],{mail:[['c','f','n'],['i','j']],pads:[lever('d',1,'hold',.86),lever('g',0,'sun')],
    flags:[['g',0],['j',1]]});

  add(0,'飞越屋脊','等灯台亮起再往外跳。一起点亮楼顶的双灯，再去中间取信。',[
    rock('a',533,633,181),rock('b',907,633,181),rock('c',319,554,150),rock('d',1121,554,150),
    rock('e',119,462,170,pulse(0,4.3,5.8)),rock('f',1321,462,170,pulse(2.9,4.3,5.8)),rock('g',310,367,134,gold),
    rock('h',1130,367,134,pink),rock('i',489,290,131),rock('j',951,290,131),
    rock('k',720,544,148,ferry(70,0,4)),rock('m',720,442,155,bridge('pair')),
    rock('n',720,328,122,bridge('pair')),rock('o',720,215,138,bridge('pair')),
    rock('end',720,110,178)
  ],{mail:[['e','i','m'],['f','j','o']],pads:twins('i','j'),flags:[['g',0],['h',1]]});

  // Chapter 2. Low piers flood; ferries can carry a standing player to a better launch.
  add(1,'两束灯光','退潮时跨过低礁，先在内湾同时亮灯，再各自折返灯塔。',[
    rock('a',102,475,192),rock('b',1338,475,192),rock('c',302,553,128),rock('d',1138,553,128),
    rock('e',474,449,118,ferry(52,15,3.8)),rock('f',966,449,118,ferry(-52,15,3.8)),
    rock('g',610,353,135),rock('h',830,353,135),rock('i',421,281,137,bridge('pair')),
    rock('j',1019,281,137,bridge('pair')),rock('k',231,208,156),rock('m',1209,208,156),
    rock('n',464,160,156),rock('q',976,160,156),rock('end',720,130,235)
  ],{mail:[['c','g','k'],['d','h','m']],pads:twins('g','h'),flags:[['g',0],['h',1]],
    water:tide(628,112,6.5,.8),spikes:[patrol(720,263,80,178,0,5.9)]});

  add(1,'贝壳换乘','小老虎踩金灯收起尖刺，等小羊去最左边开闸。',[
    rock('a',1316,483,232),rock('c',1103,542,122),rock('d',912,469,118,fragile(1.08)),
    rock('e',718,380,153),rock('f',518,452,132,ferry(45,16,4)),rock('g',303,481,134),
    rock('h',117,373,176),rock('i',282,279,135,bridge('west')),rock('j',503,230,141,bridge('west')),
    rock('k',806,196,125,ferry(148,0,5.6)),rock('m',1088,200,130),rock('end',1310,138,200)
  ],{start:['a','a'],mail:[['d','g','j'],['c','g','h','m']],pads:[lever('e',0,'east',.7),lever('h',1,'west')],
    flags:['e','h'],water:tide(625,105,6.7,.5),spikes:[lock('east','west',303,482,144,18,4.8)]});

  add(1,'夜航浮标','小老虎守住码头，小羊乘升降船去对岸。灯亮了就能松手。',[
    rock('a',117,541,216),rock('c',303,455,147),rock('d',504,371,134,bridge('hold')),
    rock('e',715,413,111,ferry(0,102,4.5)),rock('f',915,304,121,pink),rock('g',1113,213),
    rock('h',1320,306,154),rock('i',1150,414,126),rock('j',946,519,146,bridge('pink')),
    rock('k',696,554,146,ferry(85,0,5.2)),rock('m',490,582,114,bridge('pink')),
    rock('n',305,331,142,bridge('pink')),rock('q',481,221,150,bridge('pink')),
    rock('end',681,130,191)
  ],{start:['a','a'],mail:[['m','j','q'],['d','g','i']],
    pads:[lever('c',0,'hold',.85),lever('h',1,'pink')],flags:[['h',1]],
    water:tide(648,88,6.7,1.2),spikes:[patrol(724,231,75,120,0,4.7)]});

  add(1,'海灯接力','小羊取近岸的信，小老虎沿北线开闸。两人在双灯处汇合。',[
    rock('a',91,446,169),rock('b',128,529,188),
    rock('c',292,358,120),rock('d',322,536,137,pink),
    rock('e',502,290,145,bridge('rose')),rock('f',511,450,126,bridge('gold')),
    rock('g',732,379,127,ferry(78,0,4.75)),rock('h',916,452,131),
    rock('i',1097,557,117),rock('j',1309,464,174),rock('k',1133,363,137),
    rock('m',1309,269,146),rock('n',930,243,137),rock('o',742,169,146,bridge('pair')),
    rock('end',545,130,191)
  ],{mail:[['c','e','n'],['d','i','m']],
    pads:[lever('c',0,'gold'),lever('d',1,'rose'),...twins('n','m')],flags:['h','k'],
    water:tide(626,106,5.5),spikes:[patrol(706,465,110,105,0,4.2)]});

  add(1,'潮间邮路','先去低处找两封信。等船靠岸一起点灯，沿上层折返出口。',[
    rock('a',120,475,205),rock('c',309,558,129),rock('d',516,468,136),
    rock('e',734,507,108,ferry(83,28,4.5)),rock('f',951,554,119),
    rock('g',1148,454,146),rock('h',1330,357,160),rock('i',1145,254,134,bridge('pair')),
    rock('j',945,313,102,fragile(.72)),rock('k',752,219,126,ferry(0,35,4.36)),
    rock('m',548,175,116,pulse(.6,2.5,4.8)),rock('n',347,274,147),rock('q',137,235,138),
    rock('end',347,141,168)
  ],{start:['a','a'],mail:[['c','g','m'],['f','h','q']],pads:twins('g','h'),
    flags:['d','h'],water:tide(621,111,6.4,.1),spikes:[patrol(767,324,78,130,0,5.7)]});

  // Chapter 3. Springs have automatic take-off, so aim while still in the air.
  add(2,'两篮蜜桔','弹上两端的果树摘第一颗桔子，再一起踩亮树梢上的开关。',[
    rock('a',501,633,164),rock('b',939,633,164),rock('c',309,579,114,bounce),rock('d',1131,579,114,bounce),
    rock('e',118,385,144),rock('f',1322,385,144),rock('g',314,317),rock('h',1126,317),
    rock('i',487,254,121,bridge('pair')),rock('j',953,254,121,bridge('pair')),
    rock('k',711,390,109,{...bounce,move:{x:44,y:0,period:5.6}}),rock('end',720,179,164)
  ],{mail:[['e','i'],['f','j']],pads:twins('g','h'),flags:[['e',0],['f',1]],
    spikes:[teeth(627,670,186)]});

  add(2,'竹篮传递','小羊开通果树下层。小老虎到达最右边后，开启回山顶的果道。',[
    rock('a',134,609,234),rock('c',344,531,119,bounce),rock('d',542,337,184),
    rock('e',729,417,105,fragile(.75)),rock('f',912,493,111,bounce),
    rock('g',1102,295,149),rock('h',1318,392,174),rock('i',1280,169,149,pink),
    rock('j',884,191,130,bridge('sun')),rock('k',668,127,123,bridge('sun')),
    rock('m',403,177,143,bridge('sun')),rock('end',158,121,228),
    rock('n',711,548,128,bridge('rose'))
  ],{start:['a','a'],mail:[['d','e','h','m'],['g','i','k']],pads:[lever('d',1,'rose'),lever('h',0,'sun')],
    flags:['d','g'], spikes:[teeth(430,662,690),patrol(691,257,74,146,0,4.2)]});

  add(2,'山坡蹦蹦车','蘑菇上方的木车会横穿山谷，先坐稳再跳。遇到对面的灯就停下等人。',[
    rock('a',124,597,219),rock('b',1320,591,184),
    rock('c',311,544,113,bounce),rock('d',1130,538,113,bounce),
    rock('e',487,340,121,ferry(59,11,4.8)),rock('f',953,334,121,ferry(-59,11,4.8)),
    rock('g',653,437,125),rock('h',817,445,125),
    rock('i',344,239,143,bridge('pair')),rock('j',1096,233,143,bridge('pair')),
    rock('k',129,150,166),rock('m',1311,147,163),
    rock('n',510,140,118,bridge('pair')),rock('q',930,140,118,bridge('pair')),
    rock('end',720,161,151)
  ],{mail:[['e','g','k'],['f','h','m']],pads:twins('g','h'),flags:[['g',0],['h',1]],
    spikes:[teeth(348,653,743),patrol(718,249,111,172,0,4.1)]});

  add(2,'晚风满筐','从两边弹上山腰，点亮对面的路。最后借中间的高蘑菇跃上风车顶。',[
    rock('a',128,622,222),rock('b',1312,622,222),
    rock('c',309,550,98,{...bounce,move:{x:42,y:0,period:4.5}}),
    rock('d',1131,550,98,{...bounce,move:{x:-42,y:0,period:4.5}}),
    rock('e',504,352,148),rock('f',936,352,148),
    rock('g',342,261,139,bridge('east')),rock('h',1098,261,139,bridge('west')),
    rock('i',134,168,151),rock('j',1306,168,151),
    rock('k',303,431,113,fragile(1.2)),rock('m',1137,431,113,fragile(1.2)),
    rock('n',720,461,122,{...bounce,impulse:1055}),rock('end',720,208,171,bridge('pair'))
  ],{mail:[['e','g','i'],['f','h','j']],pads:[lever('e',0,'west'),lever('f',1,'east'),...twins('i','j')],
    flags:[['e',0],['f',1]],spikes:[teeth(390,646,663)]});

  add(2,'风车接力赛','越过果园，等两人都站上尽头的双灯，再从高处乘车返回。',[
    rock('a',125,625,235),rock('c',330,570,122,bounce),rock('d',494,372,138),
    rock('e',679,471,121,fragile(.85)),rock('f',854,559,100,bounce),
    rock('g',1036,369,147),rock('h',1232,463,116,{...bounce,move:{x:37,y:0,period:4}}),rock('i',1351,268,156),
    rock('j',1136,183,132,bridge('pair')),rock('k',911,157,118,pulse(.3,2.45,4.6)),
    rock('m',669,220,115,ferry(91,0,4.7)),rock('n',430,164,117),
    rock('q',235,252,119,fragile(.9)),rock('end',98,142,171)
  ],{start:['a','a'],mail:[['d','g','k','q'],['e','i','n']],pads:twins('g','i'),
    flags:['d','g','i'],spikes:[teeth(373,665,901),patrol(647,297,92,146,0,4.4)]});

  // Chapter 4. The two shores trade places, and several ferries cross in mid-air.
  add(3,'换岸星光','在湖心擦肩而过，去另一岸收信。两个人都站上岸边的高台再返回。',[
    rock('a',111,623,196),rock('b',1329,623,196),
    rock('c',309,541),rock('d',1131,541),
    rock('e',492,454,118,ferry(68,19,4.7)),rock('f',948,454,118,ferry(-68,19,4.7)),
    rock('g',720,370,177),rock('h',526,287,145,bridge('right')),rock('i',914,287,145,bridge('left')),
    rock('j',317,210,162,pink),rock('k',1123,210,162,gold),rock('end',720,166,160,bridge('pair'))
  ],{mail:[['c','i','k'],['d','h','j']],pads:[lever('c',0,'left'),lever('d',1,'right'),...twins('k','j')],
    flags:['g'],water:tide(696,37,5.3),spikes:[patrol(719,469,84,102,0,4.6)]});

  add(3,'飞鱼号','沿下层坐船去码头。小羊压住粉灯，小老虎沿船顶赶到金灯。',[
    rock('a',134,565,232),rock('c',355,495,146,ferry(46,9,4.7)),rock('d',568,557,134),
    rock('e',816,572,117,ferry(116,11,5.6)),rock('f',1086,520,120),rock('g',1309,442,190),
    rock('h',1114,339,128,bridge('hold')),rock('i',914,263,117,bridge('hold')),
    rock('j',700,181,163),rock('k',505,302,125,bridge('sun')),
    rock('m',322,223,147),rock('n',546,425,135,bridge('sun')),rock('end',119,132,191)
  ],{start:['a','a'],mail:[['f','i','m'],['d','g','n']],pads:[lever('g',1,'hold',1.2),lever('j',0,'sun')],
    flags:['d',['j',0]],water:tide(651,72,5.8),spikes:[lock('hold','sun',1064,333,92,127,3.9)]});

  add(3,'月光站台','沿上下两条船线接力。上船别急着走，等它靠近下一座码头。',[
    rock('a',92,606,167),rock('b',110,349,185),
    rock('c',276,519,117,gold),rock('d',318,247,136,pink),
    rock('e',502,575,106,ferry(92,0,4.6)),rock('f',602,326,117,ferry(153,0,5.7)),
    rock('g',761,482,149,bridge('pink')),rock('h',889,235,162,bridge('gold')),
    rock('i',957,550,91,fragile(.69)),rock('j',1102,326,128),rock('k',1170,482,134),
    rock('m',1325,389,153),rock('n',1308,191,147,bridge('pair')),rock('end',1076,129,158)
  ],{mail:[['c','g','i','k'],['d','h','j']],pads:[lever('c',0,'gold'),lever('d',1,'pink'),...twins('m','j')],
    flags:[['k',0],['j',1]],water:tide(682,64,4.8),spikes:[patrol(733,402,91,122,0,4.8)]});

  add(3,'借一束月光','小老虎踩住金灯，等小羊跳过升降船。粉灯常亮后，再借羊头跃上高台。',[
    rock('a',128,609,224),rock('c',341,506,169),rock('d',541,414,135,bridge('hold')),
    rock('e',750,390,108,ferry(0,102,4.8)),rock('f',945,332,164),
    rock('g',1131,421,120,pulse(0,2.9,4.7)),rock('h',1323,324,156),rock('i',536,497,132,bridge('pink')),
    rock('j',737,479,146,bridge('pink')),rock('k',944,449,156,bridge('pink')),
    rock('m',1059,156,130,gold),rock('n',862,202,136,bridge('home')),
    rock('q',640,144,146),rock('end',393,186,207)
  ],{start:['a','a'],stack:true,mail:[['d','m','q'],['f','h','n']],
    pads:[lever('c',0,'hold',.97),lever('h',1,'pink'),lever('m',0,'home')],flags:['f'],
    spikes:[lock('hold','pink',741,338,80,147,4.2)]});

  add(3,'银河列车','先过最下面的浮轨。绕到两侧开灯，再乘上层摆渡船回到星星门。',[
    rock('a',104,610,178),rock('b',1336,610,178),rock('c',312,557,125),rock('d',1128,557,125),
    rock('e',517,495,107,ferry(81,0,4)),rock('f',923,495,107,ferry(-81,0,4.6)),
    rock('g',720,388,164),rock('h',513,296,142,bridge('pink')),rock('i',927,296,142,bridge('gold')),
    rock('j',323,359,112,fragile(1.2)),rock('k',1117,359,112,fragile(1.2)),
    rock('m',127,268,154),rock('n',1313,268,154),
    rock('o',409,180,125,ferry(119,19,5.3)),rock('q',1031,180,125,ferry(-119,19,5.3)),
    rock('end',720,130,216,bridge('pair'))
  ],{mail:[['c','h','m'],['d','i','n']],pads:[lever('c',0,'gold'),lever('d',1,'pink'),...twins('m','n')],
    flags:['g',['m',0],['n',1]],spikes:[patrol(719,552,116,279,0,5.3),patrol(720,252,90,126,0,4.9)],water:tide(686,45,6)});

  // Chapter 5. Players can stop in a gust to rise, then steer out of it.
  add(4,'两只风筝','先朝两侧山脚走，给搭档开风柱。升起来以后，朝中间的冰面落下。',[
    rock('a',244,620,212),rock('b',1196,620,212),rock('c',83,514,143),rock('d',1357,514,143),
    rock('e',499,343,141,ice),rock('f',941,343,141,ice),
    rock('g',622,237,111),rock('h',818,237,111),rock('end',720,129,166,bridge('pair'))
  ],{mail:[['c','e','g'],['d','f','h']],pads:[lever('c',0,'right'),lever('d',1,'left'),...twins('g','h')],
    wind:[gust(275,212,98,652,{group:'left'}),gust(1067,212,98,652,{group:'right'})],
    spikes:[patrol(720,353,70,168,0,3.75)]});

  add(4,'冰河信使','山腰有横风。逆风提前起跳，顺风提前刹车，点亮山脚两端的开关。',[
    rock('a',718,628,236),rock('c',501,535,144,ice),rock('d',935,535,144,ice),
    rock('e',319,447,119,fragile(.92)),rock('f',1117,447,119,fragile(.92)),
    rock('g',125,349,163),rock('h',1311,349,163),
    rock('i',318,251,137,bridge('right')),rock('j',1118,251,137,bridge('left')),
    rock('k',521,195,138,ice),rock('m',915,195,138,ice),rock('end',720,121,163)
  ],{start:['a','a'],mail:[['c','e','g','k'],['d','f','h','m']],
    pads:[lever('g',0,'left'),lever('h',1,'right')],flags:[['g',0],['h',1]],
    wind:[gust(320,274,155,568,{ax:278,ay:0}),gust(964,274,155,568,{ax:-278,ay:0})],
    spikes:[patrol(720,270,94,142,0,4.8)]});

  add(4,'会呼吸的山谷','等第一阵风升起来。小老虎开启高处的风柱，小羊滑到另一侧放下冰桥。',[
    rock('a',144,615,261),rock('c',433,367,167),rock('d',646,452,136,ice),
    rock('e',846,543,175),rock('f',1175,317,157),rock('g',1332,208,148),
    rock('h',965,215,144,bridge('moon')),rock('i',730,152,153,bridge('moon')),
    rock('j',516,211,127,fragile(.91)),rock('end',313,126,183)
  ],{start:['a','a'],mail:[['c','d','h'],['e','g','j']],
    pads:[lever('c',0,'sun'),lever('g',1,'moon')],flags:['c','e','f'],
    wind:[gust(171,238,137,636,{period:5,on:3.1,phase:.35}),
          gust(873,167,151,576,{period:4.6,on:2.65,phase:1.3,group:'sun'})],
    spikes:[patrol(735,314,83,89,0,4.1)]});

  add(4,'檐下雪橇','先下山踩亮谷底的双灯，再沿两条冰梯换边。最后一起乘风登顶。',[
    rock('a',99,281,157),rock('b',1341,281,157),rock('c',296,363,132,ice),
    rock('d',1144,363,132,ice),rock('e',463,467,110,fragile(.92)),rock('f',977,467,110,fragile(.92)),
    rock('g',588,589,146),rock('h',852,589,146),rock('i',716,488,108,bridge('pair')),
    rock('j',523,381,128,bridge('pair')),rock('k',917,381,128,bridge('pair')),
    rock('m',389,270,137),rock('n',1051,270,137),rock('end',720,148,192)
  ],{mail:[['c','g','n'],['d','h','m']],pads:twins('g','h'),
    wind:[gust(658,182,124,381,{group:'pair'})],
    spikes:[teeth(0,682,520),teeth(920,682,520),patrol(720,355,74,113,0,5.4)]});

  add(4,'日照金山','小羊先上右峰，借风送小老虎到左峰。下坡找回信，再踩双灯看日出。',[
    rock('a',98,622,178),rock('b',1304,626,254),
    rock('c',295,527,177),rock('d',976,371,167,ice),
    rock('e',775,455,138),rock('f',554,320,152,ice),
    rock('g',348,221,165),rock('h',141,125,174),
    rock('i',636,616,158),rock('j',855,542,142,bridge('west')),
    rock('k',1011,427,126,bridge('west')),rock('m',1293,304,167),
    rock('n',1021,205,139),rock('q',837,181,136,bridge('pair')),
    rock('r',463,140,142,bridge('pair')),rock('end',656,141,188,bridge('pair'))
  ],{mail:[['c','g','h','f'],['d','i','m','n']],pads:[lever('e',1,'east'),lever('g',0,'west'),...twins('h','n')],
    flags:[['g',0],['i',1]],wind:[gust(1069,237,122,647),gust(376,154,95,551,{group:'east'})],
    spikes:[lock('east','west',451,415,91,101,4.5),patrol(704,272,87,75,0,4.5)]});

  // Chapter 6. Combine all prior mechanics on the way back to the city.
  add(5,'错峰亮灯','在高处拿到信，再折回同色踏板。灯台变暗前，跳向下一块。',[
    rock('a',721,632,238),rock('c',510,539,124,pulse(.15,2.55,4.7)),rock('d',930,539,124,pulse(2.5,2.55,4.7)),
    rock('e',323,439,143),rock('f',1117,439,143),rock('g',127,346,146),
    rock('h',1313,346,146),rock('i',296,244,110,bridge('moon')),rock('j',1144,244,110,bridge('sun')),
    rock('k',510,197,125,ferry(77,22,4.7)),rock('m',930,197,125,ferry(-77,22,4.7)),
    rock('end',720,133,190)
  ],{start:['a','a'],mail:[['c','g','i'],['d','h','j']],
    pads:[lever('e',0,'sun'),lever('f',1,'moon')],flags:[['e',0],['f',1]],
    spikes:[patrol(702,430,110,195,0,5.8),patrol(720,234,78,102,0,4.3)]});

  add(5,'灯会花车','先从右边上车，去左岸开双灯。避开巡行花车，搭上层升降台回来。',[
    rock('a',1323,579,220),rock('c',1119,501,123,fragile(1.12)),
    rock('d',923,555,149),rock('e',680,488,111,ferry(93,20,4.4)),rock('f',467,563,141),
    rock('g',269,469,121,pulse(1.2)),rock('h',103,384,168),rock('i',277,278,146),
    rock('j',470,208,143,bridge('pair')),rock('k',696,264,129,ferry(0,51,3.9)),
    rock('m',896,349,138),rock('n',1108,289,108,fragile(.75)),rock('end',1305,190,212)
  ],{start:['a','a'],mail:[['c','f','i','m'],['d','h','j','n']],pads:twins('i','h'),
    flags:['d','h','m'],spikes:[patrol(739,654,154,485,0,6.2),patrol(743,352,115,186,0,5.6)]});

  add(5,'街角回声','轮流压住两端的灯。小老虎先守左边，小羊上楼后为伙伴开近路。',[
    rock('a',134,632,242),rock('c',333,543,149),rock('d',510,439,139,bridge('hold')),
    rock('e',697,362,112,bridge('hold')),rock('f',905,283,154),rock('g',1086,389,108,pulse(1.6,2.45,4.7)),
    rock('h',1294,307,188),rock('i',967,540,150),rock('j',722,523,108,ferry(99,0,4.8)),
    rock('k',468,587,106,bridge('moon')),rock('m',1144,464,116,bridge('moon')),
    rock('n',1116,198,122,bridge('sun')),rock('o',894,137,154,bridge('sun')),
    rock('q',681,177,140,fragile(1)),rock('end',435,115,188)
  ],{start:['a','a'],mail:[['k','i','n','q'],['d','f','h','o']],
    pads:[lever('c',0,'hold',1.07),lever('h',1,'moon'),lever('i',0,'sun')],
    flags:[['c',0],['h',1],['i',0]],
    spikes:[teeth(575,659,774),lock('hold','moon',742,362,100,131,4.1),patrol(689,268,72,130,0,4.9)]});

  add(5,'屋檐滑翔','小羊先去左下开灯；在右边长廊叠高，让小老虎跳上屋檐。',[
    rock('a',1235,606,303),rock('c',1043,499,164),rock('d',837,578,117,pulse(.1)),
    rock('e',619,543,117,ferry(58,17,4.2)),rock('f',399,621,113,bounce),
    rock('g',205,429,176,pink),rock('h',413,363,157,bridge('moon')),
    rock('i',604,445,139,bridge('moon')),rock('j',814,368,126,bridge('moon')),
    rock('k',1164,317,136,gold),rock('m',984,228,136,bridge('sun')),
    rock('n',766,180,118,ice),rock('o',550,231,119,pulse(1.65,2.7,5.1)),
    rock('q',348,166,140),rock('end',118,131,188)
  ],{start:['a','a'],stack:true,mail:[['d','k','n','q'],['g','h','m','o']],
    pads:[lever('g',1,'moon'),lever('k',0,'sun')],flags:[['g',1],'m'],
    spikes:[teeth(475,672,527),patrol(668,329,89,96,0,4.2)]});

  add(5,'给你的最后一封信','下层交换灯火，顶楼各取一封信。两人同时点灯，最后回到一起。',[
    rock('a',110,631,188),rock('b',1330,631,188),
    rock('c',301,541,136),rock('d',1139,541,136),
    rock('e',486,456,123,bridge('east')),rock('f',954,456,123,bridge('west')),
    rock('g',720,519,124,ferry(92,0,5)),rock('h',716,392,134),
    rock('i',517,295,116,pulse(0,2.75,4.8)),rock('j',923,295,116,pulse(2.4,2.75,4.8)),
    rock('k',330,388,122,bounce),rock('m',1110,388,122,bounce),
    rock('n',126,184,168),rock('o',1314,184,168),
    rock('q',333,145,124,bridge('pair')),rock('r',1107,145,124,bridge('pair')),
    rock('s',501,155,108,fragile(.72)),rock('t',939,155,108,fragile(.72)),
    rock('end',720,110,190,bridge('pair'))
  ],{mail:[['c','e','j','o','t'],['d','f','i','n','s']],
    pads:[lever('c',0,'west'),lever('d',1,'east'),...twins('o','n')],
    flags:['h',['o',0],['n',1]],spikes:[patrol(720,606,135,214,0,4.45),patrol(720,220,84,134,0,5.1)]});

  // Orbs are separate from the lethal hazards. Collecting mail helps a partner.
  const orb = (type,x,y,ax,ay,period) => ({type,x,y,r:20,move:{x:ax,y:ay,period}});
  const encounters = {
    6: [orb('bubble',606,363,0,53,4.7)],
    7: [orb('pig',376,440,45,0,5.8),orb('bubble',1064,440,45,0,5.8)],
    8: [orb('bubble',718,286,73,0,4.3)],
    9: [orb('tiny',635,325,22,56,3.9),orb('pig',1040,432,41,21,5.3)],
    10:[orb('magnet',624,339,54,20,5.4)],
    11:[orb('pig',400,463,0,64,5),orb('bubble',828,455,38,21,3.4)],
    12:[orb('pig',393,367,28,49,3.55)],
    13:[orb('tiny',720,300,60,0,4.5)],
    14:[orb('pig',776,350,21,63,4.45),orb('magnet',1047,177,31,26,3.5)],
    15:[orb('firefly',377,283,40,22,4.9),orb('tiny',1063,283,40,22,4.9)],
    16:[orb('pig',418,340,35,40,5.2),orb('pig',1022,340,35,40,5.2)],
    17:[orb('magnet',271,503,34,32,4.9),orb('firefly',1211,299,38,37,4.4)],
    18:[orb('bubble',514,322,37,37,4.2)],
    19:[orb('magnet',718,246,85,0,5.4),orb('pig',927,386,60,0,4.1)],
    20:[orb('bubble',759,470,61,0,4.8),orb('tiny',546,301,44,0,3.7)],
    21:[orb('tiny',553,480,90,15,4),orb('magnet',685,262,39,46,5)],
    22:[orb('pig',878,281,43,62,4.9)],
    23:[orb('firefly',638,333,48,0,3.8),orb('bubble',802,333,48,0,3.8)],
    24:[orb('ice',571,261,0,47,4)],
    25:[orb('ice',389,302,32,51,4.7),orb('tiny',1050,302,32,51,4.7)],
    26:[orb('pig',443,383,39,51,3.7),orb('ice',997,383,39,51,3.7)],
    27:[orb('ice',567,297,27,42,3.9),orb('firefly',1060,267,40,31,4.8)],
    28:[orb('magnet',722,322,43,55,4.8)],
    29:[orb('ice',547,503,50,32,4.2),orb('pig',923,344,83,29,4.7)],
    30:[orb('firefly',416,233,30,72,4.2),orb('firefly',1024,233,30,72,4.2)],
    31:[orb('tiny',373,333,47,42,4.5),orb('ice',1067,333,47,42,4.5)],
    32:[orb('pig',863,410,98,0,4.7),orb('magnet',367,250,28,33,3.4)],
    33:[orb('firefly',595,334,48,41,5.2),orb('bubble',1170,217,54,0,4.7)],
    34:[orb('ice',710,490,44,30,4.3),orb('tiny',823,242,48,41,4.5)],
    35:[orb('pig',414,243,42,38,5.2),orb('pig',1026,243,42,38,5.2),orb('firefly',720,448,104,0,5.6)]
  };

  const lessons = [
    [null,'金、粉踏板各归一人。双心标记要两人同时站稳，亮起后就能离开。',
      '朝中间助跑起跳，再按技能。冲刺要点按，飘浮要长按。',
      '小羊在台阶右侧站稳。小老虎原地跳上羊头，接着向右再跳。',
      '金灯亮之前，守桥的人先别动。另一人抵达后，再交换任务。',
      '灯台闪烁时即将消失。错过了就等它重新亮起。'],
    [null,'先取两边的低礁信，再到中间踩双灯。错过潮汐可以等下一轮。',
      '先向左，再向右。船横渡时尽量站在中间，靠岸才起跳。',
      '粉色返程桥在下方。记得把留在码头的搭档接回来。',
      '先踩各自的岸灯，再坐船换乘。双灯在最远的两座高台。',
      '艇靠岸再跳。电灯熄灭之前，必须离开上层的裂纹板。'],
    [null,'踩到蘑菇后立刻朝外侧移动。完成收信再折返中央。',
      '先走右边下层，再沿树顶往左折返。小羊负责接通底层小路。',
      '起跳前看木车的方向，树冠上的两封信要各自取回。',
      '先点亮对岸的桥，再同时站上最远两端的开关。',
      '回程要连续过灯台和木车。木板破碎后会自己恢复。'],
    [null,'两个人都要穿过湖心，到对面才能完成取信。', 
      '压住粉灯让同伴上二层。金灯亮起后，从下层往回走。',
      '底层是金色路线，上层是粉色路线。船靠近时再起跳。',
      '先架桥，再在高台叠起来。金色屋顶只有小老虎能落脚。',
      '警告标记会沿轨道往返。等它离开落点，再跳上浮车。'],
    [null,'先让两边的风柱亮起，再松开方向让风把你托高。',
      '横风会改变落点。顺风少跑两步，逆风借助技能。',
      '风有间歇。等风柱再亮起来，站在中央升到高处。',
      '交换两边的信后，回到风柱中间，乘风去上面的门。',
      '从两端向中央开路。小羊先去山谷，等第二阵风起。'],
    [null,'灯台和浮车交替经过。等两者靠近，再连跳上屋顶。',
      '花车会经过落点，先看清车头位置再跳。',
      '金灯需要有人守着，等搭档走到最右边，换走下层路线。',
      '借力的位置在右侧上层。站在羊头上时，按住方向再跳。', 
      '先在底层交换路线，最后同时点亮两端，再穿过摇晃的楼顶。']
  ];
  window.Worlds = chapters.flatMap((stages, chapter) =>
    stages.map((cfg, stage) => ({...cfg, chapter, stage, orbs:encounters[chapter*6+stage] || [],
      lesson:cfg.lesson || lessons[chapter][stage]})));
})();

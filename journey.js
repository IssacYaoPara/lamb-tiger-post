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
  const lever = (id, role, group, grace = null) => ({id,role,group,grace});
  const twins = (a,b,group='pair') => [{id:a,role:0,group,both:true},{id:b,role:1,group,both:true}];

  function add(chapter, name, tip, platforms, route) {
    const at = Object.fromEntries(platforms.map(r => [r.id,{x:r.x+r.w/2,y:r.y}]));
    const start = route.start || ['a','b'];
    const spawn = start.map((id,role) => ({
      x:at[id].x+(start[0]===start[1] ? (role ? 39 : -39) : 0), y:at[id].y
    }));
    const letters = route.mail.flatMap((ids,role) => ids.map(id => ({
      x:at[id].x, y:at[id].y-54, role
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
  add(0,'邮差分两路','从中间往两边走。各自踩住高处的双人开关，等搭档到齐。',[
    rock('a',720,635,272),rock('c',503,548),rock('d',937,548),
    rock('e',315,464),rock('f',1125,464),rock('g',123,371,154,gold),rock('h',1317,371,154,pink),
    rock('i',303,275),rock('j',1137,275),rock('k',495,208,142,bridge('pair')),
    rock('m',945,208,142,bridge('pair')),rock('end',720,150,202)
  ],{start:['a','a'],mail:[['c','g'],['d','h']],pads:twins('i','j'),flags:[['g',0],['h',1]]});

  add(0,'回执接力','小老虎先开右边的桥，小羊再开左边的桥，最后点亮屋顶。',[
    rock('a',100,625,184),rock('b',612,633,182),rock('c',282,536),
    rock('d',804,536,158,bridge('sun')),rock('e',1004,463),rock('f',1192,374),
    rock('g',1328,279,150,pink),rock('h',475,448,156,bridge('moon')),
    rock('i',315,363),rock('j',129,273,164,gold),rock('k',332,188),
    rock('m',521,257,136,bridge('lamp')),rock('n',1115,218,153,bridge('lamp')),
    rock('q',918,244,142,bridge('lamp')),rock('end',720,158,202)
  ],{mail:[['h','j'],['e','g']],pads:[lever('c',0,'sun'),lever('f',1,'moon'),lever('k',0,'lamp')],
    flags:[['i',0],['f',1]]});

  add(0,'借我一双耳朵','小羊站在高墙下。小老虎先跳到羊头上，再起跳开桥。',[
    rock('a',135,628,251),rock('c',333,548),rock('d',520,548,195),
    rock('e',629,373,142,gold),rock('f',767,455,114,bridge('sun')),rock('g',944,370),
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

  add(0,'飞越屋脊','左右先取信，回到中间搭乘浮台。两边屋顶的灯要一起踩。',[
    rock('a',533,633,181),rock('b',907,633,181),rock('c',319,554,150),rock('d',1121,554,150),
    rock('e',119,462,148),rock('f',1321,462,148),rock('g',310,367,134,gold),
    rock('h',1130,367,134,pink),rock('i',489,290,131),rock('j',951,290,131),
    rock('k',720,544,148,ferry(70,0,4)),rock('m',720,442,155,bridge('pair')),
    rock('n',720,328,122,bridge('pair')),rock('o',720,215,138,bridge('pair')),
    rock('end',720,110,178)
  ],{mail:[['e','i','m'],['f','j','o']],pads:twins('i','j'),flags:[['g',0],['h',1]]});

  // Chapter 2. Low piers flood; ferries can carry a standing player to a better launch.
  add(1,'两束灯光','退潮时跨过低礁，先在内湾同时亮灯，再各自折返灯塔。',[
    rock('a',102,475,192),rock('b',1338,475,192),rock('c',302,553,128),rock('d',1138,553,128),
    rock('e',474,449,132,ferry(31,9,3.8)),rock('f',966,449,132,ferry(-31,9,3.8)),
    rock('g',610,353,135),rock('h',830,353,135),rock('i',421,281,137,bridge('pair')),
    rock('j',1019,281,137,bridge('pair')),rock('k',231,208,156),rock('m',1209,208,156),
    rock('n',464,160,156),rock('q',976,160,156),rock('end',720,130,235)
  ],{mail:[['c','g','k'],['d','h','m']],pads:twins('g','h'),flags:[['g',0],['h',1]],
    water:tide(636,105,7,.8)});

  add(1,'贝壳换乘','沿栈道去最左边开闸，再乘横渡船往右上方的灯塔。',[
    rock('a',1316,483,232),rock('c',1103,542,122),rock('d',912,469,130,fragile(1.4)),
    rock('e',718,380,153),rock('f',518,452,132,ferry(45,16,4)),rock('g',303,481,134),
    rock('h',117,373,176),rock('i',282,279,135,bridge('west')),rock('j',503,230,141,bridge('east')),
    rock('k',806,196,145,ferry(126,0,5.6)),rock('m',1088,200,130),rock('end',1310,138,200)
  ],{start:['a','a'],mail:[['d','g','j'],['c','h','m']],pads:[lever('e',0,'east'),lever('h',1,'west')],
    flags:['e','h'],water:tide(625,105,6.7,.5)});

  add(1,'夜航浮标','小老虎守住码头，小羊乘升降船去对岸。灯亮了就能松手。',[
    rock('a',117,541,216),rock('c',303,455,147),rock('d',504,371,134,bridge('hold')),
    rock('e',715,413,124,ferry(0,88,4.5)),rock('f',915,304,140,pink),rock('g',1113,213),
    rock('h',1320,306,154),rock('i',1150,414,126),rock('j',946,519,146,bridge('pink')),
    rock('k',696,554,146,ferry(85,0,5.2)),rock('m',490,582,114,bridge('pink')),
    rock('n',305,331,142,bridge('pink')),rock('q',481,221,150,bridge('pink')),
    rock('end',681,130,191)
  ],{start:['a','a'],mail:[['m','j','q'],['d','g','i']],
    pads:[lever('c',0,'hold',.85),lever('h',1,'pink')],flags:[['h',1]],
    water:tide(648,79,6.7,1.2)});

  add(1,'海灯接力','小羊取近岸的信，小老虎沿北线开闸。两人在双灯处汇合。',[
    rock('a',91,446,169),rock('b',128,529,188),
    rock('c',292,358,120),rock('d',322,536,137,pink),
    rock('e',502,290,145,bridge('rose')),rock('f',511,450,126,bridge('gold')),
    rock('g',732,379,150,ferry(54,0,4.75)),rock('h',916,452,131),
    rock('i',1097,557,117),rock('j',1309,464,174),rock('k',1133,363,137),
    rock('m',1309,269,146),rock('n',930,243,137),rock('o',742,169,146,bridge('pair')),
    rock('end',545,130,191)
  ],{mail:[['c','e','n'],['d','i','m']],
    pads:[lever('c',0,'gold'),lever('d',1,'rose'),...twins('n','m')],flags:['h','k'],
    water:tide(626,76,5.5)});

  add(1,'潮间邮路','先去低处找两封信。等船靠岸一起点灯，沿上层折返出口。',[
    rock('a',120,475,205),rock('c',309,558,129),rock('d',516,468,136),
    rock('e',734,507,130,ferry(62,21,4.5)),rock('f',951,554,124),
    rock('g',1148,454,146),rock('h',1330,357,160),rock('i',1145,254,134,bridge('pair')),
    rock('j',945,313,111,fragile(.97)),rock('k',752,219,134,ferry(0,26,4.36)),
    rock('m',548,175,123,pulse(.6)),rock('n',347,274,147),rock('q',137,235,138),
    rock('end',347,141,168)
  ],{start:['a','a'],mail:[['c','g','m'],['f','h','q']],pads:twins('g','h'),
    flags:['d','h'],water:tide(621,110,7.8,.1)});

  // Chapter 3. Springs have automatic take-off, so aim while still in the air.
  add(2,'两篮蜜桔','弹上两端的果树摘第一颗桔子，再一起踩亮树梢上的开关。',[
    rock('a',501,633,164),rock('b',939,633,164),rock('c',309,579,114,bounce),rock('d',1131,579,114,bounce),
    rock('e',118,385,174),rock('f',1322,385,174),rock('g',314,317),rock('h',1126,317),
    rock('i',487,254,140,bridge('pair')),rock('j',953,254,140,bridge('pair')),
    rock('k',711,390,126,bounce),rock('end',720,179,180)
  ],{mail:[['e','i'],['f','j']],pads:twins('g','h'),flags:[['e',0],['f',1]],
    spikes:[teeth(627,670,186)]});

  add(2,'竹篮传递','小羊开通果树下层。小老虎到达最右边后，开启回山顶的果道。',[
    rock('a',134,609,234),rock('c',344,531,119,bounce),rock('d',542,337,184),
    rock('e',729,417,114,fragile(.9)),rock('f',912,493,118,bounce),
    rock('g',1102,295,149),rock('h',1318,392,174),rock('i',1280,169,149,pink),
    rock('j',884,191,143,bridge('sun')),rock('k',668,127,139,bridge('sun')),
    rock('m',403,177,143,bridge('sun')),rock('end',158,121,228),
    rock('n',711,548,128,bridge('rose'))
  ],{start:['a','a'],mail:[['d','h','m'],['g','i','k']],pads:[lever('d',1,'rose'),lever('h',0,'sun')],
    flags:['d','g'], spikes:[teeth(430,662,690)]});

  add(2,'山坡蹦蹦车','蘑菇上方的木车会横穿山谷，先坐稳再跳。遇到对面的灯就停下等人。',[
    rock('a',124,597,219),rock('b',1320,591,184),
    rock('c',311,544,113,bounce),rock('d',1130,538,113,bounce),
    rock('e',487,340,138,ferry(38,0,3.7)),rock('f',953,334,138,ferry(-38,0,3.7)),
    rock('g',653,437,125),rock('h',817,445,125),
    rock('i',344,239,143,bridge('pair')),rock('j',1096,233,143,bridge('pair')),
    rock('k',129,150,166),rock('m',1311,147,163),
    rock('n',510,140,136,bridge('pair')),rock('q',930,140,136,bridge('pair')),
    rock('end',720,161,151)
  ],{mail:[['e','g','k'],['f','h','m']],pads:twins('g','h'),flags:[['g',0],['h',1]],
    spikes:[teeth(348,653,743)]});

  add(2,'晚风满筐','从两边弹上山腰，点亮对面的路。最后借中间的高蘑菇跃上风车顶。',[
    rock('a',128,622,222),rock('b',1312,622,222),
    rock('c',309,550,101,bounce),rock('d',1131,550,101,bounce),
    rock('e',504,352,148),rock('f',936,352,148),
    rock('g',342,261,139,bridge('east')),rock('h',1098,261,139,bridge('west')),
    rock('i',134,168,151),rock('j',1306,168,151),
    rock('k',303,431,113,fragile(1.2)),rock('m',1137,431,113,fragile(1.2)),
    rock('n',720,461,143,{...bounce,impulse:1055}),rock('end',720,208,185,bridge('pair'))
  ],{mail:[['e','g','i'],['f','h','j']],pads:[lever('e',0,'west'),lever('f',1,'east'),...twins('i','j')],
    flags:[['e',0],['f',1]],spikes:[teeth(390,646,663)]});

  add(2,'风车接力赛','越过果园，等两人都站上尽头的双灯，再从高处乘车返回。',[
    rock('a',125,625,235),rock('c',330,570,122,bounce),rock('d',494,372,138),
    rock('e',679,471,151,fragile(1.1)),rock('f',854,559,106,bounce),
    rock('g',1036,369,147),rock('h',1232,463,120,bounce),rock('i',1351,268,156),
    rock('j',1136,183,147,bridge('pair')),rock('k',911,157,125,pulse(.3,3.4,4.8)),
    rock('m',669,220,136,ferry(65,0,4.7)),rock('n',430,164,117),
    rock('q',235,252,119,fragile(.9)),rock('end',98,142,171)
  ],{start:['a','a'],mail:[['d','g','k','q'],['e','i','n']],pads:twins('g','i'),
    flags:['d','g','i'],spikes:[teeth(373,665,901)]});

  // Chapter 4. The two shores trade places, and several ferries cross in mid-air.
  add(3,'换岸星光','在湖心擦肩而过，去另一岸收信。两个人都站上岸边的高台再返回。',[
    rock('a',111,623,196),rock('b',1329,623,196),
    rock('c',309,541),rock('d',1131,541),
    rock('e',492,454,142,ferry(34,12,4.7)),rock('f',948,454,142,ferry(-34,12,4.7)),
    rock('g',720,370,177),rock('h',526,287,145,bridge('right')),rock('i',914,287,145,bridge('left')),
    rock('j',317,210,162,pink),rock('k',1123,210,162,gold),rock('end',720,166,160,bridge('pair'))
  ],{mail:[['c','i','k'],['d','h','j']],pads:[lever('c',0,'left'),lever('d',1,'right'),...twins('k','j')],
    flags:['g'],water:tide(696,37,5.3)});

  add(3,'飞鱼号','沿下层坐船去码头。小羊压住粉灯，小老虎沿船顶赶到金灯。',[
    rock('a',134,565,232),rock('c',355,495,146,ferry(46,9,4.7)),rock('d',568,557,134),
    rock('e',816,572,151,ferry(96,0,5.6)),rock('f',1086,520,142),rock('g',1309,442,190),
    rock('h',1114,339,145,bridge('hold')),rock('i',914,263,142,bridge('hold')),
    rock('j',700,181,163),rock('k',505,302,125,bridge('sun')),
    rock('m',322,223,147),rock('n',546,425,135,bridge('sun')),rock('end',119,132,191)
  ],{start:['a','a'],mail:[['f','i','m'],['d','g','n']],pads:[lever('g',1,'hold',1.2),lever('j',0,'sun')],
    flags:['d',['j',0]],water:tide(651,49,5.8)});

  add(3,'月光站台','沿上下两条船线接力。上船别急着走，等它靠近下一座码头。',[
    rock('a',92,606,167),rock('b',110,349,185),
    rock('c',276,519,117,gold),rock('d',318,247,136,pink),
    rock('e',502,575,131,ferry(72,0,4.6)),rock('f',602,326,138,ferry(129,0,5.7)),
    rock('g',761,482,149,bridge('pink')),rock('h',889,235,162,bridge('gold')),
    rock('i',957,550,105,fragile(.95)),rock('j',1102,326,128),rock('k',1170,482,134),
    rock('m',1325,389,153),rock('n',1308,191,147,bridge('pair')),rock('end',1076,129,158)
  ],{mail:[['c','g','i','k'],['d','h','j']],pads:[lever('c',0,'gold'),lever('d',1,'pink'),...twins('m','j')],
    flags:[['k',0],['j',1]],water:tide(682,42,4.8)});

  add(3,'借一束月光','小老虎踩住金灯，等小羊跳过升降船。粉灯常亮后，再借羊头跃上高台。',[
    rock('a',128,609,224),rock('c',341,506,169),rock('d',541,414,135,bridge('hold')),
    rock('e',750,390,126,ferry(0,82,4.8)),rock('f',945,332,164),
    rock('g',1131,421,140),rock('h',1323,324,156),rock('i',536,497,132,bridge('pink')),
    rock('j',737,479,146,bridge('pink')),rock('k',944,449,156,bridge('pink')),
    rock('m',1059,156,130,gold),rock('n',862,202,136,bridge('home')),
    rock('q',640,144,146),rock('end',393,186,207)
  ],{start:['a','a'],stack:true,mail:[['d','m','q'],['f','h','n']],
    pads:[lever('c',0,'hold',.97),lever('h',1,'pink'),lever('m',0,'home')],flags:['f']});

  add(3,'银河列车','先过最下面的浮轨。绕到两侧开灯，再乘上层摆渡船回到星星门。',[
    rock('a',104,610,178),rock('b',1336,610,178),rock('c',312,557,125),rock('d',1128,557,125),
    rock('e',517,495,126,ferry(53,0,4)),rock('f',923,495,126,ferry(-53,0,4.6)),
    rock('g',720,388,164),rock('h',513,296,142,bridge('pink')),rock('i',927,296,142,bridge('gold')),
    rock('j',323,359,112,fragile(1.2)),rock('k',1117,359,112,fragile(1.2)),
    rock('m',127,268,154),rock('n',1313,268,154),
    rock('o',409,180,152,ferry(104,0,5.3)),rock('q',1031,180,152,ferry(-104,0,5.3)),
    rock('end',720,130,216,bridge('pair'))
  ],{mail:[['c','h','m'],['d','i','n']],pads:[lever('c',0,'gold'),lever('d',1,'pink'),...twins('m','n')],
    flags:['g',['m',0],['n',1]],spikes:[patrol(719,591,105,279,0,6.4)],water:tide(686,45,6)});

  // Chapter 5. Players can stop in a gust to rise, then steer out of it.
  add(4,'两只风筝','先朝两侧山脚走，给搭档开风柱。升起来以后，朝中间的冰面落下。',[
    rock('a',244,620,212),rock('b',1196,620,212),rock('c',83,514,143),rock('d',1357,514,143),
    rock('e',499,343,151,ice),rock('f',941,343,151,ice),
    rock('g',622,237,116),rock('h',818,237,116),rock('end',720,129,166,bridge('pair'))
  ],{mail:[['c','e','g'],['d','f','h']],pads:[lever('c',0,'right'),lever('d',1,'left'),...twins('g','h')],
    wind:[gust(275,212,98,652,{group:'left'}),gust(1067,212,98,652,{group:'right'})]});

  add(4,'冰河信使','山腰有横风。逆风提前起跳，顺风提前刹车，点亮山脚两端的开关。',[
    rock('a',718,628,236),rock('c',501,535,144,ice),rock('d',935,535,144,ice),
    rock('e',319,447,141,fragile(1.3)),rock('f',1117,447,141,fragile(1.3)),
    rock('g',125,349,163),rock('h',1311,349,163),
    rock('i',318,251,137,bridge('right')),rock('j',1118,251,137,bridge('left')),
    rock('k',521,195,138,ice),rock('m',915,195,138,ice),rock('end',720,121,163)
  ],{start:['a','a'],mail:[['c','e','g','k'],['d','f','h','m']],
    pads:[lever('g',0,'left'),lever('h',1,'right')],flags:[['g',0],['h',1]],
    wind:[gust(320,274,155,568,{ax:220,ay:0}),gust(964,274,155,568,{ax:-220,ay:0})]});

  add(4,'会呼吸的山谷','等第一阵风升起来。小老虎开启高处的风柱，小羊滑到另一侧放下冰桥。',[
    rock('a',144,615,261),rock('c',433,367,167),rock('d',646,452,136,ice),
    rock('e',846,543,175),rock('f',1175,317,157),rock('g',1332,208,148),
    rock('h',965,215,144,bridge('moon')),rock('i',730,152,153,bridge('moon')),
    rock('j',516,211,144,fragile(1.35)),rock('end',313,126,183)
  ],{start:['a','a'],mail:[['c','d','h'],['e','g','j']],
    pads:[lever('c',0,'sun'),lever('g',1,'moon')],flags:['c','e','f'],
    wind:[gust(171,238,137,636,{period:5,on:3.65,phase:.35}),
          gust(873,167,151,576,{period:4.6,on:3.35,phase:1.3,group:'sun'})]});

  add(4,'檐下雪橇','先下山踩亮谷底的双灯，再沿两条冰梯换边。最后一起乘风登顶。',[
    rock('a',99,281,157),rock('b',1341,281,157),rock('c',296,363,132,ice),
    rock('d',1144,363,132,ice),rock('e',463,467,123,fragile(1.2)),rock('f',977,467,123,fragile(1.2)),
    rock('g',588,589,146),rock('h',852,589,146),rock('i',716,488,108,bridge('pair')),
    rock('j',523,381,128,bridge('pair')),rock('k',917,381,128,bridge('pair')),
    rock('m',389,270,137),rock('n',1051,270,137),rock('end',720,148,192)
  ],{mail:[['c','g','n'],['d','h','m']],pads:twins('g','h'),
    wind:[gust(658,182,124,428,{group:'pair'})],
    spikes:[teeth(0,682,520),teeth(920,682,520)]});

  add(4,'日照金山','小羊先上右峰，借风送小老虎到左峰。下坡找回信，再踩双灯看日出。',[
    rock('a',98,622,178),rock('b',1304,626,254),
    rock('c',295,527,177),rock('d',976,371,167,ice),
    rock('e',775,455,138),rock('f',554,320,152,ice),
    rock('g',348,221,165),rock('h',141,125,174),
    rock('i',636,586,158),rock('j',855,542,142,bridge('west')),
    rock('k',1011,427,126,bridge('west')),rock('m',1293,304,167),
    rock('n',1021,205,139),rock('q',837,181,136,bridge('pair')),
    rock('r',463,140,142,bridge('pair')),rock('end',656,141,188,bridge('pair'))
  ],{mail:[['c','g','h','f'],['d','i','m','n']],pads:[lever('e',1,'east'),lever('g',0,'west'),...twins('h','n')],
    flags:[['g',0],['i',1]],wind:[gust(1069,237,122,647),gust(376,154,95,551,{group:'east'})]});

  // Chapter 6. Combine all prior mechanics on the way back to the city.
  add(5,'错峰亮灯','在高处拿到信，再折回同色踏板。灯台变暗前，跳向下一块。',[
    rock('a',721,632,238),rock('c',510,539,139,pulse(.15)),rock('d',930,539,139,pulse(2.5)),
    rock('e',323,439,143),rock('f',1117,439,143),rock('g',127,346,146),
    rock('h',1313,346,146),rock('i',296,244,110,bridge('moon')),rock('j',1144,244,110,bridge('sun')),
    rock('k',510,197,147,ferry(55,18,4.7)),rock('m',930,197,147,ferry(-55,18,4.7)),
    rock('end',720,133,190)
  ],{start:['a','a'],mail:[['c','g','i'],['d','h','j']],
    pads:[lever('e',0,'sun'),lever('f',1,'moon')],flags:[['e',0],['f',1]],
    spikes:[patrol(702,430,110,195,0,5.8)]});

  add(5,'灯会花车','先从右边上车，去左岸开双灯。避开巡行花车，搭上层升降台回来。',[
    rock('a',1323,579,220),rock('c',1119,501,123,fragile(1.12)),
    rock('d',923,555,149),rock('e',680,488,134,ferry(67,16,4.4)),rock('f',467,563,141),
    rock('g',269,469,121,pulse(1.2)),rock('h',103,384,168),rock('i',277,278,146),
    rock('j',470,208,143,bridge('pair')),rock('k',696,264,129,ferry(0,51,3.9)),
    rock('m',896,349,138),rock('n',1108,289,120,fragile(.96)),rock('end',1305,190,212)
  ],{start:['a','a'],mail:[['c','f','i','m'],['d','h','j','n']],pads:twins('i','h'),
    flags:['d','h','m'],spikes:[patrol(739,654,154,485,0,6.2),patrol(743,352,115,186,0,5.6)]});

  add(5,'街角回声','轮流压住两端的灯。小老虎先守左边，小羊上楼后为伙伴开近路。',[
    rock('a',134,632,242),rock('c',333,543,149),rock('d',510,439,139,bridge('hold')),
    rock('e',697,362,137,bridge('hold')),rock('f',905,283,154),rock('g',1086,389,123,pulse(1.6)),
    rock('h',1294,307,188),rock('i',967,540,150),rock('j',722,523,128,ferry(78,0,4.8)),
    rock('k',468,587,106,bridge('moon')),rock('m',1144,464,116,bridge('moon')),
    rock('n',1116,198,122,bridge('sun')),rock('o',894,137,154,bridge('sun')),
    rock('q',681,177,140,fragile(1)),rock('end',435,115,188)
  ],{start:['a','a'],mail:[['k','i','n','q'],['d','f','h','o']],
    pads:[lever('c',0,'hold',1.07),lever('h',1,'moon'),lever('i',0,'sun')],
    flags:[['c',0],['h',1],['i',0]],spikes:[teeth(575,659,774)]});

  add(5,'屋檐滑翔','小羊先去左下开灯；在右边长廊叠高，让小老虎跳上屋檐。',[
    rock('a',1235,606,303),rock('c',1043,499,164),rock('d',837,578,117,pulse(.1)),
    rock('e',619,543,150,ferry(43,0,4.2)),rock('f',399,621,120,bounce),
    rock('g',205,429,176,pink),rock('h',413,363,157,bridge('moon')),
    rock('i',604,445,139,bridge('moon')),rock('j',814,368,126,bridge('moon')),
    rock('k',1164,317,136,gold),rock('m',984,228,136,bridge('sun')),
    rock('n',766,180,143,ice),rock('o',550,231,124,pulse(1.65,3.8,5.9)),
    rock('q',348,166,140),rock('end',118,131,188)
  ],{start:['a','a'],stack:true,mail:[['d','k','n','q'],['g','h','m','o']],
    pads:[lever('g',1,'moon'),lever('k',0,'sun')],flags:[['g',1],'m'],
    spikes:[teeth(475,672,527)]});

  add(5,'给你的最后一封信','下层交换灯火，顶楼各取一封信。两人同时点灯，最后回到一起。',[
    rock('a',110,631,188),rock('b',1330,631,188),
    rock('c',301,541,136),rock('d',1139,541,136),
    rock('e',486,456,123,bridge('east')),rock('f',954,456,123,bridge('west')),
    rock('g',720,519,147,ferry(66,0,5)),rock('h',716,392,134),
    rock('i',517,295,122,pulse(0,3.35,4.8)),rock('j',923,295,122,pulse(2.4,3.35,4.8)),
    rock('k',330,388,122,bounce),rock('m',1110,388,122,bounce),
    rock('n',126,184,168),rock('o',1314,184,168),
    rock('q',333,145,124,bridge('pair')),rock('r',1107,145,124,bridge('pair')),
    rock('s',501,155,114,fragile(.86)),rock('t',939,155,114,fragile(.86)),
    rock('end',720,110,190,bridge('pair'))
  ],{mail:[['c','e','j','o','t'],['d','f','i','n','s']],
    pads:[lever('c',0,'west'),lever('d',1,'east'),...twins('o','n')],
    flags:['h',['o',0],['n',1]],spikes:[patrol(720,644,126,204,0,4.65)]});

  window.Worlds = chapters.flatMap((stages, chapter) =>
    stages.map((cfg, stage) => ({...cfg, chapter, stage})));
})();

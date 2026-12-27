// Each row names the rooms following that station's original opening screen.
// Islands use local names and centre/foot coordinates. The same landscape can
// host different excursions with its own checkpoints, tide and relay direction.
(() => {
  'use strict';
  const itineraries = [
    [
      [['把信送回家','steps']],
      [['双人云梯','fork']],
      [['向风借力','flight'],['漂浮练习场','terrace']],
      [['跳上肩膀','boost'],['晴空信标','fork']],
      [['别松开灯','keeper'],['向东的纸飞机','relay']],
      [['流云栈道','terrace'],['暮色中转站','switchback']]
    ],[
      [['退潮捡贝壳','shore'],['两张船票','cross']],
      [['灯塔的背面','fork'],['海面双灯','bays']],
      [['过港换乘','terrace'],['潮声隧道','return']],
      [['打开防波堤','keeper'],['礁石浮标','shore'],['星夜航线','twoDeck']],
      [['沿海急件','relay'],['潮汐站台','ferry'],['望海回廊','switchback']],
      [['救生圈接力','cross'],['灯塔栈桥','bays'],['潮落之前','return']]
    ],[
      [['第一筐蜜桔','spring'],['山坡上的风','terrace']],
      [['橘子落下时','orchard'],['借力摘桔','boost']],
      [['分筐装车','twoDeck'],['风车弹簧','tandem']],
      [['枝头交班','relay'],['竹筐运输线','spring'],['蜂蜜山顶','fork']],
      [['摘星果梯','tandem'],['双人采摘','orchard'],['山路十八弯','return']],
      [['风车底座','keeper'],['高空运果车','lift'],['满载而归','canopy']]
    ],[
      [['靠岸的星光','ferry'],['渡船夜班','switchback']],
      [['镜湖双影','cross'],['湖心回声','float']],
      [['飞过松林','flight'],['湖面索道','twoDeck']],
      [['互换船票','currents'],['月下双桨','bays'],['高低站台','lift']],
      [['托举月光','boost'],['溯流而上','float'],['守住星灯','keeper']],
      [['北岸来信','shore'],['湖面换乘','currents'],['月影列车','spire']]
    ],[
      [['雪原上升气流','summit'],['峰顶雪桥','cross']],
      [['迎风交换','ridge'],['两片雪花','fork']],
      [['冰河换乘','shore'],['风从山谷来','glider']],
      [['雪国火车','currents'],['攀冰搭档','boost'],['薄冰裂谷','ridge']],
      [['落回山腰','descent'],['滑翔雪道','glider'],['山谷双索','lift']],
      [['高原缺口','flight'],['风雪来时','summit'],['迎接日出','spire']]
    ],[
      [['灯下换班','relay'],['小巷巡游','lift']],
      [['落雪排灯','bays'],['火树银花','canopy']],
      [['跨站花车','currents'],['夜市长街','return']],
      [['街角守灯','keeper'],['灯影传递','descent'],['屋顶再见','spire']],
      [['冬日星轨','glider'],['灯谜双解','switchback'],['檐上回廊','boost']],
      [['半城梅花','twoDeck'],['最后的雪灯','canopy'],['万盏为你亮','finale']]
    ],[
      [['出站见面','turnstile']],
      [['站台之间','subway']],
      [['高架桥的风','lift'],['借肩换乘','boost']],
      [['穿行隧道','currents'],['夜班换乘','turnstile']],
      [['最后一班车','subway'],['下班，终于见面','finale']]
    ]
  ];

  const open = group => ({type:'bridge',group});
  const only = onlyRole => ({onlyRole});
  const rail = (x,y,period,phase=0) => ({type:'moving',move:{x,y,period,phase}});
  const glow = (phase=0,on=3.35) => ({type:'blink',phase,on,period:5});
  const crack = seconds => ({type:'crumble',on:seconds});
  const spring = {type:'bounce'};
  const frost = {type:'ice'};
  const lock = (id,role,group,grace) => ({id,role,group,grace});
  const pair = (left,right) => [{id:left,role:0,group:'pair',both:true},{id:right,role:1,group:'pair',both:true}];
  const moving = (cx,y,w,ax,ay,period,phase=0) => ({x:cx-w/2,y:y-29,w,h:29,move:{x:ax,y:ay,period,phase}});
  const wind = (x,y,w,floor,group) => ({x,y,w,h:floor-y,ay:-3190,group});
  const layouts = {
    steps:{
      tip:'沿着低台阶取信，踩亮两盏灯，在屋顶见面。',
      islands:[
        ['a',720,641,1440],['c',285,548,265],['d',1155,548,265],
        ['e',493,452,245,open('right')],['f',947,452,245,open('left')],['end',720,371,275]
      ],
      starts:[114,1326],mail:[['c'],['d']],pads:[lock('c',0,'left'),lock('d',1,'right')]
    },
    fork:{
      tip:'从中间往外走，两侧灯都点亮后，再沿高处的桥折返。',
      islands:[
        ['a',720,632,282],['c',480,563],['d',960,563],['e',280,475],['f',1160,475],
        ['g',106,367,169,only(0)],['h',1334,367,169,only(1)],
        ['i',288,287,134],['j',1152,287,134],['k',489,213,137,open('pair')],
        ['l',951,213,137,open('pair')],['end',720,138,198]
      ],
      mail:[['c','g','k'],['d','h','l']],pads:pair('i','j'),flags:[['g',0],['h',1]]
    },
    flight:{
      tip:'在平台边缘起跳。金队空中冲刺，粉队长按飘浮，落在对面的灯台上。',
      islands:[
        ['a',129,629,254],['b',1311,629,254],['c',568,578,158],['d',872,578,158],
        ['e',377,480,176,open('right')],['f',1063,480,176,open('left')],
        ['g',179,386,172],['h',1261,386,172],['i',390,294],['j',1050,294],
        ['k',561,190],['l',879,190],['end',720,117,172]
      ],
      mail:[['c','g','k'],['d','h','l']],pads:[lock('c',0,'left'),lock('d',1,'right')],
      flags:[['c',0],['d',1]]
    },
    terrace:{
      tip:'粉队先开远岸的桥。金队在尽头点灯后，两人沿上层平台返回。',
      islands:[
        ['a',122,567,230],['c',335,479],['d',538,553,124],['e',751,475,131,open('start')],
        ['f',940,396],['g',1142,466,127],['h',1319,365,155],
        ['i',1139,271,146,open('finish')],['j',944,192],['k',754,267,142],
        ['l',525,205,142],['m',332,278,129],['end',125,175,185]
      ],
      mail:[['d','g','j','m'],['c','f','i','l']],pads:[lock('c',1,'start'),lock('h',0,'finish')],
      flags:['c','f','h','k']
    },
    boost:{
      tip:'粉队停在高台下。金队从搭档头顶起跳，为下面的伙伴开路。',
      islands:[
        ['a',132,621,251],['c',334,535,174],['d',538,451,184],
        ['e',644,277,164,only(0)],['f',787,369,161,open('sun')],['g',972,451],
        ['h',1168,383,142],['i',1335,290,161],['j',1153,190,154,open('moon')],
        ['k',955,129,147],['end',730,144,181]
      ],
      stack:true,mail:[['c','e','h'],['f','i','j']],pads:[lock('e',0,'sun'),lock('i',1,'moon')],
      flags:['d','g','i']
    },
    keeper:{
      tip:'金队留在高台压住开关。粉队开回程桥后，两人沿屋顶折返。',
      islands:[
        ['a',110,616,196],['c',308,532],['d',490,431,178],
        ['e',695,363,141,open('hold')],['f',914,431,141,open('hold')],
        ['g',1112,351,158],['h',1322,263,172],['i',1115,168,139,open('back')],
        ['j',921,222,147,open('back')],['k',711,133,139],['l',491,202,158],
        ['m',685,507,153,open('back')],['n',891,544,147,open('back')],
        ['o',1082,442,141,open('back')],['end',241,131,203]
      ],
      mail:[['c','m','n','i'],['e','f','h','l']],pads:[lock('d',0,'hold',1),lock('h',1,'back')],
      flags:['d','g']
    },
    relay:{
      tip:'金队先点第一盏灯。每亮起一座桥，就换一个人继续往前。',
      islands:[
        ['a',108,606,194],['b',1332,606,194],['c',315,513],['d',1125,513,139,open('a')],
        ['e',504,411,145,open('b')],['f',936,411,145,open('c')],['g',316,332,146],
        ['h',1124,332,146],['i',146,241],['j',1294,241],['k',387,160,155,open('pair')],
        ['l',1053,160,155,open('pair')],['m',577,217],['n',863,217],['end',720,126,153]
      ],
      mail:[['e','i','m'],['f','j','n']],
      pads:[lock('c',0,'a'),lock('d',1,'b'),lock('e',0,'c'),...pair('i','j')],
      flags:[['g',0],['h',1]]
    },
    switchback:{
      tip:'先向中间拿信，再回到两端按灯。屋顶上的两条路需要一起点亮。',
      islands:[
        ['a',111,612,201],['b',1329,612,201],['c',315,524],['d',1125,524],
        ['e',523,434,123,rail(34,5,4.6)],['f',917,434,123,rail(-34,5,4.6)],
        ['g',705,337,168],['h',309,342,126,open('pair')],['i',1131,342,126,open('pair')],
        ['j',126,252,161],['k',1314,252,161],['l',345,168,134,glow(.3)],
        ['m',1095,168,134,glow(2.7)],['n',533,223],['o',907,223],['end',720,127,159]
      ],
      mail:[['c','g','j','n'],['d','g','k','o']],pads:pair('c','d'),flags:[['c',0],['d',1]]
    },
    shore:{
      tip:'低处的两封信要趁退潮取。两人回到同一块高台前，先替对方开灯。',
      islands:[
        ['a',94,463,176],['b',1346,463,176],['c',296,559,123],['d',1144,559,123],
        ['e',478,460,125],['f',962,460,125],['g',685,370,123,open('right')],
        ['h',839,351,121,open('left')],['i',525,258,144],['j',1028,235,123],
        ['k',325,187,154],['l',1253,169,163],['m',738,182,125,open('pair')],
        ['end',891,130,153]
      ],
      mail:[['c','g','k'],['d','h','l']],pads:[lock('e',0,'left'),lock('f',1,'right'),...pair('k','l')],
      flags:[['e',0],['f',1]],water:{base:628,amp:111,period:7.1,phase:.64}
    },
    cross:{
      tip:'沿桥到另一岸取信。两人站稳以后，沿上层原路折回来。',
      islands:[
        ['a',100,531,182],['b',1340,531,182],['c',317,450,151],['d',1123,450,151],
        ['e',512,551,124],['f',928,551,124],['g',720,455,151,open('pair')],
        ['h',514,337,141],['i',926,337,141],['j',298,261,165,only(1)],
        ['k',1142,261,165,only(0)],['l',105,174,153],['m',1335,174,153],
        ['n',524,152,123,open('east')],['o',916,152,123,open('west')],['end',720,216,185]
      ],
      mail:[['c','e','k','m'],['d','f','j','l']],pads:[...pair('c','d'),lock('l',1,'east'),lock('m',0,'west')],
      flags:['g',['l',1],['m',0]]
    },
    bays:{
      tip:'两座码头分别有人守灯。先在浮标旁点灯，等上层的船靠岸。',
      islands:[
        ['a',720,492,264],['c',505,554,124],['d',935,554,124],
        ['e',304,454,126,rail(39,10,4.1)],['f',1136,454,126,rail(-39,10,4.1)],
        ['g',108,342,190],['h',1332,342,190],['i',291,235,132,open('pair')],
        ['j',1149,235,132,open('pair')],['k',529,270,137,rail(65,0,4.8)],
        ['l',911,270,137,rail(-65,0,4.8)],['end',720,158,180]
      ],
      mail:[['c','g','k'],['d','h','l']],pads:pair('g','h'),flags:[['g',0],['h',1]]
    },
    return:{
      tip:'去最远端接通双灯，回程要乘车穿过中间的缺口。两人都要取到信。',
      islands:[
        ['a',107,516,204],['c',310,597,122],['d',508,505],['e',724,445,110,crack(1.3)],
        ['f',927,554,123],['g',1112,445,165],['h',1320,358,160],['i',1124,254,121,open('pair')],
        ['j',942,185,126],['k',651,211,161,rail(106,0,5.2)],['l',376,279,153],
        ['m',163,191,151],['end',391,142,152]
      ],
      mail:[['d','g','i','m'],['c','f','h','j','l']],pads:pair('g','h'),flags:['d','g','l']
    },
    twoDeck:{
      tip:'上下两条路各有一盏灯。互相打开前面的桥，再在尽头一起上楼。',
      islands:[
        ['a',115,611,205],['b',115,344,205],['c',321,522,148,only(0)],['d',321,251,148,only(1)],
        ['e',549,598,122,rail(65,0,4.2)],['f',549,329,122,rail(-65,0,4.2)],
        ['g',754,503,149,open('upper')],['h',754,231,141,open('lower')],
        ['i',957,572,119],['j',965,329,149],['k',1145,476,132],['l',1324,367,155],
        ['m',1140,249,129,open('pair')],['end',1321,153,184]
      ],
      mail:[['c','g','i','l'],['d','h','j','m']],pads:[lock('c',0,'lower'),lock('d',1,'upper'),...pair('l','j')],
      flags:[['g',0],['j',1]]
    },
    ferry:{
      tip:'金队留在第一个码头。粉队点亮远岸的灯，再一起搭回程船。',
      islands:[
        ['a',123,586,209],['c',314,485,169],['d',549,535,136,rail(58,0,4.7)],
        ['e',772,432,131,open('wait')],['f',982,535,125,rail(58,0,5.2)],
        ['g',1200,449,138],['h',1327,341,145],['i',1120,235,146,open('rest')],
        ['j',871,257,136,rail(61,28,5.5)],['k',633,183,130],['l',397,241,139,open('rest')],
        ['m',749,525,124,open('rest')],['end',158,140,201]
      ],
      mail:[['c','m','i','l'],['d','e','h','k']],pads:[lock('c',0,'wait',1),lock('h',1,'rest')],
      flags:['c','h']
    },
    spring:{
      tip:'第一块蘑菇把你送上山腹，第二块送你去对岸。金队先去，粉队接应。',
      islands:[
        ['a',103,622,192],['c',285,552,119,spring],['d',481,361,158],['e',656,423,127,rail(29,0,4.1)],
        ['f',871,494,124,spring],['g',1054,305,168],['h',1269,225,160,open('west')],
        ['i',1033,160,126,open('east')],['j',828,208,136],
        ['k',604,125,138,open('east')],['end',381,199,183]
      ],
      mail:[['d','g','i','k'],['e','h','j']],pads:[lock('d',0,'west'),lock('h',1,'east')],
      flags:['d','g']
    },
    orchard:{
      tip:'从果园中央分开，跳到两端树冠。用上方的通路把果篮送回来。',
      islands:[
        ['a',720,621,274],['c',504,544],['d',936,544],
        ['e',318,594,117,spring],['f',1122,594,117,spring],['g',128,404,164],['h',1312,404,164],
        ['i',305,324,144,open('r')],['j',1135,324,144,open('l')],
        ['k',513,245,128,rail(36,8,4.8)],['l',927,245,128,rail(-36,8,4.8)],
        ['end',720,168,183]
      ],
      mail:[['c','g','i','k'],['d','h','j','l']],pads:[lock('g',0,'l'),lock('h',1,'r')],
      flags:[['g',0],['h',1]]
    },
    tandem:{
      tip:'把信在谷底交换。两边都点亮以后，再朝反方向弹上去。',
      islands:[
        ['a',118,358,176],['b',1322,358,176],['c',313,461,127],['d',1127,461,127],
        ['e',493,547,123,crack(1.16)],['f',947,547,123,crack(1.16)],
        ['g',720,588,265],['h',484,384,149,open('pair')],['i',956,384,149,open('pair')],
        ['j',284,289,151,open('pair')],['k',1156,289,151,open('pair')],
        ['l',599,492,108,spring],['m',841,492,108,spring],
        ['n',491,185,143],['o',949,185,143],['end',720,130,188]
      ],
      mail:[['c','f','k','o'],['d','e','j','n']],
      pads:pair('d','c'),flags:['g']
    },
    canopy:{
      tip:'站稳等木车，去远处点双灯，再借弹力登上最顶层的树梢。',
      islands:[
        ['a',112,626,209],['c',292,548,105,spring],['d',453,342,175],
        ['e',685,433,132,rail(71,8,4.6)],['f',903,503,135],
        ['g',1082,565,122,spring],['h',1276,369,166],['i',1103,266,122],
        ['j',921,164,125,open('pair')],['k',742,232,124,crack(.97)],
        ['l',521,177,133,rail(34,8,4.8)],['end',283,138,205]
      ],
      mail:[['d','f','h','j'],['e','i','k','l']],pads:pair('h','i'),flags:['d','h']
    },
    lift:{
      tip:'升降台两端各有一封信。在最低点上车，等它升高再往前跳。',
      islands:[
        ['a',125,617,225],['c',314,519,141],['d',535,472,126,rail(0,83,4.9)],
        ['e',737,307,154],['f',939,412,127,rail(0,-88,4.9)],['g',1138,501,146],
        ['h',1326,402,163],['i',1132,309,148,open('east')],
        ['j',934,212,142,open('west')],['k',725,135,147],['l',528,234,138,glow(.8)],
        ['m',329,303,129],['end',117,191,198]
      ],
      mail:[['c','e','h','k','m'],['d','g','i','j','l']],pads:[lock('g',1,'west'),lock('h',0,'east')],
      flags:['c','e','h','k']
    },
    float:{
      tip:'一人守住岸灯，另一人跳上升降船。对岸亮起粉灯，再换走下层。',
      islands:[
        ['a',130,610,225],['c',327,506,157],['d',510,411,119,open('hold')],
        ['e',727,342,124,rail(0,69,4.4)],['f',945,263,148],['g',1149,339,125],
        ['h',1328,233,158],['i',505,604,133,open('rose')],['j',726,532,142,rail(50,0,4.8)],
        ['k',942,448,139,open('rose')],['l',1148,149,133,open('sun')],['end',932,114,179]
      ],
      mail:[['i','j','k','l'],['d','f','h']],pads:[lock('c',0,'hold',1.1),lock('h',1,'rose'),lock('k',0,'sun')],
      flags:['c',['h',1],['k',0]]
    },
    currents:{
      tip:'金队先走下层，粉队先走上层。等两人都赶到尽头，换路一起回来。',
      islands:[
        ['a',121,619,213],['b',121,336,213],['c',325,519,147],['d',321,233,141],
        ['e',537,580,136,open('upper')],['f',568,316,111,open('lower')],
        ['g',786,510,124,rail(62,16,4.35)],['h',793,201,123,rail(0,38,4.1)],
        ['i',1005,414],['j',977,272,128],['k',1202,521,123],['l',1306,394,150],
        ['m',1192,189,131],['n',815,348,128,open('pair')],['o',600,237,152,open('pair')],
        ['end',390,112,167]
      ],
      mail:[['c','e','i','k','n'],['d','f','j','m','o']],
      pads:[lock('d',1,'upper'),lock('c',0,'lower'),...pair('i','j')],flags:[['c',0],['d',1],['i',0],['j',1]]
    },
    spire:{
      tip:'两端取信后会合。踩双灯开通升降台，再去高处交换最后两封信。',
      islands:[
        ['a',720,626,268],['c',478,549,134,rail(44,9,4.5)],['d',962,549,134,rail(-44,9,4.5)],
        ['e',292,448,127],['f',1148,448,127],['g',105,340,173],['h',1335,340,173],
        ['i',298,245,138,open('pair')],['j',1142,245,138,open('pair')],
        ['k',505,312,113,rail(0,56,4.4)],['l',935,312,113,rail(0,-56,4.4)],
        ['m',720,261,168],['n',533,143,134],['o',907,143,134],['end',720,126,149]
      ],
      mail:[['c','g','i','o'],['d','h','j','n']],pads:pair('g','h'),
      flags:[['g',0],['h',1],'m']
    },
    summit:{
      fixed:true,
      tip:'第一阵风带你到雪台。两人分别踩亮高低开关后，第二阵风才会出现。',
      islands:[
        ['a',130,624,242],['c',433,362,171,frost],['d',643,431,155],
        ['e',831,532,186],['f',657,323,123,open('low')],['g',454,216,163],
        ['h',1184,301,166,frost],['i',1323,191,162],
        ['j',1107,152,146,open('high')],['end',879,122,183]
      ],
      mail:[['c','d','g','h'],['e','j','i']],
      pads:[lock('e',1,'low'),lock('g',0,'high')],flags:['c','e','h'],
      wind:[wind(198,223,119,667),wind(877,181,161,582,'high')]
    },
    ridge:{
      tip:'冰面上提早松开方向键。两边互开冰桥，在最高处会合。',
      islands:[
        ['a',100,615,174],['b',1340,615,174],
        ['c',312,539,142,frost],['d',1128,539,142,frost],
        ['e',508,437,153],['f',932,437,153],['g',310,323,123,open('east')],
        ['h',1130,323,123,open('west')],['i',119,246,151,frost],['j',1321,246,151,frost],
        ['k',340,166,129],['l',1100,166,129],
        ['m',541,247,110,open('pair')],['n',899,247,110,open('pair')],['end',720,133,177]
      ],
      mail:[['c','i','m'],['d','j','n']],pads:[lock('e',0,'west'),lock('f',1,'east'),...pair('k','l')],
      flags:[['e',0],['f',1],['k',0],['l',1]]
    },
    glider:{
      fixed:true,
      tip:'先搭风柱飞向中间，再踩双灯开两边的回程桥。下落时留意冰面。',
      islands:[
        ['a',142,626,270],['b',1298,626,270],
        ['c',456,355,154,frost],['d',984,355,154,frost],['e',648,449,126],['f',792,449,126],
        ['g',312,257,146,open('pair')],['h',1128,257,146,open('pair')],
        ['i',111,178,155],['j',1329,178,155],
        ['k',467,152,158],['l',973,152,158],['end',720,127,221]
      ],
      mail:[['c','e','i','k'],['d','f','j','l']],pads:pair('e','f'),flags:[['c',0],['d',1]],
      wind:[wind(195,316,115,656),wind(1130,316,115,656)]
    },
    descent:{
      fixed:true,
      tip:'从两端向谷底滑行，各取对岸的信。等两人都到达山腰，谷底的风才会开启。',
      islands:[
        ['a',109,199,186],['b',1331,199,186],['c',298,304,126,frost],['d',1142,304,126,frost],
        ['e',472,417,112,crack(1)],['f',968,417,112,crack(1)],['g',720,487,244],
        ['h',505,592,132],['i',935,592,132],['j',309,507,125],['k',1131,507,125],
        ['l',303,390,99,open('pair')],['m',1137,390,99,open('pair')],
        ['end',720,149,206]
      ],
      mail:[['c','e','i','m'],['d','f','h','l']],
      pads:pair('k','j'),flags:['g'],wind:[wind(632,191,176,436,'pair')]
    },
    finale:{
      tip:'先过底层的桥，在中间换边。两边顶楼一起亮灯后，走回中央。',
      islands:[
        ['a',108,631,194],['b',1332,631,194],['c',296,521,125],['d',1144,521,125],
        ['e',501,595,124,open('r')],['f',939,595,124,open('l')],
        ['g',720,500,168],['h',510,397,117,rail(0,32,4.5)],
        ['i',930,397,117,rail(0,-32,4.5)],
        ['j',307,321,118,glow(1.2)],['k',1133,321,118,glow(3.3)],
        ['l',127,224,164],['m',1313,224,164],
        ['n',346,163,127,open('pair')],['o',1094,163,127,open('pair')],
        ['p',555,224,132,crack(1.15)],['q',885,224,132,crack(1.15)],['end',720,117,163]
      ],
      mail:[['c','e','k','m','q'],['d','f','j','l','p']],
      pads:[lock('c',0,'l'),lock('d',1,'r'),...pair('m','l')],flags:['g',['m',0],['l',1]]
    },
    turnstile:{
      tip:'从各自的站台向对岸换乘，等另一位踩亮站灯后再向上跳。',
      islands:[
        ['a',94,595,165],['b',1346,595,165],['c',312,506,149],['d',1128,506,149],
        ['e',520,421,135,open('l')],['f',920,421,135,open('r')],['g',720,326,183],
        ['h',478,248,155,only(1)],['i',962,248,155,only(0)],
        ['j',259,172,163],['k',1181,172,163],['l',528,137,120,open('pair')],
        ['m',912,137,120,open('pair')],['end',720,181,174]
      ],
      mail:[['c','e','k'],['d','f','j']],pads:[lock('c',0,'r'),lock('d',1,'l'),...pair('k','j')],
      flags:['g',['j',1],['k',0]],spikes:[moving(720,490,120,249,0,5.1)]
    },
    subway:{
      tip:'先避开地面的列车。每人在对面换一张票，同时踩灯打开中央换乘口。',
      islands:[
        ['a',98,600,182],['b',1342,600,182],['c',312,513,149],['d',1128,513,149],
        ['e',545,563,141,rail(58,0,4.6)],['f',895,563,141,rail(-58,0,4.6)],['g',720,453,159],
        ['h',528,346,133],['i',912,346,133],['j',314,287,121,glow(1.3)],
        ['k',1126,287,121,glow(3.4)],['l',136,190,165],['m',1304,190,165],
        ['n',412,158,156,open('pair')],['o',1028,158,156,open('pair')],
        ['p',577,223,113],['q',863,223,113],['end',720,123,151]
      ],
      mail:[['c','g','k','q'],['d','g','j','p']],pads:pair('m','l'),
      flags:['g',['m',0],['l',1]],spikes:[moving(720,625,128,365,0,5.8),moving(720,307,95,113,0,5)]
    }
  };
  // Remix each return journey around that location's machinery. Rooftops
  // alternate between teams; a ferry carries its post, but never a pressure pad.
  const variations = {
    '漂浮练习场':{g:rail(42,0,5.6),l:rail(-38,0,5.6)},
    '晴空信标':{e:only(0),f:only(1),k:rail(25,0,5.5),l:rail(-25,0,5.5)},
    '流云栈道':{d:glow(0,4.1),g:glow(2,4),k:rail(31,0,5.6)},
    '退潮捡贝壳':{c:rail(26,5,5),d:rail(-26,5,5)},
    '两张船票':{e:rail(40,18,5.4),f:rail(-40,18,5.4)},
    '灯塔的背面':{e:rail(35,7,4.5),f:rail(-35,7,4.5)},
    '海面双灯':{c:crack(1.34),d:crack(1.34)},
    '过港换乘':{d:rail(36,14,4.9),g:rail(-28,26,5.2),l:glow(.5,3.5)},
    '潮声隧道':{c:rail(29,18,5.4),f:rail(38,0,4.8)},
    '打开防波堤':{k:rail(32,12,5),l:glow(.7,3.5)},
    '礁石浮标':{i:rail(26,21,4.5),j:rail(-26,17,5.3)},
    '星夜航线':{i:crack(1.1),k:rail(30,0,5.8)},
    '沿海急件':{m:rail(38,21,5.1),n:rail(-38,21,5.1)},
    '潮汐站台':{k:glow(.55,3.4)},
    '望海回廊':{n:rail(30,12,4.9),o:rail(-30,12,4.9)},
    '救生圈接力':{h:rail(26,11,4.3),i:rail(-26,11,4.3)},
    '灯塔栈桥':{k:rail(75,18,5.6),l:rail(-75,18,5.6)},
    '潮落之前':{j:glow(1.82),e:crack(.86),k:rail(126,15,5)},
    '第一筐蜜桔':{e:crack(1.22)},
    '山坡上的风':{d:crack(1),g:crack(1.16),k:rail(42,0,4)},
    '分筐装车':{i:crack(.9)},
    '风车弹簧':{l:{...spring,...swing(43,4)},m:{...spring,...swing(-43,4)}},
    '枝头交班':{m:crack(1),n:crack(1)},
    '竹筐运输线':{f:{...spring,...swing(43,4.1)},j:crack(.96)},
    '蜂蜜山顶':{c:crack(1.32),d:crack(1.32),e:rail(45,0,4.3),f:rail(-45,0,4.3)},
    '摘星果梯':{e:crack(.85),f:crack(.85),n:rail(28,0,5.1),o:rail(-28,0,5.1)},
    '双人采摘':{e:{...spring,...swing(34,5.6)},f:{...spring,...swing(-34,5.6)}},
    '山路十八弯':{c:crack(.93),e:rail(34,0,4.7),f:crack(.94)},
    '风车底座':{c:rail(29,0,4.4),k:glow(.42)},
    '高空运果车':{d:rail(36,74,5.3),n:crack(.95)},
    '满载而归':{c:{...spring,...swing(33,5.6)},l:rail(41,16,4.7)},
    '靠岸的星光':{j:rail(81,16,5.3),g:crack(1)},
    '湖心回声':{m:glow(.2,3.9),l:glow(2.8,3.9)},
    '镜湖双影':{e:glow(0),f:glow(2.5)},
    '飞过松林':{k:rail(24,16,4.6),m:rail(-24,16,4.6)},
    '湖面索道':{e:rail(92,7,4.1),f:rail(-92,7,4.1)},
    '互换船票':{k:crack(.95),m:rail(29,16,5)},
    '月下双桨':{e:rail(61,12,4.6),f:rail(-61,12,4.6)},
    '高低站台':{k:rail(50,0,5.1),m:glow(.7)},
    '托举月光':{h:rail(43,0,5.1),k:crack(1.05)},
    '溯流而上':{g:glow(2.4,3.65),e:rail(0,96,4.45)},
    '守住星灯':{k:rail(28,18,5.1),l:crack(.91)},
    '北岸来信':{c:rail(36,9,4.9),d:rail(-36,9,4.9),i:glow(0),j:glow(2.4)},
    '湖面换乘':{m:glow(1.52),k:glow(2.9)},
    '月影列车':{n:crack(.98),o:crack(.98)},
    '峰顶雪桥':{e:frost,f:frost,h:crack(1.1),i:crack(1.1)},
    '迎风交换':{c:frost,d:frost,e:only(0),f:only(1)},
    '两片雪花':{c:frost,d:frost,e:crack(1.21),f:crack(1.21)},
    '冰河换乘':{c:frost,d:frost,i:rail(26,11,5.6),j:rail(-26,11,5.6)},
    '薄冰裂谷':{i:glow(.2),j:glow(2.4),k:only(0),l:only(1)},
    '攀冰搭档':{c:frost,h:frost,k:crack(.8)},
    '雪国火车':{k:frost,m:rail(48,13,5.6)},
    '滑翔雪道':{i:rail(28,9,4.51),j:rail(-28,9,4.51)},
    '山谷双索':{m:frost,k:frost,l:glow(.1,2.8)},
    '高原缺口':{k:frost,m:frost,n:crack(.89),q:crack(.89)},
    '风雪来时':{i:frost,d:frost},
    '迎接日出':{e:frost,f:frost,k:rail(18,76,5.6),l:rail(-18,-76,5.6)},
    '灯下换班':{g:glow(.4),h:glow(2.5)},
    '小巷巡游':{m:glow(1.9,3.2),l:glow(0,3)},
    '落雪排灯':{c:glow(.4),d:glow(2.5),k:rail(72,18,4),l:rail(-72,18,4)},
    '火树银花':{l:glow(2.2),g:{...spring,...swing(32,4.5)}},
    '跨站花车':{h:rail(25,55,5.1),m:glow(.8)},
    '夜市长街':{c:glow(.4),f:glow(1.9),j:crack(.96)},
    '街角守灯':{k:glow(2.7,2.84),l:rail(34,0,4.7)},
    '灯影传递':{c:glow(.4),d:glow(1.8)},
    '屋顶再见':{k:rail(0,76,3.78),l:rail(0,-76,3.78)},
    '冬日星轨':{i:glow(.4),j:glow(2.8)},
    '灯谜双解':{e:rail(53,13,4.1),f:rail(-53,13,4.1),n:crack(.8),o:crack(.8)},
    '半城梅花':{i:glow(2.7,3.21),k:crack(.96)},
    '最后的雪灯':{k:glow(2,3.31),l:rail(56,8,5.3)},
    '站台之间':{e:rail(91,14,4.8),f:rail(-91,14,4.8)},
    '高架桥的风':{m:glow(2.4),d:rail(24,99,4.1)},
    '借肩换乘':{h:rail(50,0,4.1)},
    '穿行隧道':{k:glow(2.7,3.71),m:glow(.8,3.71)},
    '夜班换乘':{h:glow(.8),i:glow(2.2)},
    '最后一班车':{h:rail(23,9,3.6),i:rail(-23,9,3.6)},
    '下班，终于见面':{h:rail(0,42,4.8),i:rail(0,-42,4.8)}
  };
  function swing(x,period) {return {move:{x,y:0,period,phase:0}};}

  function build(base,name,key,part) {
    const {chapter,stage}=base;
    const layout=layouts[key];
    const variant=chapter*17+stage*3+part;
    const mirror=chapter!==0 && variant%2===0 && !layout.fixed;
    const direction=mirror?-1:1;
    const X=x=>mirror?1440-x:x;
    const safe=chapter===0;
    const named={};
    const platforms=layout.islands.map(([id,x,y,w=148,extra={}],i)=>{
      const anchor=['a','b','end'].includes(id) || w>=240;
      // Give the upper route and the lower route different sight lines in each world.
      const offset=anchor||safe||layout.fixed?0:roundShift(variant,i);
      const width=anchor || safe ? w : Math.max(101,w-4*(variant%4));
      const position=X(x+offset);
      const mechanic=variations[name]?.[id]||extra;
      const platform={id,x:position-width/2,y,w:width,h:24,type:'solid',...mechanic};
      named[id]={x:position,y,platform};
      return platform;
    });
    if(safe && key!=='steps') platforms.push(rockFloor());
    const start=layout.starts || (named.b?['a','b']:['a','a']);
    const spawn=start.map((id,r)=>{
      if(typeof id==='number')return {x:X(id),y:named.a.y};
      return {x:named[id].x+(start[0]===start[1]?(r?37:-37):0),y:named[id].y};
    });
    const pads=layout.pads.map(({id,role,group,grace,both})=>({
      x:named[id].x,y:named[id].y,w:74,role,group,both:!!both,latch:grace==null,grace:grace??0
    }));
    const letters=layout.mail.flatMap((ids,role)=>ids.map(id=>{
      const {x,y,platform}=named[id];
      const shift=layout.mail[1-role].includes(id)?(role?27:-27):0;
      return {x:x+shift,y:y-54,role,move:platform.move};
    }));
    const checkpoints=(layout.flags||[]).flatMap(f=>{
      const [id,role]=Array.isArray(f)?f:[f,null];
      const {x,y,platform}=named[id];
      if(platform.move || ['blink','bounce','crumble'].includes(platform.type))return [];
      return [{x:x-51,y,role,respawn:{x,y}}];
    });
    const result={name,chapter,stage,part,routeKey:key,subtitle:base.subtitle,tip:layout.tip,lesson:layout.tip,
      width:1440,height:720,platforms,spawn,letters,pads,checkpoints,
      stack:!!layout.stack,goal:{x:named.end.x-65,y:named.end.y-98,w:130,h:100},
      requiredGroups:[...new Set(pads.filter(p=>p.latch).map(p=>p.group))],
      orbs:[],spikes:layout.spikes||[],wind:layout.wind||[],water:layout.water,mirrored:mirror};
    if(base.superRoles)result.superRoles=base.superRoles.slice();
    if(safe)return result;
    if(chapter===1&&!result.water) {
      const top=10+Math.max(...spawn.map(p=>p.y),...checkpoints.map(p=>p.y),550);
      result.water={base:top+62,amp:62,period:6+part*.43,phase:stage*.63};
    }
    if(chapter===2)result.spikes=[{x:331,y:676,w:778,h:25}];
    if(chapter===6&&!result.spikes.length)result.spikes=[moving(720,611,97,252,0,5.71)];
    if(chapter===5 && stage>=2)result.spikes=[moving(720,657,102,314,0,5.25)];
    const effects=part===1
      ?[['bubble','pig'],['tiny','magnet'],['firefly','bubble'],['ice','pig'],['magnet','firefly'],['bubble','tiny']]
      :[['honey','crane'],['candy','boots'],['hole','magnet'],['soda','honey'],['boots','crane'],['candy','hole']];
    // The last hops on these two routes are timed. Put the risky pickup on
    // the optional return side, with the paper crane before it.
    if(key==='return'||key==='lift')effects[chapter-1].reverse();
    effects[chapter-1].forEach((type,i)=>{
      const p=platforms[(variant+4*i)%(platforms.length-3)+2];
      result.orbs.push({x:p.x+p.w/2+direction*(i?-51:51),y:p.y-94,r:19,type,
        move:{x:23+i*7,y:31,period:3.6+(variant%7)/3,phase:i*2.2}});
    });
    return result;
  }
  function roundShift(variant,i) {
    return ((i*7+3*variant)%17)-8;
  }
  function rockFloor(){
    return {id:'floor',x:0,y:698,w:1440,h:22,type:'solid'};
  }
  const cache = new WeakMap();
  function parts(base) {
    if (!base || base.trial || base.battle) return [base];
    if(cache.has(base))return cache.get(base);
    const list = itineraries[base.chapter]?.[base.stage] || [];
    const rooms = [base];
    for (const [name,key] of list) {
      rooms.push(build(base,name,key,rooms.length));
    }
    cache.set(base,rooms);
    return rooms;
  }
  window.LongRoute={parts};
})();

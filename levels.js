(() => {
  'use strict';
  const slab=(x,y,w,type='solid',opts={})=>({x,y,w,h:26,type,...opts});
  const lift=(x,y,w,ax,ay,period,phase=0)=>slab(x,y,w,'moving',{move:{x:ax,y:ay,period,phase}});
  const bridge=(x,y,w,group)=>slab(x,y,w,'bridge',{group});
  const blink=(x,y,w,phase)=>slab(x,y,w,'blink',{on:2.45,period:4.2,phase});
  const pad=(x,y,role,group,latch=true)=>({x,y,w:72,role,group,latch,grace:.9});
  const letter=(x,y,role)=>({x,y,role});
  const gate=(cx,floor)=>({x:cx-65,y:floor-98,w:130,h:100});
  const sp=(x,y,w)=>({x,y:y-25,w,h:25});
  const pos=(x,y)=>({x,y});
  const stage=(name,subtitle,tip,layout)=>({
    name,subtitle,tip,width:1440,height:720,pads:[],wind:[],spikes:[],checkpoints:[],
    ...layout
  });
  const levels=[
    stage('云端来信','北京 · 黄昏','跑向中间，拿自己的信，跳上踏板后一起进门。',{
      lesson:'按住左右移动，点一下跳跃。小老虎拿金信，小羊拿粉信。',
      spawn:[pos(90,628),pos(1350,628)],stack:false,
      platforms:[
        slab(0,628,1440),slab(285,536,256),slab(899,536,256),
        bridge(541,458,112,'moon'),bridge(787,458,112,'sun'),slab(653,458,134)
      ],
      letters:[letter(215,579,0),letter(1225,579,1)],
      pads:[pad(417,536,0,'sun'),pad(1023,536,1,'moon')],
      requiredGroups:['moon','sun'],goal:gate(720,458)
    }),
    stage('潮汐灯塔','秦皇岛 · 海岸','潮水会淹没低处。等浪退下，再搭渡船。',{
      lesson:'站在船上会跟着走。小羊去低礁开桥，小老虎守好中央的旗子。',
      spawn:[pos(52,473),pos(125,473)],
      platforms:[
        slab(0,473,179),slab(259,559,103),lift(493,451,118,66,18,4.1),
        slab(709,371,135),slab(879,491,94),slab(1053,552,102),
        bridge(994,282,128,'shell'),slab(1246,225,194)
      ],
      water:{base:631,amp:104,period:6,phase:1.4},
      letters:[letter(312,508,0),letter(1108,504,1)],
      pads:[pad(1104,552,1,'shell'),pad(802,371,0,'beacon')],
      checkpoints:[{x:742,y:371,respawn:pos(778,371)}],requiredGroups:['beacon','shell'],
      goal:gate(1350,225)
    }),
    stage('蜜桔弹跳场','台州 · 山坡','踩蘑菇弹起。小老虎踩亮山顶的开关，接通果园出口。',{
      lesson:'蘑菇会自动弹起。踩上裂纹木板后，趁它还在赶快起跳。',
      spawn:[pos(54,634),pos(129,634)],
      platforms:[
        slab(0,634,200),slab(231,580,98,'bounce'),slab(403,378,155),
        slab(575,426,95,'bounce'),slab(721,219,135),slab(896,348,110,'crumble'),
        slab(1053,438,96,'bounce'),bridge(1234,247,206,'sun'),
        slab(388,649,426),slab(872,654,302)
      ],
      spikes:[sp(397,649,407),sp(882,654,283)],
      letters:[letter(482,321,0),letter(953,288,1)],
      pads:[pad(796,219,0,'sun')],requiredGroups:['sun'],
      checkpoints:[{x:736,y:219,respawn:pos(787,219)}],goal:gate(1341,247)
    }),
    stage('月光摆渡','科尔赛湖 · 星夜','金桥靠伙伴压住，过桥后点亮粉色返程桥。',{
      lesson:'先让小老虎守住金灯，小羊点亮粉灯后他才能安全离开。',
      spawn:[pos(113,608),pos(45,608)],
      platforms:[
        slab(0,608,210),slab(268,504,111),
        bridge(473,402,117,'sun'),bridge(642,304,114,'sun'),
        slab(833,285,148),bridge(520,427,117,'moon'),bridge(687,355,104,'moon'),
        lift(1077,339,98,0,107,3.8),slab(1268,211,172)
      ],
      pads:[pad(325,504,0,'sun',false),pad(918,285,1,'moon')],
      letters:[letter(741,302,0),letter(885,227,1)],checkpoints:[],
      goal:gate(1353,211)
    }),
    stage('雪线之上','西藏 · 日照金山','乘上风柱。小羊在第二段冰面点亮开关，接通山顶。',{
      lesson:'风柱里先松手上升，再往外走。冰面上要提前松开方向。',
      spawn:[pos(62,623),pos(148,623)],
      platforms:[
        slab(0,623,243),slab(366,309,158,'ice'),slab(628,376,119,'crumble'),
        slab(836,452,142,'ice'),slab(988,547,168),bridge(1239,216,201,'moon')
      ],
      wind:[{x:191,y:185,w:128,h:462,ay:-3150},{x:1040,y:114,w:134,h:460,ay:-3200}],
      letters:[letter(442,253,0),letter(905,398,1)],checkpoints:[{x:850,y:452,respawn:pos(903,452)}],
      pads:[pad(936,452,1,'moon')],requiredGroups:['moon'],
      goal:gate(1354,216)
    }),
    stage('灯火相拥','北京 · 雪夜','踩亮两盏灯。回程在空中冲刺或飘浮，越过大缺口。',{
      lesson:'等升降台快到低处再出发。站稳后让它带你接近屋顶。',
      spawn:[pos(64,614),pos(1376,614)],
      platforms:[
        slab(0,614,149),slab(1291,614,149),
        blink(209,508,110,0),blink(1121,508,110,2.1),
        lift(374,384,112,0,44,3.2),lift(954,384,112,0,44,3.2,Math.PI),
        slab(180,273,121),slab(1139,273,121),
        bridge(496,244,106,'moon'),bridge(838,244,106,'sun'),slab(644,148,152)
      ],
      letters:[letter(236,218,0),letter(1202,218,1)],
      pads:[pad(239,273,0,'sun'),pad(1201,273,1,'moon')],goal:gate(720,148)
    })
  ];
  window.Worlds=levels;
})();

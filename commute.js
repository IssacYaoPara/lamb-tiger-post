// Secret chapter: a shared journey from opposite sides of Beijing.
(() => {
  'use strict';
  const point = (x, y) => ({ x, y });
  const floor = (x, y, w, type = 'solid', extra = {}) => ({ x, y, w, h: 26, type, ...extra });
  const bridge = (x, y, w, group, role) => floor(x, y, w, 'bridge', { group, role });
  const lift = (x, y, w, dx, dy, period, phase = 0) =>
    floor(x, y, w, 'moving', { move: { x: dx, y: dy, period, phase } });
  const pad = (x, y, role, group, both = false) => ({ x, y, role, group, both, w: 80, latch: true });
  const item = (x, y, role) => ({ x, y, role });
  const train = (y, distance, period, phase) =>
    ({ x: 656, y, w: 128, h: 34, train: true, move: { x: distance, y: 0, period, phase } });
  const exit = (y, w = 126) => ({ x: 720 - w / 2, y: y - 98, w, h: 100 });
  const stage = (name, subtitle, tip, cfg) => ({
    name, subtitle, tip, chapter: 6, width: 1440, height: 720,
    spawn: [point(76, 624), point(1364, 624)], checkpoints: [], wind: [], spikes: [],
    ...cfg,
  });

  window.Commute = [
    stage('两张下班卡', '国贸一座 · 丰台玺萌', '同时踩亮两座站台，折回取信，再向中间跳。', {
      platforms: [
        floor(0, 624, 214), floor(1226, 624, 214),
        floor(248, 514, 148), floor(1044, 514, 148),
        bridge(105, 405, 162, 'clock', 0), bridge(1173, 405, 162, 'clock', 1),
        floor(377, 306, 143), floor(920, 306, 143), floor(590, 206, 260),
      ],
      pads: [pad(315, 514, 0, 'clock', true), pad(1125, 514, 1, 'clock', true)],
      letters: [item(155, 354, 0), item(1285, 354, 1)],
      requiredGroups: ['clock'], goal: exit(206),
    }),
    stage('换乘窗口', '两座站台 · 两班车', '搭车开闸取票。踩灯后退回旗子旁，等升降台降下来再跳。', {
      platforms: [
        floor(0, 624, 203), floor(1237, 624, 203),
        lift(251, 532, 137, 50, 0, 4.5, -Math.PI / 2),
        lift(1052, 532, 137, 50, 0, 4.5, Math.PI / 2),
        floor(453, 434, 146), floor(841, 434, 146),
        bridge(230, 328, 154, 'west', 1), bridge(1056, 328, 154, 'east', 0),
        lift(440, 233, 146, 0, 38, 3.8), lift(854, 233, 146, 0, 38, 3.8, Math.PI),
        floor(634, 143, 172),
      ],
      pads: [pad(523, 434, 0, 'east'), pad(917, 434, 1, 'west')],
      letters: [item(296, 279, 0), item(1144, 279, 1)],
      checkpoints: [item(467, 434, 0), item(973, 434, 1)],
      spikes: [train(401, 166, 4.8, 0)],
      requiredGroups: ['east', 'west'], goal: exit(143),
    }),
    stage('借我一朵云', '站厅 · 高处的按钮', '小羊站在金灯下。小老虎先跳上羊背，再跳一次。', {
      platforms: [
        floor(0, 624, 192), floor(1248, 624, 192),
        floor(226, 518, 180), floor(1034, 518, 180),
        floor(460, 410, 520), floor(555, 232, 143, 'solid', { onlyRole: 0 }),
        bridge(850, 314, 131, 'cloud', 0), bridge(765, 218, 120, 'cloud', 0),
        floor(634, 114, 172),
      ],
      letters: [item(568, 185, 0), item(867, 172, 1)],
      pads: [pad(632, 232, 0, 'cloud')],
      checkpoints: [item(494, 410, 0), item(946, 410, 1)],
      requiredGroups: ['cloud'], goal: exit(114),
    }),
    stage('末班车的约定', '交错的换乘口', '小老虎先踩左下角的灯，轮流开路，小心列车。', {
      platforms: [
        floor(0, 624, 227), floor(1213, 624, 227),
        floor(267, 514, 113), bridge(1060, 514, 113, 'a', 0),
        bridge(431, 418, 117, 'b', 1), bridge(892, 418, 117, 'c', 0),
        floor(218, 307, 148), floor(1074, 307, 148),
        bridge(474, 228, 113, 'd', 1), bridge(853, 228, 113, 'e', 0), floor(638, 148, 164),
      ],
      pads: [
        pad(325, 514, 0, 'a'), pad(1114, 514, 1, 'b'), pad(492, 418, 0, 'c'),
        pad(1145, 307, 1, 'd'), pad(285, 307, 0, 'e'),
      ],
      letters: [item(304, 255, 0), item(1146, 255, 1)],
      checkpoints: [item(332, 307, 0), item(1108, 307, 1)],
      spikes: [train(352, 354, 6, .5)],
      requiredGroups: ['a', 'b', 'c', 'd', 'e'], goal: exit(148),
    }),
    stage('这次换我去接你', '北京 · 终于顺路啦', '跳过列车去对岸，取信后同时亮灯，在门口抱抱。', {
      platforms: [
        floor(0, 624, 275), floor(1165, 624, 275),
        floor(319, 520, 143), floor(978, 520, 143), floor(515, 588, 410),
        bridge(18, 508, 147, 'west', 1), bridge(1275, 508, 147, 'east', 0),
        bridge(248, 404, 140, 'west', 1), bridge(1052, 404, 140, 'east', 0),
        bridge(457, 312, 124, 'west', 1), bridge(859, 312, 124, 'east', 0),
        bridge(620, 207, 200, 'meeting', 0),
      ],
      pads: [
        pad(195, 624, 1, 'west'), pad(1245, 624, 0, 'east'),
        pad(517, 312, 1, 'meeting', true), pad(923, 312, 0, 'meeting', true),
      ],
      letters: [item(1369, 454, 0), item(71, 454, 1)],
      checkpoints: [item(242, 624, 1), item(1198, 624, 0)],
      spikes: [train(550, 239, 4.5, 0)],
      requiredGroups: ['west', 'east', 'meeting'], goal: exit(207, 72),
    }),
  ].map((cfg, stage) => ({ ...cfg, stage }));
})();

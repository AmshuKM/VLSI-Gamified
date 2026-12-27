// The things that the chips work. Each stands on the origin, about one unit tall, and is used both on the mat and in the city.
import { BoxGeometry, CircleGeometry, ConeGeometry, DoubleSide, Group, MeshStandardMaterial, PlaneGeometry, RepeatWrapping, TorusGeometry, type Object3D, type Sprite } from 'three';
import { glowSprite } from '../../../src/scene/models';
import { add, ball, brass, canvasTexture, paint, rod, softBox, steel, strokes, turned } from '../../../src/scene/paint';
import type { Level } from '../chip/circuit';
import type { ChipId } from '../game/game';

export interface Thing { group: Group; glows?: true; /* it lights up what's round it */ moves?: true; /* it never holds still while it works */ /** power is 0 to 1, and time only moves if things may. */ show(power: number, time: number): void }

/** How brightly a level works what it's joined to. */
const BRIGHT: Record<Level, number> = { 1: 1, 'kept 1': 1, 'weak 1': 0.4, fight: 0.3, 'weak 0': 0.12, 0: 0, 'kept 0': 0, adrift: 0 };
export const brightness = (level: Level) => BRIGHT[level];

export const cream = () => paint('#f0dcb4', { contrast: 0.03 }), enamel = () => paint('#d63f2b', { contrast: 0.03 }, 0.5), teal = () => paint('#1f6d6a', { contrast: 0.05 }), charcoal = () => paint('#26363a', { contrast: 0.03 }), wood = () => paint('#93592e', { angle: 0, wobble: 0.1 });

const glass = () => new MeshStandardMaterial({ color: '#8fa6a3', emissive: '#ffb84d', emissiveIntensity: 0, roughness: 0.35 });
function halo(parent: Object3D, x: number, y: number, z: number, size: number): Sprite {
  const s = glowSprite();
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  parent.add(s);
  return s;
}

function streetLamp(): Thing {
  const group = new Group(), hot = glass();
  add(group, turned([[0, 0], [0.17, 0], [0.17, 0.05], [0.08, 0.12], [0.045, 0.2], [0, 0.2]]), charcoal());
  add(group, rod(0.028, 0.04, 0.6), charcoal(), 0, 0.42, 0);
  add(group, rod(0.13, 0.085, 0.22, 6), hot, 0, 0.83, 0);
  add(group, turned([[0, 0], [0.09, 0], [0.06, 0.03], [0, 0.03]]), brass, 0, 0.7, 0);
  add(group, turned([[0, 0.17], [0.02, 0.13], [0.17, 0.02], [0.17, 0], [0, 0]], 6), teal(), 0, 0.94, 0);
  const light = halo(group, 0, 0.83, 0.1, 1.3);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.6; light.material.opacity = p * 0.8; } };
}

/** A fishmonger's sign: a board with a fish on it that lights up. */
function shopSign(): Thing {
  const group = new Group(), face = canvasTexture(256, 176, g => {
    strokes(g, '#a92f20', { count: 120, contrast: 0.03 });
    g.fillStyle = '#fff1cf';
    g.beginPath(); g.ellipse(112, 88, 74, 40, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(168, 88); g.lineTo(226, 44); g.lineTo(214, 88); g.lineTo(226, 132); g.fill();
    g.fillStyle = '#a92f20';
    g.beginPath(); g.arc(66, 80, 7, 0, 7); g.fill();
    g.strokeStyle = '#a92f20'; g.lineWidth = 5;
    g.beginPath(); g.arc(68, 88, 32, -0.9, 0.9); g.stroke();
  }), lit = new MeshStandardMaterial({ map: face, emissive: '#ffd28a', emissiveMap: face, emissiveIntensity: 0, roughness: 0.6 });
  add(group, rod(0.03, 0.03, 0.42), charcoal(), 0, 0.2, 0);
  add(group, turned([[0, 0], [0.2, 0], [0.18, 0.05], [0, 0.05]]), charcoal());
  add(group, softBox(1, 0.68, 0.12, 0.03, 0.08), teal(), 0, 0.72, 0);
  add(group, new PlaneGeometry(0.86, 0.56), lit, 0, 0.72, 0.063);
  const light = halo(group, 0, 0.72, 0.15, 1.9);
  return { group, glows: true, show(p) { lit.emissiveIntensity = p * 1.5; light.material.opacity = p * 0.42; } };
}

function bakeryWindow(): Thing {
  const group = new Group(), pane = glass(), trim = cream();
  add(group, softBox(1.24, 0.9, 0.12, 0.03), paint('#c9713f', { angle: 0 }), 0, 0.46, 0);
  add(group, new PlaneGeometry(1.06, 0.7), pane, 0, 0.48, 0.064);
  for (const x of [-0.18, 0.18]) add(group, new BoxGeometry(0.03, 0.7, 0.03), trim, x, 0.48, 0.07);
  add(group, softBox(1.12, 0.05, 0.2, 0.015), trim, 0, 0.13, 0.12);
  const crust = paint('#b46f2f', { contrast: 0.08 });
  for (const [x, wide] of [[-0.36, 0.13], [-0.02, 0.1], [0.34, 0.14]] as const) { const loaf = add(group, ball(wide, 16), crust, x, 0.21, 0.15); loaf.scale.set(1.1, 0.7, 0.7); }
  const stripes = new MeshStandardMaterial({ map: canvasTexture(256, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbeccb' : '#c93826'; g.fillRect(i * 32, 0, 32, 64); } }), roughness: 0.9 });
  const awning = add(group, new BoxGeometry(1.3, 0.03, 0.36), stripes, 0, 0.93, 0.18);
  awning.rotation.x = 0.45;
  const light = halo(group, 0, 0.45, 0.25, 1.9);
  return { group, glows: true, show(p) { pane.emissiveIntensity = p * 1.7; light.material.opacity = p * 0.42; } };
}

function alarmBell(): Thing {
  const group = new Group(), bell = new Group();
  add(group, softBox(0.72, 0.82, 0.14, 0.03), enamel(), 0, 0.42, 0);
  bell.position.set(0, 0.5, 0.08);
  group.add(bell);
  add(bell, turned([[0, 0.17], [0.09, 0.16], [0.19, 0.1], [0.24, 0.02], [0.25, 0], [0.2, 0.01], [0, 0.05]]), brass).rotation.x = Math.PI / 2;
  add(bell, ball(0.035), charcoal(), 0, 0, 0.19);
  const hammer = add(group, rod(0.016, 0.016, 0.26), charcoal(), 0.2, 0.18, 0.13);
  hammer.rotation.z = 0.5;
  const rings = [0, 1].map(i => { const m = new MeshStandardMaterial({ color: '#f0b93a', emissive: '#f0b93a', emissiveIntensity: 0.5, transparent: true, opacity: 0 }), ring = add(group, new TorusGeometry(0.36 + i * 0.12, 0.013, 6, 40), m, 0, 0.5, 0.14); ring.castShadow = false; return m; });
  return {
    group,
    show(p, time) {
      bell.rotation.z = p * Math.sin(time * 31) * 0.07;
      hammer.rotation.z = 0.5 + p * Math.sin(time * 31) * 0.12;
      rings.forEach((m, i) => { m.opacity = p * (0.75 - i * 0.3); }); // steady, so it can be seen without moving, and nothing flashes
    },
  };
}

function tramLamp(): Thing {
  const group = new Group(), hot = glass();
  add(group, turned([[0, 0], [0.16, 0], [0.15, 0.05], [0.05, 0.08], [0, 0.08]]), charcoal());
  add(group, rod(0.03, 0.035, 0.86), enamel(), 0, 0.45, 0);
  const plate = canvasTexture(128, 128, g => { strokes(g, '#f7ecd0', { count: 60, contrast: 0.02 }); g.strokeStyle = '#1d6a68'; g.lineWidth = 12; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.stroke(); g.fillStyle = '#c93826'; g.fillRect(34, 36, 60, 15); g.fillRect(56, 36, 16, 60); });
  add(group, rod(0.2, 0.2, 0.035, 32), teal(), 0, 0.62, 0.03).rotation.x = Math.PI / 2;
  add(group, new CircleGeometry(0.18, 32), new MeshStandardMaterial({ map: plate, roughness: 0.7 }), 0, 0.62, 0.052);
  add(group, ball(0.12), hot, 0, 0.99, 0);
  add(group, turned([[0, 0], [0.1, 0], [0.1, 0.03], [0, 0.03]]), brass, 0, 0.88, 0);
  const light = halo(group, 0, 0.99, 0.1, 1.3);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.6; light.material.opacity = p * 0.8; } };
}

/** Paper notices on a board, with a lamp over them. */
function noticeBoard(): Thing {
  const group = new Group(), hot = glass(), face = canvasTexture(256, 176, g => {
    strokes(g, '#a9713f', { count: 140, contrast: 0.06, angle: 0 });
    const sheet = (x: number, y: number, w: number, h: number, turn: number, colour: string, mark: string) => {
      g.save(); g.translate(x, y); g.rotate(turn);
      g.fillStyle = '#0003'; g.fillRect(3, 4, w, h); g.fillStyle = colour; g.fillRect(0, 0, w, h);
      g.fillStyle = mark; g.fillRect(8, 9, w - 16, 9); g.fillStyle = '#17302f88'; for (let i = 28; i < h - 8; i += 11) g.fillRect(8, i, w - 16 - (i % 3) * 7, 4);
      g.fillStyle = '#c93826'; g.beginPath(); g.arc(w / 2, 4, 4, 0, 7); g.fill(); g.restore();
    };
    sheet(22, 26, 82, 118, -0.05, '#fffdf5', '#c93826'); sheet(122, 20, 62, 74, 0.06, '#ffefb8', '#1d6a68'); sheet(130, 104, 96, 52, -0.03, '#d8e8e6', '#17302f'); sheet(196, 24, 44, 66, 0.1, '#fffdf5', '#f0b93a');
  }), lit = new MeshStandardMaterial({ map: face, emissive: '#ffe2ae', emissiveMap: face, emissiveIntensity: 0, roughness: 0.8 });
  for (const x of [-0.45, 0.45]) add(group, rod(0.035, 0.04, 0.96), charcoal(), x, 0.48, 0);
  add(group, softBox(1.02, 0.7, 0.1, 0.02), wood(), 0, 0.62, 0);
  add(group, new PlaneGeometry(0.9, 0.58), lit, 0, 0.62, 0.052);
  const hood = add(group, softBox(1.14, 0.05, 0.34, 0.015), teal(), 0, 1.02, 0.08);
  hood.rotation.x = 0.3;
  add(group, softBox(0.7, 0.045, 0.06, 0.015), hot, 0, 0.955, 0.14);
  const light = halo(group, 0, 0.72, 0.2, 1.8);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.4; lit.emissiveIntensity = p * 0.55; light.material.opacity = p * 0.4; } };
}

/** A machine whose ticket slides out while it prints. */
function ticketMachine(): Thing {
  const group = new Group(), ready = glass(), paper = canvasTexture(64, 128, g => { g.fillStyle = '#fbeccb'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#c93826'; for (const y of [10, 74]) g.fillRect(8, y, 48, 12); g.fillStyle = '#17302f99'; for (const y of [30, 40, 94, 104]) g.fillRect(8, y, 48, 5); g.strokeStyle = '#17302f88'; g.setLineDash([6, 5]); g.lineWidth = 2; g.beginPath(); g.moveTo(0, 64); g.lineTo(64, 64); g.stroke(); });
  add(group, softBox(0.62, 0.98, 0.4, 0.05), enamel(), 0, 0.5, 0);
  add(group, softBox(0.7, 0.06, 0.48, 0.02), charcoal(), 0, 0.03, 0); add(group, softBox(0.66, 0.06, 0.44, 0.02), cream(), 0, 1, 0);
  add(group, softBox(0.46, 0.26, 0.03, 0.01), cream(), 0, 0.78, 0.2);
  add(group, new BoxGeometry(0.025, 0.12, 0.02), charcoal(), 0.13, 0.78, 0.22); // the coin slot
  add(group, ball(0.045, 14), ready, -0.12, 0.78, 0.225);
  add(group, softBox(0.4, 0.07, 0.08, 0.02), charcoal(), 0, 0.5, 0.2);
  const ticket = new Group(); ticket.position.set(0, 0.48, 0.25); group.add(ticket);
  const sheet = add(ticket, new PlaneGeometry(0.2, 0.36), new MeshStandardMaterial({ map: paper, roughness: 0.9, side: DoubleSide }), 0, -0.18, 0.02); sheet.rotation.x = -0.12;
  return { group, show(p) { ready.emissiveIntensity = p * 2.2; ticket.scale.y = Math.max(0.02, p); ticket.visible = p > 0.02; } };
}

/** A barrier that comes down when it's shut. */
function fareGate(): Thing {
  const group = new Group(), arm = new Group(), stripes = new MeshStandardMaterial({ map: canvasTexture(256, 32, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbeccb' : '#c93826'; g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 32, 0); g.lineTo(i * 32 + 22, 32); g.lineTo(i * 32 - 10, 32); g.fill(); } }), roughness: 0.7 });
  add(group, softBox(1.24, 0.05, 0.42, 0.02), charcoal(), 0, 0.025, 0);
  add(group, softBox(0.24, 0.72, 0.34, 0.04), teal(), -0.46, 0.4, 0); add(group, softBox(0.28, 0.05, 0.38, 0.02), cream(), -0.46, 0.78, 0);
  add(group, softBox(0.13, 0.5, 0.2, 0.03), teal(), 0.5, 0.28, 0); add(group, softBox(0.17, 0.05, 0.24, 0.02), cream(), 0.5, 0.54, 0);
  for (const y of [0.66, 0.54]) add(group, new BoxGeometry(0.1, 0.018, 0.01), brass, -0.46, y, 0.175); // a slot for each coin
  arm.position.set(-0.36, 0.6, 0.1); group.add(arm);
  add(arm, softBox(0.9, 0.075, 0.045, 0.012), stripes, 0.42, 0, 0); add(arm, ball(0.055, 14), brass);
  return { group, show(p) { arm.rotation.z = (1 - p) * 1.15; } };
}

/** A kiosk whose shutter rolls down over the papers. */
function newsStand(): Thing {
  const group = new Group(), shutter = new Group();
  add(group, softBox(1.1, 0.36, 0.5, 0.03), teal(), 0, 0.18, 0); add(group, softBox(1.18, 0.045, 0.62, 0.015), wood(), 0, 0.38, 0.04);
  add(group, softBox(1.02, 0.56, 0.05, 0.02), charcoal(), 0, 0.68, -0.2);
  for (const x of [-0.51, 0.51]) add(group, softBox(0.07, 0.62, 0.46, 0.02), teal(), x, 0.7, 0);
  for (const [i, colour] of ['#fffdf5', '#f0b93a', '#c93826', '#d8e8e6'].entries()) { const pile = add(group, softBox(0.19, 0.09 + (i % 2) * 0.04, 0.24, 0.01), paint(colour, { contrast: 0.03 }), -0.34 + i * 0.226, 0.46, 0.1); pile.rotation.y = (i - 1.5) * 0.06; }
  for (const x of [-0.27, 0, 0.27]) add(group, softBox(0.2, 0.26, 0.012, 0.005), paint(x ? '#fffdf5' : '#ffefb8', { contrast: 0.03 }), x, 0.76, -0.165);
  const awning = add(group, new BoxGeometry(1.26, 0.035, 0.46), new MeshStandardMaterial({ map: canvasTexture(256, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbeccb' : '#1d6a68'; g.fillRect(i * 32, 0, 32, 64); } }), roughness: 0.9 }), 0, 1.03, 0.16);
  awning.rotation.x = 0.35;
  add(group, softBox(1.14, 0.1, 0.56, 0.03), enamel(), 0, 1.05, -0.04);
  shutter.position.set(0, 1, 0.215); group.add(shutter);
  const slats = add(shutter, new BoxGeometry(0.96, 0.6, 0.025), new MeshStandardMaterial({ map: canvasTexture(64, 128, g => { g.fillStyle = '#93a3a3'; g.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 16) { g.fillStyle = '#5f7071'; g.fillRect(0, y, 64, 4); g.fillStyle = '#b7c4c3'; g.fillRect(0, y + 5, 64, 3); } }), roughness: 0.5, metalness: 0.3 }), 0, -0.3, 0);
  slats.castShadow = true;
  return { group, show(p) { shutter.scale.y = Math.max(0.05, p); } };
}

/** A cabinet of drawers, with a reading lamp on it. */
function libraryCabinet(): Thing {
  const group = new Group(), hot = glass();
  add(group, softBox(0.96, 0.62, 0.42, 0.03), wood(), 0, 0.34, 0); add(group, softBox(1.04, 0.05, 0.5, 0.02), wood(), 0, 0.67, 0); add(group, softBox(1, 0.05, 0.46, 0.02), charcoal(), 0, 0.025, 0);
  for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) { const x = -0.33 + i * 0.22, y = 0.17 + row * 0.18, out = row === 1 && i === 2 ? 0.09 : 0; add(group, softBox(0.19, 0.145, 0.03 + out * 2, 0.008), cream(), x, y, 0.215 + out); add(group, ball(0.018, 10), brass, x, y - 0.02, 0.24 + out * 2); }
  add(group, turned([[0, 0], [0.1, 0], [0.09, 0.03], [0, 0.04]]), brass, 0.18, 0.69, 0); add(group, rod(0.014, 0.014, 0.26, 10), brass, 0.18, 0.83, 0);
  add(group, turned([[0.05, 0.13], [0.18, 0], [0.165, 0], [0.04, 0.12]]), teal(), 0.18, 0.93, 0); add(group, ball(0.06, 14), hot, 0.18, 0.955, 0);
  add(group, softBox(0.24, 0.05, 0.17, 0.01), enamel(), -0.24, 0.72, 0.02); add(group, softBox(0.21, 0.045, 0.16, 0.01), teal(), -0.23, 0.77, 0.01);
  const light = halo(group, 0.18, 0.93, 0.12, 1.3);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.6; light.material.opacity = p * 0.75; } };
}

/** A finished wafer on a stand, which only shines once there's something on it. */
function waferOnStand(): Thing {
  const group = new Group(), face = canvasTexture(256, 256, g => {
    g.fillStyle = '#51647d'; g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `hsl(${(x * 34 + y * 21) % 360} 60% 62%)`; g.fillRect(x * 32 + 3, y * 32 + 3, 26, 26); g.fillStyle = '#ffffff44'; g.fillRect(x * 32 + 6, y * 32 + 6, 12, 5); }
  }), printed = new MeshStandardMaterial({ map: face, emissive: '#ffffff', emissiveMap: face, emissiveIntensity: 0, roughness: 0.25, metalness: 0.3, transparent: true, opacity: 0 });
  add(group, softBox(0.62, 0.08, 0.34, 0.03), wood(), 0, 0.04, 0); add(group, softBox(0.08, 0.34, 0.07, 0.02), wood(), 0, 0.2, -0.07);
  const disc = new Group(); disc.position.set(0, 0.55, 0); disc.rotation.x = Math.PI / 2 - 0.22; group.add(disc);
  add(disc, rod(0.42, 0.42, 0.03, 56), new MeshStandardMaterial({ color: '#8fa3b8', roughness: 0.2, metalness: 0.6 }));
  add(disc, new CircleGeometry(0.4, 56), printed, 0, 0.018, 0).rotation.x = -Math.PI / 2;
  const light = halo(group, 0, 0.56, 0.1, 1.2);
  return { group, glows: true, show(p) { printed.opacity = p; printed.emissiveIntensity = p * 0.4; light.material.opacity = p * 0.3; } };
}

/** A shop clock, stopped until its switch works. */
function shopClock(): Thing {
  const group = new Group(), face = canvasTexture(256, 256, g => {
    strokes(g, '#f7ecd0', { count: 90, contrast: 0.02 }); g.strokeStyle = '#17302f'; g.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, long = i % 3 ? 10 : 22; g.lineWidth = i % 3 ? 5 : 9; g.beginPath(); g.moveTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.lineTo(128 + Math.sin(a) * (108 - long), 128 - Math.cos(a) * (108 - long)); g.stroke(); }
  });
  add(group, turned([[0, 0], [0.24, 0], [0.24, 0.05], [0.1, 0.1], [0.05, 0.16], [0, 0.16]]), charcoal()); add(group, rod(0.04, 0.05, 0.34), brass, 0, 0.28, 0);
  add(group, rod(0.38, 0.38, 0.14, 40), teal(), 0, 0.74, 0).rotation.x = Math.PI / 2; add(group, new TorusGeometry(0.37, 0.035, 10, 44), brass, 0, 0.74, 0.07);
  add(group, new CircleGeometry(0.34, 40), new MeshStandardMaterial({ map: face, roughness: 0.7 }), 0, 0.74, 0.073);
  const hand = (long: number, wide: number) => { const h = new Group(); h.position.set(0, 0.74, 0.085); add(h, new BoxGeometry(wide, long, 0.012), charcoal(), 0, long / 2 - 0.03, 0); group.add(h); return h; }, hour = hand(0.2, 0.035), minute = hand(0.3, 0.024), second = new Group();
  second.position.set(0, 0.74, 0.1); add(second, new BoxGeometry(0.012, 0.36, 0.008), enamel(), 0, 0.12, 0); add(second, ball(0.028, 12), enamel()); group.add(second);
  hour.rotation.z = 1; minute.rotation.z = -1.1;
  return { group, moves: true, show(p, time) { const t = time * p; second.rotation.z = -(Math.floor(t) + Math.min(1, (t % 1) * 7)) * (Math.PI / 30); minute.rotation.z = -1.1 - t * 0.0017 - p * 0.6; } }; // a tick, then a rest
}

/** Two chimneys with a string of lamps between them. */
function roofLights(): Thing {
  const group = new Group(), hot = glass(), bricks = paint('#b0573a', { contrast: 0.06, angle: 0, wobble: 0.1 });
  for (const x of [-0.5, 0.5]) { add(group, softBox(0.24, 0.72, 0.24, 0.02), bricks, x, 0.36, 0); add(group, softBox(0.3, 0.07, 0.3, 0.02), cream(), x, 0.74, 0); add(group, rod(0.06, 0.075, 0.16, 14), enamel(), x, 0.85, 0); }
  const sag = (x: number) => 0.62 - (0.25 - x * x) * 0.75;
  for (let i = 0; i < 10; i++) { const x = -0.45 + i * 0.1, wire = add(group, rod(0.009, 0.009, 0.115, 6), charcoal(), x, (sag(x - 0.05) + sag(x + 0.05)) / 2, 0.14); wire.rotation.z = Math.PI / 2 + Math.atan2(sag(x + 0.05) - sag(x - 0.05), 0.1); }
  for (const x of [-0.36, -0.18, 0, 0.18, 0.36]) { add(group, rod(0.022, 0.026, 0.04, 10), brass, x, sag(x) - 0.02, 0.14); add(group, ball(0.05, 14), hot, x, sag(x) - 0.08, 0.14); }
  const light = halo(group, 0, 0.42, 0.2, 1.6);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.6; light.material.opacity = p * 0.55; } };
}

/** A bin of thrown away chips, which goes down as there are fewer of them, and a calculator to show for it. */
function bargainBin(): Thing {
  const group = new Group(), heap = new Group(), sheet = glass();
  add(group, softBox(0.66, 0.44, 0.5, 0.03), wood(), -0.22, 0.22, 0); for (const y of [0.12, 0.32]) add(group, softBox(0.69, 0.03, 0.53, 0.01), charcoal(), -0.22, y, 0);
  for (let i = 0; i < 26; i++) { const chip = add(heap, softBox(0.13, 0.025, 0.13, 0.005), i % 3 ? charcoal() : teal(), Math.sin(i * 2.4) * 0.23 * ((i % 5) / 5 + 0.2), 0.03 + (i % 7) * 0.026, Math.cos(i * 3.1) * 0.17 * ((i % 4) / 4 + 0.2)); chip.rotation.set(i * 0.7 % 0.6, i, i * 0.9 % 0.6); }
  group.add(heap);
  const body = new Group(); body.position.set(0.44, 0.3, 0.16); body.rotation.x = -0.2; group.add(body);
  add(body, softBox(0.36, 0.56, 0.06, 0.02), cream()); add(body, softBox(0.28, 0.12, 0.02, 0.005), sheet, 0, 0.17, 0.035);
  for (let i = 0; i < 12; i++) add(body, softBox(0.06, 0.055, 0.03, 0.008), i % 4 === 3 ? enamel() : charcoal(), -0.105 + (i % 4) * 0.07, 0.04 - Math.floor(i / 4) * 0.095, 0.035);
  const light = halo(group, 0.44, 0.48, 0.25, 0.8);
  return { group, show(p) { heap.position.set(-0.22, 0.42 - p * 0.2, 0); sheet.emissiveIntensity = p * 1.8; light.material.opacity = p * 0.45; } };
}

/** A furnace, with a door that glows. */
function furnace(): Thing {
  const group = new Group(), hot = new MeshStandardMaterial({ color: '#3a2320', emissive: '#ff7a2e', emissiveIntensity: 0, roughness: 0.6 });
  add(group, softBox(0.94, 0.84, 0.56, 0.04), paint('#b0573a', { contrast: 0.06, angle: 0, wobble: 0.1 }), 0, 0.42, 0); add(group, softBox(1.02, 0.08, 0.64, 0.02), charcoal(), 0, 0.86, 0); add(group, softBox(1.02, 0.07, 0.64, 0.02), charcoal(), 0, 0.035, 0);
  add(group, rod(0.12, 0.15, 0.5, 18), charcoal(), 0.26, 1.12, -0.08); add(group, rod(0.16, 0.16, 0.06, 18), brass, 0.26, 1.36, -0.08);
  add(group, softBox(0.58, 0.48, 0.06, 0.03), charcoal(), 0, 0.42, 0.29); add(group, softBox(0.44, 0.34, 0.03, 0.02), hot, 0, 0.42, 0.32);
  for (const x of [-0.11, 0, 0.11]) add(group, softBox(0.028, 0.36, 0.03, 0.008), charcoal(), x, 0.42, 0.335);
  add(group, ball(0.035, 12), brass, 0.25, 0.42, 0.34);
  const light = halo(group, 0, 0.42, 0.45, 1.5);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2; light.material.opacity = p * 0.6; } };
}

/** Rings that stand out while something sounds. They keep still, so nothing flashes. */
function sound(parent: Object3D, x: number, y: number, z: number, size: number): (p: number) => void {
  const rings = [0, 1].map(i => { const m = new MeshStandardMaterial({ color: '#f0b93a', emissive: '#f0b93a', emissiveIntensity: 0.5, transparent: true, opacity: 0 }), ring = add(parent, new TorusGeometry(size + i * size * 0.4, 0.012, 6, 40), m, x, y, z); ring.castShadow = false; return m; });
  return p => rings.forEach((m, i) => { m.opacity = p * (0.8 - i * 0.3); });
}

/** A brass bell on a bracket at the tram stop. */
function tramBell(): Thing {
  const group = new Group(), swing = new Group();
  add(group, turned([[0, 0], [0.19, 0], [0.18, 0.05], [0.06, 0.09], [0, 0.09]]), charcoal()); add(group, rod(0.032, 0.04, 1.02), enamel(), 0, 0.54, 0);
  add(group, softBox(0.4, 0.045, 0.05, 0.015), charcoal(), 0.15, 1.04, 0); add(group, ball(0.05, 14), brass, 0, 1.08, 0);
  swing.position.set(0.27, 1.02, 0); group.add(swing);
  add(swing, turned([[0, 0], [0.05, -0.01], [0.1, -0.08], [0.12, -0.2], [0.17, -0.28], [0.15, -0.28], [0.1, -0.2], [0, -0.04]]), brass); add(swing, ball(0.032, 12), charcoal(), 0, -0.28, 0);
  const rings = sound(group, 0.27, 0.86, 0.06, 0.26);
  return { group, moves: true, show(p, time) { swing.rotation.z = p * Math.sin(time * 9) * 0.32; rings(p); } };
}

/** The crier, with a hat, a bell and a good deal of coat. */
function townCrier(): Thing {
  const group = new Group(), arm = new Group(), coat = enamel(), skin = paint('#c98f68', { contrast: 0.03 });
  add(group, softBox(0.62, 0.2, 0.46, 0.03), wood(), 0, 0.1, 0);
  add(group, turned([[0, 0], [0.21, 0], [0.2, 0.06], [0.13, 0.34], [0.14, 0.46], [0.08, 0.52], [0, 0.53]]), coat, 0, 0.2, 0); for (const y of [0.36, 0.46, 0.56]) add(group, ball(0.018, 8), brass, 0, y, 0.155 - (y - 0.36) * 0.12);
  add(group, ball(0.105, 18), skin, 0, 0.82, 0); add(group, turned([[0, 0], [0.21, 0], [0.22, 0.03], [0.11, 0.04], [0.09, 0.12], [0, 0.13]], 3), charcoal(), 0, 0.89, 0);
  add(group, ball(0.026, 10), skin, 0, 0.81, 0.105); for (const x of [-0.036, 0.036]) add(group, ball(0.012, 8), charcoal(), x, 0.85, 0.094);
  const scroll = add(group, softBox(0.16, 0.22, 0.012, 0.004), cream(), -0.17, 0.56, 0.18); scroll.rotation.x = -0.35;
  arm.position.set(0.12, 0.66, 0.02); group.add(arm);
  const sleeve = add(arm, rod(0.038, 0.05, 0.26, 12), coat, 0.08, 0.1, 0); sleeve.rotation.z = -0.66; add(arm, ball(0.042, 12), skin, 0.17, 0.21, 0);
  const bell = add(arm, turned([[0, 0.17], [0.03, 0.16], [0.06, 0.1], [0.085, 0], [0.07, 0], [0, 0.09]]), brass, 0.18, 0.25, 0); bell.rotation.z = -0.3;
  const rings = sound(group, 0.32, 0.98, 0.04, 0.17);
  return { group, moves: true, show(p, time) { arm.rotation.z = p * Math.sin(time * 10) * 0.2; rings(p); } };
}

/** The last pole of the line, with a lamp that says the message is in. */
function linePole(): Thing {
  const group = new Group(), hot = glass();
  add(group, rod(0.035, 0.055, 1.2, 14), wood(), 0, 0.6, 0);
  for (const y of [0.92, 1.08]) { add(group, softBox(0.62, 0.05, 0.05, 0.012), wood(), 0, y, 0.02); for (const x of [-0.25, -0.12, 0.12, 0.25]) { add(group, rod(0.024, 0.03, 0.06, 10), cream(), x, y + 0.05, 0.02); } }
  add(group, softBox(0.26, 0.3, 0.14, 0.03), teal(), 0, 0.5, 0.08); add(group, ball(0.075, 16), hot, 0, 0.54, 0.16); add(group, new TorusGeometry(0.08, 0.014, 8, 24), brass, 0, 0.54, 0.155);
  const light = halo(group, 0, 0.54, 0.24, 1.1);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.8; light.material.opacity = p * 0.75; } };
}

/** The tea stall, which is open until dawn. */
function teaStall(): Thing {
  const group = new Group(), hot = glass();
  add(group, softBox(0.9, 0.4, 0.46, 0.03), wood(), 0, 0.2, 0); add(group, softBox(0.98, 0.04, 0.56, 0.012), cream(), 0, 0.41, 0.02);
  for (const x of [-0.43, 0.43]) add(group, rod(0.022, 0.022, 0.62), charcoal(), x, 0.7, 0.2);
  const cloth = add(group, new BoxGeometry(1.08, 0.035, 0.62), new MeshStandardMaterial({ map: canvasTexture(256, 64, g => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fbeccb' : '#3f6f9a'; g.fillRect(i * 32, 0, 32, 64); } }), roughness: 0.9 }), 0, 1.02, 0.1); cloth.rotation.x = 0.28;
  add(group, turned([[0, 0], [0.1, 0], [0.12, 0.05], [0.13, 0.2], [0.08, 0.27], [0.03, 0.29], [0.03, 0.33], [0, 0.34]]), brass, -0.2, 0.43, 0); add(group, rod(0.014, 0.014, 0.09, 8), charcoal(), -0.2, 0.5, 0.15).rotation.x = Math.PI / 2;
  for (const x of [0.06, 0.2, 0.34]) add(group, turned([[0, 0], [0.035, 0], [0.05, 0.07], [0.042, 0.07], [0, 0.015]]), cream(), x, 0.43, 0.1);
  for (const x of [-0.3, 0, 0.3]) add(group, ball(0.045, 12), hot, x, 0.84, 0.28);
  const light = halo(group, 0, 0.8, 0.34, 1.7);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.6; light.material.opacity = p * 0.55; } };
}

/** A tram signal. Its arm goes up as well as its lamp changing, so nobody has to go by colour. */
function tramSignal(): Thing {
  const group = new Group(), arm = new Group(), stop = new MeshStandardMaterial({ color: '#6d2a22', emissive: '#ff3b22', emissiveIntensity: 1, roughness: 0.4 }), go = new MeshStandardMaterial({ color: '#24553c', emissive: '#4dffa0', emissiveIntensity: 0, roughness: 0.4 });
  add(group, turned([[0, 0], [0.2, 0], [0.18, 0.06], [0.06, 0.1], [0, 0.1]]), charcoal()); add(group, rod(0.034, 0.045, 1.3), cream(), 0, 0.66, 0); add(group, ball(0.05, 14), brass, 0, 1.34, 0);
  add(group, softBox(0.2, 0.36, 0.12, 0.03), charcoal(), 0, 0.72, 0.06); add(group, ball(0.058, 16), stop, 0, 0.8, 0.115); add(group, ball(0.058, 16), go, 0, 0.64, 0.115);
  arm.position.set(0, 1.18, 0.05); group.add(arm); add(arm, softBox(0.52, 0.11, 0.025, 0.012), enamel(), 0.26, 0, 0); add(arm, softBox(0.05, 0.112, 0.028, 0.01), cream(), 0.42, 0, 0); add(arm, ball(0.035, 12), brass);
  const light = halo(group, 0, 0.64, 0.2, 0.9);
  return { group, show(p) { arm.rotation.z = p * 0.85; stop.emissiveIntensity = 1 - p; go.emissiveIntensity = p * 1.6; light.material.opacity = p * 0.5; } };
}

/** A clock's face, with hours marked but no hands. */
const clockFace = () => new MeshStandardMaterial({ roughness: 0.7, emissive: '#ffe2ae', emissiveIntensity: 0, map: canvasTexture(256, 256, g => {
  strokes(g, '#f7ecd0', { count: 90, contrast: 0.02 }); g.strokeStyle = '#17302f'; g.lineCap = 'round';
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, long = i % 3 ? 12 : 26; g.lineWidth = i % 3 ? 6 : 11; g.beginPath(); g.moveTo(128 + Math.sin(a) * 108, 128 - Math.cos(a) * 108); g.lineTo(128 + Math.sin(a) * (108 - long), 128 - Math.cos(a) * (108 - long)); g.stroke(); }
}) });
/** A pair of hands. It hands back a way to set them, in hours. */
function hands(parent: Object3D, x: number, y: number, z: number, size: number): (hours: number) => void {
  const [hour, minute] = [0.55, 0.85].map((long, i) => { const h = new Group(); h.position.set(x, y, z + i * 0.004); add(h, new BoxGeometry(size * (i ? 0.075 : 0.11), size * long, 0.006), charcoal(), 0, size * long * 0.42, 0); parent.add(h); return h; });
  return hours => { hour!.rotation.z = -(hours / 12) * Math.PI * 2; minute!.rotation.z = -hours * Math.PI * 2; };
}

/** A coat stand. The coat is only there while somebody remembers it. */
function coatStand(): Thing {
  const group = new Group(), cloth = new MeshStandardMaterial({ color: '#c93826', roughness: 0.85, transparent: true, opacity: 0 });
  add(group, turned([[0, 0], [0.24, 0], [0.22, 0.05], [0.05, 0.09], [0, 0.09]]), wood()); add(group, rod(0.026, 0.034, 1.1), wood(), 0, 0.6, 0); add(group, ball(0.05, 14), brass, 0, 1.17, 0);
  for (let i = 0; i < 4; i++) { const peg = add(group, rod(0.014, 0.018, 0.22, 8), brass, Math.cos(i * 1.57 + 0.5) * 0.1, 1.06, Math.sin(i * 1.57 + 0.5) * 0.1); peg.rotation.set(Math.sin(i * 1.57 + 0.5) * 0.9, 0, -Math.cos(i * 1.57 + 0.5) * 0.9); }
  const coat = add(group, turned([[0.05, 0.62], [0.13, 0.55], [0.17, 0.3], [0.23, 0], [0.21, 0], [0.04, 0.5]], 24), cloth, 0.12, 0.4, 0.1); coat.scale.z = 0.62; coat.castShadow = false;
  const ticket = add(group, softBox(0.15, 0.1, 0.01, 0.004), cream(), -0.2, 0.86, 0.06); ticket.rotation.z = 0.15;
  return { group, show(p) { cloth.opacity = p; coat.visible = p > 0.02; } };
}

/** Three arms on a post, that go round a third of a turn for each person. */
function turnstilePost(): Thing {
  const group = new Group(), arms = new Group();
  add(group, softBox(0.34, 0.86, 0.5, 0.05), teal(), -0.24, 0.43, 0); add(group, softBox(0.4, 0.06, 0.56, 0.02), cream(), -0.24, 0.88, 0); add(group, softBox(0.12, 0.86, 0.5, 0.03), teal(), 0.56, 0.43, 0); add(group, softBox(0.17, 0.06, 0.56, 0.02), cream(), 0.56, 0.88, 0); add(group, softBox(1.08, 0.04, 0.62, 0.015), charcoal(), 0.13, 0.02, 0);
  arms.position.set(-0.05, 0.62, 0); group.add(arms); add(arms, ball(0.075, 16), brass);
  for (let i = 0; i < 3; i++) { const arm = add(arms, rod(0.024, 0.024, 0.5, 12), steel, Math.cos(i * 2.094) * 0.25 * 0.9, Math.sin(i * 2.094) * 0.25, 0); arm.rotation.z = i * 2.094 - Math.PI / 2; }
  const face = add(group, new CircleGeometry(0.09, 20), glass(), -0.24, 0.7, 0.256);
  return { group, moves: true, show(p, time) { const t = time * 0.8 * p; arms.rotation.z = (Math.floor(t) + Math.min(1, (t % 1) * 3)) * 2.094; (face.material as MeshStandardMaterial).emissiveIntensity = p * 1.5; } };
}

/** The tower itself, whose hands only go round once it can count to twelve. */
function clockTower(): Thing {
  const group = new Group(), face = clockFace(), stones = paint('#d9d2bd', { contrast: 0.05 }), slates = paint('#2c5560', { contrast: 0.07, angle: 0.2 });
  add(group, softBox(0.36, 0.72, 0.36, 0.015), stones, 0, 0.36, 0); add(group, softBox(0.42, 0.035, 0.42, 0.01), cream(), 0, 0.5, 0); add(group, softBox(0.42, 0.04, 0.42, 0.01), cream(), 0, 0.74, 0);
  add(group, new ConeGeometry(0.29, 0.3, 4), slates, 0, 0.91, 0).rotation.y = Math.PI / 4; add(group, ball(0.018, 10), brass, 0, 1.07, 0);
  for (const side of [0, 1]) { const f = add(group, new CircleGeometry(0.125, 36), face, side ? 0.183 : 0, 0.62, side ? 0 : 0.183), ring = add(group, new TorusGeometry(0.128, 0.01, 8, 36), brass, side ? 0.183 : 0, 0.62, side ? 0 : 0.183); if (side) f.rotation.y = ring.rotation.y = Math.PI / 2; }
  add(group, softBox(0.1, 0.17, 0.02, 0.006), teal(), 0, 0.085, 0.182); for (const y of [0.27, 0.4]) add(group, softBox(0.05, 0.08, 0.012, 0.004), charcoal(), 0, y, 0.18);
  const set = hands(group, 0, 0.62, 0.187, 0.13), light = halo(group, 0, 0.62, 0.24, 0.5);
  return { group, glows: true, moves: true, show(p, time) { set(p ? 11.4 + time * 0.05 * p : 4.35); face.emissiveIntensity = p * 0.55; light.material.opacity = p * 0.4; } };
}

/** The station's clock, on a post, with its name under it. */
function stationClock(): Thing {
  const group = new Group(), face = clockFace(), board = new MeshStandardMaterial({ roughness: 0.7, map: canvasTexture(256, 64, g => { strokes(g, '#1d6a68', { count: 40, contrast: 0.02 }); g.fillStyle = '#fbeccb'; g.font = '42px "Londrina Solid", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STATION', 128, 34); }) });
  add(group, turned([[0, 0], [0.2, 0], [0.18, 0.06], [0.06, 0.1], [0, 0.1]]), charcoal()); add(group, rod(0.035, 0.045, 0.7), charcoal(), 0, 0.42, 0);
  add(group, rod(0.29, 0.29, 0.13, 40), enamel(), 0, 0.98, 0).rotation.x = Math.PI / 2; add(group, new TorusGeometry(0.285, 0.026, 10, 44), brass, 0, 0.98, 0.065); add(group, new CircleGeometry(0.26, 40), face, 0, 0.98, 0.068);
  add(group, softBox(0.56, 0.15, 0.05, 0.015), teal(), 0, 0.6, 0.03); add(group, new PlaneGeometry(0.52, 0.13), board, 0, 0.6, 0.057);
  const set = hands(group, 0, 0.98, 0.075, 0.27), light = halo(group, 0, 0.98, 0.16, 1);
  return { group, glows: true, moves: true, show(p, time) { set(p ? 11.4 + time * 0.05 * p : 7.7); face.emissiveIntensity = p * 0.5; light.material.opacity = p * 0.4; } };
}

/** An adding machine, with its roll of paper going round while it keeps up. */
function addingMachine(): Thing {
  const group = new Group(), handle = new Group(), tape = canvasTexture(64, 128, g => { g.fillStyle = '#fffdf5'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#17302f'; g.font = '700 15px sans-serif'; g.textAlign = 'right'; ['12', '7', '15', '9', '11', '8', '13', '6'].forEach((n, i) => g.fillText(n, 54, 15 + i * 16)); });
  tape.wrapT = RepeatWrapping;
  add(group, softBox(0.8, 0.28, 0.66, 0.05), charcoal(), 0, 0.15, 0); const top = add(group, softBox(0.76, 0.3, 0.44, 0.05), enamel(), 0, 0.4, -0.08); top.rotation.x = 0.18;
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) add(group, rod(0.034, 0.038, 0.04, 14), i === 5 ? enamel() : cream(), -0.28 + i * 0.112, 0.31, 0.12 + row * 0.085);
  const roll = add(group, rod(0.07, 0.07, 0.36, 22), cream(), 0, 0.64, -0.16); roll.rotation.z = Math.PI / 2; const paper = add(group, new PlaneGeometry(0.32, 0.3), new MeshStandardMaterial({ map: tape, roughness: 0.9, side: DoubleSide }), 0, 0.76, -0.09); paper.rotation.x = -0.25;
  handle.position.set(0.42, 0.34, 0); group.add(handle); add(handle, rod(0.02, 0.02, 0.32, 10), steel, 0.03, 0.16, 0); add(handle, ball(0.048, 14), brass, 0.03, 0.34, 0);
  return { group, moves: true, show(p, time) { handle.rotation.x = p * (0.35 + Math.sin(time * 5) * 0.35); tape.offset.y = -p * Math.floor(time * 1.6) / 8; roll.rotation.x = p * time; } };
}

/** Two ballot boxes, with a flag on each that stands up once they're counted. */
function ballotBoxes(): Thing {
  const group = new Group(), flags = [-0.28, 0.28].map((x, i) => { add(group, softBox(0.44, 0.5, 0.4, 0.03), i ? enamel() : teal(), x, 0.25, 0); add(group, softBox(0.48, 0.05, 0.44, 0.015), cream(), x, 0.52, 0); add(group, softBox(0.24, 0.02, 0.05, 0.005), charcoal(), x, 0.55, 0); add(group, softBox(0.13, 0.15, 0.012, 0.004), cream(), x, 0.6, 0).rotation.z = i ? -0.15 : 0.2; const f = new Group(); f.position.set(x + (i ? 0.2 : -0.2), 0.52, -0.12); group.add(f); add(f, rod(0.01, 0.01, 0.42, 8), brass, 0, 0.21, 0); add(f, softBox(0.2, 0.12, 0.01, 0.004), i ? enamel() : teal(), i ? -0.1 : 0.1, 0.36, 0); return f; });
  return { group, show(p) { flags.forEach((f, i) => { f.rotation.z = (1 - p) * (i ? -1.35 : 1.35); }); } };
}
/** A lift in its frame, which comes down to the ground when it's put right. */
function liftShaft(): Thing {
  const group = new Group(), car = new Group(), hot = glass();
  for (const x of [-0.3, 0.3]) for (const z of [-0.24, 0.24]) add(group, rod(0.022, 0.022, 1.3, 8), brass, x, 0.65, z);
  for (const y of [0.02, 0.44, 0.86, 1.3]) add(group, softBox(0.68, 0.035, 0.56, 0.01), charcoal(), 0, y, 0);
  add(car, softBox(0.5, 0.34, 0.42, 0.03), enamel(), 0, 0.2, 0); for (const x of [-0.11, 0.11]) add(car, softBox(0.19, 0.27, 0.02, 0.006), cream(), x, 0.19, 0.215); add(car, ball(0.03, 10), hot, 0, 0.4, 0.2); group.add(car);
  return { group, show(p) { car.position.y = (1 - p) * 0.84; hot.emissiveIntensity = p * 2; } };
}
/** Lights for two roads, one on each side. They change places when they're working. */
function roadLights(): Thing {
  const group = new Group(), lamp = (on: string) => new MeshStandardMaterial({ color: '#2a3a3a', emissive: on, emissiveIntensity: 0, roughness: 0.4 }), pairs = [0, 1].map(() => ({ go: lamp('#4dffa0'), stop: lamp('#ff3b22') }));
  add(group, turned([[0, 0], [0.2, 0], [0.18, 0.06], [0.05, 0.1], [0, 0.1]]), charcoal()); add(group, rod(0.035, 0.045, 1.1), cream(), 0, 0.6, 0); add(group, ball(0.05, 12), brass, 0, 1.17, 0);
  pairs.forEach(({ go, stop }, i) => { const head = new Group(); head.position.set(i ? 0.17 : -0.17, 0.86, 0.02); group.add(head); add(head, softBox(0.24, 0.44, 0.16, 0.04), charcoal()); add(head, ball(0.07, 16), stop, 0, 0.1, 0.06); add(head, ball(0.07, 16), go, 0, -0.1, 0.06); });
  return { group, moves: true, show(p, time) { const turn = Math.floor(time / 2.5) % 2; pairs.forEach(({ go, stop }, i) => { const on = p < 0.5 || turn === i; go.emissiveIntensity = on ? 1.6 : 0; stop.emissiveIntensity = on ? 0 : 1.3; }); } };
}
/** Pigeonholes, with a parcel in every one when none is lost. */
function parcelShelves(): Thing {
  const group = new Group(), box = paint('#c99a5b', { contrast: 0.05 }), parcels = [0, 1, 2, 3].map(i => { const p = new Group(); p.position.set(i % 2 ? 0.21 : -0.21, i < 2 ? 0.2 : 0.62, 0.04); group.add(p); add(p, softBox(0.28, 0.22, 0.28, 0.015), box); add(p, softBox(0.035, 0.228, 0.288, 0.005), enamel()); return p; });
  add(group, softBox(0.92, 0.9, 0.05, 0.015), wood(), 0, 0.48, -0.17); for (const x of [-0.44, 0, 0.44]) add(group, softBox(0.045, 0.9, 0.4, 0.012), wood(), x, 0.48, 0); for (const y of [0.045, 0.48, 0.92]) add(group, softBox(0.93, 0.045, 0.42, 0.012), wood(), 0, y, 0);
  return { group, show(p) { parcels.forEach((o, i) => { o.visible = i < 3 || p > 0.3; }); } };
}
/** The hall's front door, which swings open. */
function hallDoor(): Thing {
  const group = new Group(), leaf = new Group(), hot = glass();
  add(group, softBox(0.86, 1.14, 0.12, 0.03), cream(), 0, 0.57, -0.04); add(group, softBox(0.58, 0.94, 0.02, 0.01), hot, 0, 0.48, 0.025); add(group, softBox(1, 0.09, 0.24, 0.02), cream(), 0, 1.17, 0); add(group, softBox(0.8, 0.05, 0.4, 0.015), charcoal(), 0, 0.025, 0.16);
  leaf.position.set(-0.29, 0.48, 0.045); group.add(leaf); add(leaf, softBox(0.58, 0.94, 0.05, 0.015), teal(), 0.29, 0, 0); for (const y of [-0.22, 0.22]) add(leaf, softBox(0.4, 0.32, 0.02, 0.01), paint('#2a8480', { contrast: 0.04 }), 0.29, y, 0.03); add(leaf, ball(0.035, 12), brass, 0.5, 0, 0.05); add(leaf, new TorusGeometry(0.05, 0.012, 8, 20), brass, 0.29, 0.02, 0.05);
  return { group, glows: true, show(p) { leaf.rotation.y = -p * 1.5; hot.emissiveIntensity = p * 1.6; } };
}

/** Crates on a pallet, which stack up neatly once everything's in order. */
function crates(): Thing {
  const group = new Group(), box = paint('#c08a4c', { contrast: 0.06, angle: 0 }), all = [[-0.3, 0.27, 0.05], [0.12, 0.27, 0.05], [-0.09, 0.67, 0.05]].map(([x, y, z], i) => { const c = new Group(); c.position.set(x!, y!, z!); group.add(c); add(c, softBox(0.4, 0.38, 0.4, 0.02), box); for (const s of [-0.15, 0.15]) add(c, softBox(0.42, 0.045, 0.42, 0.01), wood(), 0, s, 0); add(c, softBox(0.14, 0.1, 0.01, 0.004), i === 1 ? enamel() : cream(), 0, 0, 0.205); return c; });
  add(group, softBox(1, 0.07, 0.56, 0.015), wood(), -0.02, 0.04, 0.05);
  return { group, show(p) { all.forEach((c, i) => { c.rotation.y = (1 - p) * [0.5, -0.6, 0.9][i]!; c.rotation.z = i === 2 ? (1 - p) * 0.2 : 0; }); } };
}
/** A tall lamp for the edge of the quay, with a rope round its foot. */
function quayLight(): Thing {
  const group = new Group(), hot = glass();
  add(group, turned([[0, 0], [0.17, 0], [0.15, 0.1], [0.08, 0.16], [0, 0.16]]), charcoal()); add(group, rod(0.03, 0.045, 1.1), teal(), 0, 0.68, 0); add(group, new TorusGeometry(0.12, 0.028, 8, 24), cream(), 0, 0.17, 0).rotation.x = Math.PI / 2;
  const arm = add(group, new TorusGeometry(0.16, 0.022, 8, 20, Math.PI), teal(), 0.16, 1.22, 0); arm.castShadow = true; add(group, new ConeGeometry(0.17, 0.14, 24, 1, true), enamel(), 0.32, 1.2, 0); add(group, ball(0.085, 18), hot, 0.32, 1.13, 0);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 2.4; } };
}
/** A brass bell in a wooden frame. It swings when it's right. */
function shipsBell(): Thing {
  const group = new Group(), swing = new Group();
  for (const x of [-0.32, 0.32]) { add(group, softBox(0.07, 0.95, 0.09, 0.015), wood(), x, 0.5, 0); add(group, softBox(0.1, 0.06, 0.4, 0.015), wood(), x, 0.03, 0); } add(group, softBox(0.82, 0.08, 0.11, 0.02), wood(), 0, 1, 0);
  swing.position.y = 0.95; group.add(swing); add(swing, turned([[0.24, -0.5], [0.255, -0.47], [0.17, -0.3], [0.14, -0.14], [0.09, -0.07], [0, -0.06]], 32), brass); add(swing, ball(0.05, 12), charcoal(), 0, -0.52, 0); add(swing, rod(0.01, 0.01, 0.2, 6), cream(), 0, -0.64, 0);
  return { group, moves: true, show(p, time) { swing.rotation.z = p * Math.sin(time * 3.2) * 0.38; } };
}
/** The customs shed's desk, with a barrier that lifts for whatever passes. */
function customsGate(): Thing {
  const group = new Group(), bar = new Group(), hot = glass();
  add(group, softBox(0.44, 0.78, 0.42, 0.03), cream(), -0.34, 0.39, 0); add(group, softBox(0.54, 0.06, 0.52, 0.02), enamel(), -0.34, 0.81, 0); add(group, softBox(0.28, 0.24, 0.02, 0.01), charcoal(), -0.34, 0.56, 0.21); add(group, ball(0.05, 12), hot, -0.34, 0.88, 0.1);
  bar.position.set(-0.06, 0.42, 0.18); group.add(bar); for (let i = 0; i < 5; i++) add(bar, softBox(0.15, 0.06, 0.05, 0.01), i % 2 ? cream() : enamel(), 0.075 + i * 0.15, 0, 0); add(group, softBox(0.06, 0.42, 0.06, 0.015), charcoal(), 0.66, 0.2, 0.18);
  return { group, show(p) { bar.rotation.z = p * 1.15; hot.emissiveIntensity = p * 2; } };
}
/** The ship that takes the design away. Her lamps come on and her flag goes up when she may sail. */
function steamer(): Thing {
  const group = new Group(), hull = new Group(), flag = new Group(), hot = glass(); group.add(hull);
  add(hull, softBox(1.15, 0.26, 0.42, 0.08), enamel(), -0.05, 0.15, 0); const bow = add(hull, new ConeGeometry(0.21, 0.42, 4), enamel(), 0.68, 0.17, 0); bow.rotation.z = -Math.PI / 2; bow.rotation.x = Math.PI / 4; bow.scale.set(0.9, 1, 0.9); add(hull, softBox(1.2, 0.05, 0.46, 0.02), cream(), -0.03, 0.29, 0);
  add(hull, softBox(0.52, 0.22, 0.3, 0.03), cream(), -0.22, 0.42, 0); add(hull, softBox(0.28, 0.17, 0.26, 0.03), cream(), -0.14, 0.61, 0); for (let i = 0; i < 3; i++) add(hull, ball(0.035, 10), hot, -0.38 + i * 0.16, 0.43, 0.15); add(hull, softBox(0.2, 0.08, 0.01, 0.004), hot, -0.14, 0.63, 0.135);
  add(hull, rod(0.075, 0.085, 0.34, 16), teal(), -0.36, 0.7, 0); add(hull, rod(0.08, 0.08, 0.07, 16), charcoal(), -0.36, 0.88, 0); add(hull, softBox(0.24, 0.16, 0.24, 0.015), wood(), 0.26, 0.39, 0); add(hull, rod(0.012, 0.016, 0.85, 8), brass, 0.48, 0.7, 0);
  flag.position.x = 0.48; hull.add(flag); add(flag, softBox(0.24, 0.15, 0.01, 0.004), teal(), -0.13, 0, 0);
  return { group, moves: true, glows: true, show(p, time) { flag.position.y = 0.5 + p * 0.54; hot.emissiveIntensity = p * 1.9; hull.rotation.z = p * Math.sin(time * 1.1) * 0.03; hull.position.y = p * Math.sin(time * 1.5) * 0.015; } };
}

/** A gum machine: a globe full of colours, and one in the tray when it's honest. */
function gumMachine(): Thing {
  const group = new Group(), knob = new Group(), out = add(group, ball(0.05, 12), paint('#e8a92f', { contrast: 0.03 }), 0, 0.13, 0.27), clear = new MeshStandardMaterial({ color: '#cfe6e2', transparent: true, opacity: 0.28, roughness: 0.1 });
  add(group, turned([[0, 0], [0.26, 0], [0.24, 0.07], [0.12, 0.12], [0.12, 0.2], [0.24, 0.26], [0.22, 0.56], [0.17, 0.6], [0, 0.6]], 32), enamel()); add(group, ball(0.27, 28), clear, 0, 0.82, 0); add(group, turned([[0, 0], [0.13, 0], [0.11, 0.07], [0.03, 0.09], [0.03, 0.13], [0, 0.14]], 24), enamel(), 0, 1.05, 0);
  ['#d63f2b', '#1f6d6a', '#f0dcb4', '#e8a92f', '#5c86b8'].forEach((colour, c) => { const m = paint(colour, { contrast: 0.03 }); for (let i = 0; i < 5; i++) { const n = c + i * 5, r = 0.05 + (n % 4) * 0.045; add(group, ball(0.052, 10), m, Math.sin(n * 2.4) * r, 0.66 + Math.floor(n / 9) * 0.085, Math.cos(n * 2.4) * r); } });
  knob.position.set(0, 0.42, 0.235); group.add(knob); add(knob, softBox(0.2, 0.05, 0.03, 0.01), brass, 0, 0, 0.02); add(knob, ball(0.035, 10), brass, 0, 0, 0.02); add(group, softBox(0.17, 0.02, 0.13, 0.008), brass, 0, 0.08, 0.27);
  return { group, show(p) { knob.rotation.z = p * Math.PI; out.visible = p > 0.5; } };
}

/** A telephone box, lit once the line is quiet. */
function phoneBox(): Thing {
  const group = new Group(), hot = glass();
  add(group, softBox(0.56, 0.08, 0.5, 0.015), charcoal(), 0, 0.04, 0); add(group, softBox(0.42, 1, 0.36, 0.01), hot, 0, 0.58, 0); for (const x of [-0.23, 0.23]) for (const z of [-0.2, 0.2]) add(group, softBox(0.06, 1.06, 0.06, 0.015), enamel(), x, 0.6, z);
  for (const y of [0.14, 0.38, 0.6, 0.82, 1.08]) add(group, softBox(0.5, y === 0.14 ? 0.12 : 0.03, 0.43, 0.008), enamel(), 0, y, 0); for (const x of [-0.08, 0.08]) add(group, softBox(0.02, 0.96, 0.42, 0.005), enamel(), x, 0.6, 0);
  add(group, softBox(0.56, 0.13, 0.5, 0.03), enamel(), 0, 1.18, 0); add(group, softBox(0.38, 0.07, 0.02, 0.006), cream(), 0, 1.18, 0.255); add(group, softBox(0.44, 0.07, 0.38, 0.03), enamel(), 0, 1.27, 0);
  return { group, glows: true, show(p) { hot.emissiveIntensity = p * 1.3; } };
}

const MADE: Record<ChipId, () => Thing> = { lamp: streetLamp, sign: shopSign, bakery: bakeryWindow, alarm: alarmBell, tram: tramLamp, board: noticeBoard, tickets: ticketMachine, fare: fareGate, news: newsStand, library: libraryCabinet, first: waferOnStand, watch: shopClock, roof: roofLights, bargain: bargainBin, inverter: furnace, bell: tramBell, crier: townCrier, line: linePole, market: teaStall, phone: phoneBox, signal: tramSignal, coats: coatStand, turnstile: turnstilePost, tower: clockTower, station: stationClock, adder: addingMachine, ballots: ballotBoxes, lift: liftShaft, crossroads: roadLights, post: parcelShelves, gum: gumMachine, door: hallDoor, warehouse: crates, quay: quayLight, shipbell: shipsBell, customs: customsGate, ship: steamer };
export const thingFor = (id: ChipId): Thing => MADE[id]();

/** A switch for one of a chip's inputs, thrown to the right when it says 1. */
export function lever(): { group: Group; throw(to: number): void } {
  const group = new Group(), arm = new Group();
  add(group, softBox(0.5, 0.14, 0.34, 0.03), cream(), 0, 0.07, 0);
  add(group, softBox(0.3, 0.03, 0.09, 0.01), charcoal(), 0, 0.145, 0);
  arm.position.y = 0.13;
  group.add(arm);
  add(arm, rod(0.022, 0.03, 0.32), brass, 0, 0.16, 0);
  add(arm, ball(0.065), enamel(), 0, 0.34, 0);
  return { group, throw(to) { arm.rotation.z = 0.55 - to * 1.1; } };
}

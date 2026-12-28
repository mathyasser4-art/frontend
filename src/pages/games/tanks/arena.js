/**
 * The tank battle itself: positions, bullets, hits. It knows nothing about React
 * or the network, so it can be tested and runs the same in both modes.
 *
 * Playing with others, every player decides over hits on his own tank only and
 * tells the rest. So nobody is hit by a bullet he never saw.
 */
export const WIDTH = 800;
export const HEIGHT = 600;
export const MAX_TANKS = 4;
export const TANK_COLORS = ['#3b82f6', '#ef4444', '#10b981', '#fbbf24', '#a855f7'];

const SPAWNS = [
  { x: 100, y: 100 },
  { x: 700, y: 500 },
  { x: 700, y: 100 },
  { x: 100, y: 500 },
];
const OBSTACLES = [
  { x: 250, y: 150, width: 80, height: 160 },
  { x: 450, y: 350, width: 160, height: 80 },
  { x: 150, y: 400, width: 80, height: 80 },
  { x: 550, y: 120, width: 80, height: 80 },
];

// Speeds are per frame of 1/60 second; a faster or slower screen changes nothing
const FRAME_MS = 1000 / 60;
const LONGEST_STEP = 3;
const TANK_SPEED = 2.5;
const BOT_SPEED = 1.5;
const BULLET_SPEED = 7;
const TANK_RADIUS = 20;
const HIT_DISTANCE = 22;
const WALL = 25;
const FULL_HEALTH = 100;
const DAMAGE = 25;
const DAMAGE_TO_BOTS = 35;
const SHIELD_MS = 5000;
const SPARK_FRAMES = 30;

const between = (value, min, max) => Math.max(min, Math.min(max, value));
const isBlocked = (x, y, radius) =>
  OBSTACLES.some(
    (wall) =>
      x + radius > wall.x &&
      x - radius < wall.x + wall.width &&
      y + radius > wall.y &&
      y - radius < wall.y + wall.height,
  );

/**
 * @param {object} options
 * @param {{id: string, name: string, color: string, isBot?: boolean}[]} options.tanks
 *        in the same order for everybody, so all see the same starting places
 * @param {string} options.myId
 * @param {(event: string, data: object) => void} [options.onEvent]
 *        fire {id, x, y, angle}, hurt {id}, defeated {id, by}
 */
export const createArena = ({ tanks: players, myId, onEvent = () => {}, random = Math.random }) => {
  const tanks = players.slice(0, MAX_TANKS).map((player, index) => ({
    ...player,
    ...SPAWNS[index],
    angle: index % 2 === 0 ? 0 : Math.PI,
    turret: index % 2 === 0 ? 0 : Math.PI,
    health: FULL_HEALTH,
    isDefeated: false,
    shieldMs: 0,
    wait: { move: 0, shoot: 60 + random() * 60 },
    way: { x: 0, y: 0 },
  }));
  let bullets = [];
  let sparks = [];
  const defeated = []; // ids, the first one out comes first

  const find = (id) => tanks.find((tank) => tank.id === id);
  const me = find(myId);
  const alive = () => tanks.filter((tank) => !tank.isDefeated);

  const burst = (x, y, color, count) => {
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const speed = random() * 4 + 1;
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        color,
        size: random() * 4 + 2,
        life: SPARK_FRAMES * (0.5 + random() * 0.5),
      });
    }
  };

  const move = (tank, way, speed) => {
    const length = Math.hypot(way.x, way.y);
    if (length === 0) return;
    const x = between(tank.x + (way.x / length) * speed, WALL, WIDTH - WALL);
    const y = between(tank.y + (way.y / length) * speed, WALL, HEIGHT - WALL);
    // Along a wall the tank slides instead of getting stuck
    if (!isBlocked(x, tank.y, TANK_RADIUS)) tank.x = x;
    if (!isBlocked(tank.x, y, TANK_RADIUS)) tank.y = y;
    tank.angle = Math.atan2(way.y, way.x);
  };

  const addBullet = ({ id, x, y, angle }) => {
    const owner = find(id);
    if (!owner) return;
    bullets.push({
      owner: id,
      color: owner.color,
      x,
      y,
      vx: Math.cos(angle) * BULLET_SPEED,
      vy: Math.sin(angle) * BULLET_SPEED,
    });
  };

  const fire = (tank) => {
    const shot = {
      id: tank.id,
      x: tank.x + Math.cos(tank.turret) * 26,
      y: tank.y + Math.sin(tank.turret) * 26,
      angle: tank.turret,
    };
    addBullet(shot);
    onEvent('fire', shot);
  };

  const defeat = (id, by) => {
    const tank = find(id);
    if (!tank || tank.isDefeated) return;
    tank.isDefeated = true;
    tank.health = 0;
    defeated.push(id);
    burst(tank.x, tank.y, tank.color, 30);
    onEvent('defeated', { id, by });
  };

  const hit = (tank, bullet) => {
    burst(bullet.x, bullet.y, '#fbbf24', 16);
    const isMyDecision = tank === me || tank.isBot;
    if (!isMyDecision || tank.shieldMs > 0) return;
    tank.health -= tank.isBot ? DAMAGE_TO_BOTS : DAMAGE;
    onEvent('hurt', { id: tank.id });
    if (tank.health <= 0) defeat(tank.id, bullet.owner);
  };

  const steerBot = (bot, frames) => {
    bot.wait.move -= frames;
    if (bot.wait.move <= 0) {
      bot.wait.move = 40 + random() * 60;
      const angle = random() * Math.PI * 2;
      bot.way = { x: Math.cos(angle), y: Math.sin(angle) };
    }
    move(bot, bot.way, BOT_SPEED * frames);
    if (!me || me.isDefeated) return;
    bot.turret = Math.atan2(me.y - bot.y, me.x - bot.x);
    bot.wait.shoot -= frames;
    if (bot.wait.shoot <= 0) {
      bot.wait.shoot = 80 + random() * 120;
      fire(bot);
    }
  };

  /** Other players' tanks glide to the place they reported last. */
  const followReport = (tank, frames) => {
    if (!tank.report) return;
    const part = Math.min(1, 0.3 * frames);
    tank.x += (tank.report.x - tank.x) * part;
    tank.y += (tank.report.y - tank.y) * part;
  };

  return {
    tanks,
    me,
    alive,

    /** Moves everything on. `way` is where I steer, `aim` where I point to. */
    step(ms, { way, aim }) {
      const frames = Math.min(LONGEST_STEP, ms / FRAME_MS);
      if (me && !me.isDefeated) {
        move(me, way, TANK_SPEED * frames);
        if (aim) me.turret = Math.atan2(aim.y - me.y, aim.x - me.x);
      }
      alive().forEach((tank) => {
        tank.shieldMs = Math.max(0, tank.shieldMs - ms);
        if (tank.isBot) steerBot(tank, frames);
        else if (tank !== me) followReport(tank, frames);
      });

      bullets = bullets.filter((bullet) => {
        bullet.x += bullet.vx * frames;
        bullet.y += bullet.vy * frames;
        const isOutside =
          bullet.x < 0 || bullet.x > WIDTH || bullet.y < 0 || bullet.y > HEIGHT;
        if (isOutside || isBlocked(bullet.x, bullet.y, 4)) {
          burst(bullet.x, bullet.y, bullet.color, 8);
          return false;
        }
        const target = alive().find(
          (tank) =>
            tank.id !== bullet.owner &&
            Math.hypot(bullet.x - tank.x, bullet.y - tank.y) < HIT_DISTANCE,
        );
        if (target) hit(target, bullet);
        return !target;
      });

      sparks = sparks.filter((spark) => {
        spark.x += spark.vx * frames;
        spark.y += spark.vy * frames;
        spark.life -= frames;
        return spark.life > 0;
      });
    },

    /** My own shot. */
    shoot() {
      if (me && !me.isDefeated) fire(me);
    },
    shield() {
      if (!me) return;
      me.shieldMs = SHIELD_MS;
      burst(me.x, me.y, '#38bdf8', 20);
    },

    // What the other players report
    addBullet,
    defeat,
    remoteState(id, { x, y, angle, turret, health, isShielded }) {
      const tank = find(id);
      if (!tank || tank === me || tank.isDefeated) return;
      Object.assign(tank, { report: { x, y }, angle, turret, health });
      tank.shieldMs = isShielded ? 1000 : 0;
    },
    myState: () => ({
      x: Math.round(me.x),
      y: Math.round(me.y),
      angle: Math.round(me.angle * 100) / 100,
      turret: Math.round(me.turret * 100) / 100,
      health: me.health,
      isShielded: me.shieldMs > 0,
    }),

    isOver: () => alive().length <= 1 || Boolean(me && me.isDefeated && !alive().some((t) => !t.isBot)),
    /** Who is left first, then the others, the last one out before the first one. */
    ranking: () => [...alive().map((tank) => tank.id), ...[...defeated].reverse()].map(find),

    draw(context) {
      drawArena(context, { tanks: alive(), bullets, sparks });
    },
  };
};

// --- Drawing ----------------------------------------------------------------------

const roundedBox = (context, x, y, width, height, radius) => {
  context.beginPath();
  // Older tablets do not know roundRect
  if (context.roundRect) context.roundRect(x, y, width, height, radius);
  else context.rect(x, y, width, height);
};

const drawTank = (context, tank) => {
  context.save();
  context.translate(tank.x, tank.y);
  context.lineWidth = 2;

  context.save();
  context.rotate(tank.angle);
  context.fillStyle = tank.color;
  context.strokeStyle = '#0f172a';
  roundedBox(context, -18, -14, 36, 28, 6);
  context.fill();
  context.stroke();
  context.fillStyle = '#0f172a';
  context.fillRect(-16, -16, 32, 4);
  context.fillRect(-16, 12, 32, 4);
  context.restore();

  context.save();
  context.rotate(tank.turret);
  context.fillStyle = '#0f172a';
  context.strokeStyle = '#0f172a';
  context.fillRect(0, -3, 22, 6);
  context.fillStyle = tank.color;
  context.beginPath();
  context.arc(0, 0, 10, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.restore();

  if (tank.shieldMs > 0) {
    context.strokeStyle = '#38bdf8';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(0, 0, 26, 0, Math.PI * 2);
    context.stroke();
  }

  context.fillStyle = '#ef4444';
  context.fillRect(-20, -26, 40, 5);
  context.fillStyle = '#10b981';
  context.fillRect(-20, -26, Math.max(0, tank.health / FULL_HEALTH) * 40, 5);
  context.fillStyle = '#ffffff';
  context.font = 'bold 12px Outfit, sans-serif';
  context.textAlign = 'center';
  context.fillText(tank.name, 0, -32);
  context.restore();
};

const drawArena = (context, { tanks, bullets, sparks }) => {
  context.clearRect(0, 0, WIDTH, HEIGHT);
  context.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  context.lineWidth = 1;
  context.beginPath();
  for (let x = 0; x < WIDTH; x += 40) {
    context.moveTo(x, 0);
    context.lineTo(x, HEIGHT);
  }
  for (let y = 0; y < HEIGHT; y += 40) {
    context.moveTo(0, y);
    context.lineTo(WIDTH, y);
  }
  context.stroke();

  OBSTACLES.forEach((wall) => {
    context.fillStyle = '#1e293b';
    context.strokeStyle = '#38bdf8';
    context.lineWidth = 2;
    roundedBox(context, wall.x, wall.y, wall.width, wall.height, 12);
    context.fill();
    context.stroke();
  });

  bullets.forEach((bullet) => {
    context.fillStyle = bullet.color;
    context.beginPath();
    context.arc(bullet.x, bullet.y, 5, 0, Math.PI * 2);
    context.fill();
  });
  sparks.forEach((spark) => {
    context.fillStyle = spark.color;
    context.globalAlpha = Math.max(0, Math.min(1, spark.life / SPARK_FRAMES));
    context.beginPath();
    context.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
    context.fill();
  });
  context.globalAlpha = 1;

  tanks.forEach((tank) => drawTank(context, tank));
};

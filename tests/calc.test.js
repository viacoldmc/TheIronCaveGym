/* Pruebas de la lógica de cálculo y de la integridad de los datos.
 * Ejecutar:  node tests/calc.test.js   (sin dependencias) */
'use strict';
const assert = require('assert');
const path = require('path');
const calc = require(path.join(__dirname, '..', 'js', 'calc.js'));

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { console.error('  FAIL ' + name + '\n       ' + e.message); process.exitCode = 1; }
}
const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, (msg || '') + ' esperado ~' + b + ', recibido ' + a);

/* ---------- Calendario y racha ---------- */
console.log('Racha');
// Semana de referencia: lunes 2026-12-07 ... domingo 2026-12-13, y lunes 2026-12-14
const base = (over) => Object.assign({ start: '2026-12-07', days: [], excludedWeekdays: [], excludedDates: [] }, over);

test('Regla 1: un día excluido no cuenta ni interrumpe (domingo excluido)', () => {
  const cfg = base({ excludedWeekdays: [0], days: ['2026-12-11', '2026-12-12', '2026-12-14'], start: '2026-12-11' });
  const s = calc.computeStreaks(cfg, '2026-12-14');
  assert.strictEqual(s.current, 3);
  assert.strictEqual(s.total, 3);
});

test('Regla 1: sin excluir, el mismo domingo vacío sí interrumpe', () => {
  const cfg = base({ days: ['2026-12-11', '2026-12-12', '2026-12-14'], start: '2026-12-11' });
  const s = calc.computeStreaks(cfg, '2026-12-14');
  assert.strictEqual(s.current, 1);
  assert.strictEqual(s.best, 2);
});

test('Regla 1: asistencia marcada en un día excluido no cuenta', () => {
  const cfg = base({ excludedWeekdays: [0], days: ['2026-12-13'], start: '2026-12-13' });
  const s = calc.computeStreaks(cfg, '2026-12-13');
  assert.strictEqual(s.total, 0);
  assert.strictEqual(s.current, 0);
});

test('Regla 2: un día programado sin asistencia interrumpe cuando termina', () => {
  const cfg = base({ days: ['2026-12-07', '2026-12-09'] });
  const s = calc.computeStreaks(cfg, '2026-12-09');
  assert.strictEqual(s.current, 1);
  assert.strictEqual(s.best, 1);
  assert.strictEqual(s.total, 2);
});

test('Regla 3: hoy sin asistencia todavía no interrumpe la racha', () => {
  const cfg = base({ days: ['2026-12-07', '2026-12-08'] });
  const s = calc.computeStreaks(cfg, '2026-12-09');
  assert.strictEqual(s.current, 2);
});

test('Regla 3: hoy con asistencia suma a la racha', () => {
  const cfg = base({ days: ['2026-12-07', '2026-12-08', '2026-12-09'] });
  assert.strictEqual(calc.computeStreaks(cfg, '2026-12-09').current, 3);
});

test('Regla 3: ayer sin asistencia sí interrumpe aunque hoy esté pendiente', () => {
  const cfg = base({ days: ['2026-12-07'] });
  assert.strictEqual(calc.computeStreaks(cfg, '2026-12-09').current, 0);
});

test('Regla 4: la asistencia anterior a la fecha de inicio no se cuenta', () => {
  const cfg = base({ start: '2026-12-09', days: ['2026-12-07', '2026-12-08', '2026-12-09'] });
  const s = calc.computeStreaks(cfg, '2026-12-09');
  assert.strictEqual(s.total, 1);
  assert.strictEqual(s.current, 1);
});

test('Regla 4: los días anteriores al inicio no cuentan como faltas', () => {
  const cfg = base({ start: '2026-12-09', days: ['2026-12-09', '2026-12-10'] });
  const s = calc.computeStreaks(cfg, '2026-12-10');
  assert.strictEqual(s.current, 2);
  assert.strictEqual(s.best, 2);
});

test('Regla 4: si el inicio es futuro, no hay seguimiento todavía', () => {
  const s = calc.computeStreaks(base({ start: '2026-12-20' }), '2026-12-10');
  assert.deepStrictEqual([s.current, s.best, s.total, s.started], [0, 0, 0, false]);
});

test('Regla 5: excluir una fecha concreta recalcula y repara la racha', () => {
  const days = ['2026-12-07', '2026-12-09'];
  const sin = calc.computeStreaks(base({ days }), '2026-12-09');
  const con = calc.computeStreaks(base({ days, excludedDates: ['2026-12-08'] }), '2026-12-09');
  assert.strictEqual(sin.current, 1);
  assert.strictEqual(con.current, 2);
});

test('Regla 5: excluir fines de semana repara una racha de lunes a lunes', () => {
  const days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-14'];
  assert.strictEqual(calc.computeStreaks(base({ days }), '2026-12-14').current, 1);
  assert.strictEqual(calc.computeStreaks(base({ days, excludedWeekdays: [0, 6] }), '2026-12-14').current, 6);
});

test('La mejor racha se conserva aunque la actual se rompa', () => {
  const days = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-11'];
  const s = calc.computeStreaks(base({ days }), '2026-12-11');
  assert.strictEqual(s.best, 3);
  assert.strictEqual(s.current, 1);
});

test('Estado de cada día', () => {
  const cfg = base({ days: ['2026-12-07'], excludedWeekdays: [0], excludedDates: ['2026-12-09'] });
  const st = (d) => calc.dayStatus(d, cfg, '2026-12-10');
  assert.strictEqual(st('2026-12-06'), 'before-start');
  assert.strictEqual(st('2026-12-07'), 'attended');
  assert.strictEqual(st('2026-12-08'), 'missed');
  assert.strictEqual(st('2026-12-09'), 'excluded');
  assert.strictEqual(st('2026-12-10'), 'pending');
  assert.strictEqual(st('2026-12-11'), 'future');
  assert.strictEqual(st('2026-12-13'), 'excluded');
});

test('Fechas: parseo, suma de días y rangos', () => {
  assert.strictEqual(calc.parseISO('2026-02-30'), null);
  assert.strictEqual(calc.addDays('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(calc.weekdayOf('2026-12-17'), 4); // jueves
  assert.deepStrictEqual(calc.groupRanges(['2026-12-24', '2026-12-25', '2026-12-26', '2026-12-30']).map(r => r.count), [3, 1]);
  assert.strictEqual(calc.expandRange('2026-12-24', '2026-12-26').length, 3);
  assert.strictEqual(calc.expandRange('2026-12-26', '2026-12-24').length, 0);
});

/* ---------- Macros ---------- */
console.log('Calorías y macros');
const man = { age: 30, sex: 'm', heightCm: 180, weightKg: 80, activity: 'moderate', goal: 'maintain' };

test('Mifflin-St Jeor: hombre 30 años, 180 cm, 80 kg', () => {
  const r = calc.estimateMacros(man);
  assert.strictEqual(r.bmr, 1780); // 800 + 1125 - 150 + 5
  assert.strictEqual(r.tdee, Math.round(1780 * 1.55));
  assert.strictEqual(r.kcal, 2760);
});

test('Los macros suman las calorías (con tolerancia de redondeo)', () => {
  ['maintain', 'lose', 'gain'].forEach((goal) => {
    const r = calc.estimateMacros(Object.assign({}, man, { goal }));
    const sum = r.protein * 4 + r.carbs * 4 + r.fat * 9;
    near(sum, r.kcal, 25, goal);
  });
});

test('Perder resta 20 % y ganar suma 10 %', () => {
  const m = calc.estimateMacros(man).tdee;
  near(calc.estimateMacros(Object.assign({}, man, { goal: 'lose' })).kcal, m * 0.8, 6);
  near(calc.estimateMacros(Object.assign({}, man, { goal: 'gain' })).kcal, m * 1.1, 6);
});

test('Mujer usa la constante -161 y la opción neutra -78', () => {
  const f = calc.estimateMacros(Object.assign({}, man, { sex: 'f' }));
  const x = calc.estimateMacros(Object.assign({}, man, { sex: 'x' }));
  assert.strictEqual(f.bmr, 1614);
  assert.strictEqual(x.bmr, 1697);
});

test('Aplica un mínimo de 1200 kcal y lo avisa', () => {
  const r = calc.estimateMacros({ age: 70, sex: 'f', heightCm: 145, weightKg: 40, activity: 'sedentary', goal: 'lose' });
  assert.ok(r.kcal >= 1200);
  assert.ok(r.notes.some((n) => n.startsWith('floor')));
});

test('Perder nunca baja del metabolismo basal', () => {
  const r = calc.estimateMacros({ age: 25, sex: 'm', heightCm: 175, weightKg: 70, activity: 'sedentary', goal: 'lose' });
  assert.ok(r.kcal >= r.bmr - 5);
});

test('Carbohidratos nunca son negativos y proteína respeta el tope', () => {
  const r = calc.estimateMacros({ age: 40, sex: 'm', heightCm: 170, weightKg: 250, activity: 'sedentary', goal: 'lose' });
  assert.ok(r.carbs >= 0);
  assert.ok(r.share.protein <= 36);
});

test('Valida rangos y obligatorios', () => {
  assert.ok(calc.estimateMacros(Object.assign({}, man, { age: 17 })).errors.age);
  assert.ok(calc.estimateMacros(Object.assign({}, man, { age: 30.5 })).errors.age);
  assert.ok(calc.estimateMacros(Object.assign({}, man, { heightCm: 20 })).errors.height);
  assert.ok(calc.estimateMacros(Object.assign({}, man, { weightKg: NaN })).errors.weight);
  assert.ok(calc.estimateMacros(Object.assign({}, man, { weightKg: 1000 })).errors.weight);
  assert.ok(calc.estimateMacros(Object.assign({}, man, { sex: '' })).errors.sex);
});

test('Tope superior de 6000 kcal', () => {
  const r = calc.estimateMacros({ age: 20, sex: 'm', heightCm: 220, weightKg: 250, activity: 'extreme', goal: 'gain' });
  assert.ok(r.kcal <= 6000);
});

/* ---------- IMC ---------- */
console.log('IMC');
test('IMC 70 kg y 175 cm = 22,9 (normal)', () => {
  const r = calc.computeBmi({ age: 30, heightCm: 175, weightKg: 70 });
  assert.strictEqual(r.value, 22.9);
  assert.strictEqual(r.category.id, 'normal');
});

test('Límites de categorías de adultos', () => {
  const at = (w) => calc.computeBmi({ age: 30, heightCm: 100 * 1.0 + 70, weightKg: w });
  const cat = (bmiVal) => calc.computeBmi({ age: 30, heightCm: 200, weightKg: bmiVal * 4 }).category.id;
  assert.strictEqual(cat(18.4), 'under');
  assert.strictEqual(cat(18.5), 'normal');
  assert.strictEqual(cat(24.9), 'normal');
  assert.strictEqual(cat(25), 'over');
  assert.strictEqual(cat(30), 'ob1');
  assert.strictEqual(cat(35), 'ob2');
  assert.strictEqual(cat(40), 'ob3');
  assert.ok(at(70));
});

test('Menores de 18 no reciben clasificación de adultos', () => {
  const r = calc.computeBmi({ age: 15, heightCm: 165, weightKg: 55 });
  assert.strictEqual(r.adult, false);
  assert.strictEqual(r.category, null);
  assert.ok(r.value > 0);
});

test('Valida datos del IMC', () => {
  assert.ok(calc.computeBmi({ age: '', heightCm: 170, weightKg: 70 }).errors.age);
  assert.ok(calc.computeBmi({ age: 30, heightCm: 20, weightKg: 70 }).errors.height);
});

/* ---------- 1RM ---------- */
console.log('1RM');
test('Epley: 100 kg x 5 = 116,7 kg', () => {
  near(calc.estimateOneRm({ weightKg: 100, reps: 5 }).oneRmKg, 116.667, 0.01);
});
test('Una repetición es el peso levantado', () => {
  assert.strictEqual(calc.estimateOneRm({ weightKg: 140, reps: 1 }).oneRmKg, 140);
});
test('Tabla de porcentajes y repeticiones orientativas', () => {
  const t = calc.estimateOneRm({ weightKg: 100, reps: 5 }).table;
  assert.strictEqual(t[0].percent, 100);
  assert.strictEqual(t[0].reps, 1);
  near(t[4].kg, 116.667 * 0.8, 0.01);
  assert.strictEqual(t[t.length - 1].percent, 50);
});
test('La precisión baja con más repeticiones y se valida el rango', () => {
  assert.strictEqual(calc.estimateOneRm({ weightKg: 50, reps: 3 }).precision, 'high');
  assert.strictEqual(calc.estimateOneRm({ weightKg: 50, reps: 8 }).precision, 'medium');
  assert.strictEqual(calc.estimateOneRm({ weightKg: 50, reps: 15 }).precision, 'low');
  assert.ok(calc.estimateOneRm({ weightKg: 50, reps: 0 }).errors.reps);
  assert.ok(calc.estimateOneRm({ weightKg: 50, reps: 31 }).errors.reps);
  assert.ok(calc.estimateOneRm({ weightKg: 0, reps: 5 }).errors.weight);
  assert.ok(calc.estimateOneRm({ weightKg: 50, reps: 2.5 }).errors.reps);
});

/* ---------- Integridad de los datos ---------- */
console.log('Datos');
global.window = {};
['gym', 'schedule', 'plans', 'zones'].forEach((f) => {
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'js', 'data', f + '.js'), 'utf8');
  new Function('window', src)(global.window);
});
const IC = global.window.IC;
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

test('Las clases no se empalman en la misma sala y caen dentro del horario de apertura', () => {
  const byDay = {};
  IC.data.schedule.classes.forEach((c) => c.sessions.forEach((s) => s.days.forEach((d) => s.times.forEach((t) => {
    (byDay[d] = byDay[d] || []).push({ name: c.name, start: toMin(t), end: toMin(t) + c.minutes });
  }))));
  Object.keys(byDay).forEach((d) => {
    const list = byDay[d].sort((a, b) => a.start - b.start);
    for (let i = 1; i < list.length; i++) assert.ok(list[i].start >= list[i - 1].end, 'Empalme el día ' + d + ': ' + list[i - 1].name + ' y ' + list[i].name);
    const h = IC.data.gym.hours.find((x) => x.days.includes(Number(d)));
    list.forEach((c) => {
      assert.ok(c.start >= toMin(h.open), c.name + ' empieza antes de abrir el día ' + d);
      assert.ok(c.end <= toMin(h.close), c.name + ' termina después de cerrar el día ' + d);
    });
  });
});

test('Cada zona tiene piso válido, número único por piso, forma y etiqueta dentro del lienzo', () => {
  const { zones, floors, canvas } = IC.data.zones;
  const ids = new Set();
  zones.forEach((z) => {
    assert.ok(!ids.has(z.id), 'id repetido ' + z.id); ids.add(z.id);
    assert.ok(floors.some((f) => f.id === z.floor), 'piso inválido en ' + z.id);
    assert.ok(z.shape.length >= 3);
    z.shape.concat([z.label]).forEach(([x, y]) => assert.ok(x >= 0 && x <= canvas.w && y >= 0 && y <= canvas.h, 'fuera del lienzo: ' + z.id));
    if (z.goto) assert.ok(zones.some((o) => o.id === z.goto.zone && o.floor === z.goto.floor), 'destino inválido en ' + z.id);
  });
  floors.forEach((f) => {
    const nums = zones.filter((z) => z.floor === f.id).map((z) => z.num).sort((a, b) => a - b);
    nums.forEach((n, i) => assert.strictEqual(n, i + 1, 'numeración con huecos en ' + f.id));
  });
  assert.ok(zones.some((z) => z.kind === 'classroom' && z.id === IC.data.schedule.roomZoneId));
});

test('Los planes cubren todas las filas de la comparación', () => {
  const { plans, groups } = IC.data.plans;
  groups.forEach((g) => g.rows.forEach((r) => plans.forEach((p) => assert.ok(p.id in r.values, r.label + ' sin valor para ' + p.id))));
});

test('Cada plan tiene frase y tres puntos para su tarjeta, sin guiones largos', () => {
  IC.data.plans.plans.forEach((p) => {
    assert.ok(typeof p.tagline === 'string' && p.tagline.length > 10, p.id + ' sin frase');
    assert.strictEqual(p.points.length, 3, p.id + ' debe tener tres puntos');
    [p.tagline].concat(p.points).forEach((t) => assert.ok(!/[\u2013\u2014]/.test(t), p.id + ': guion largo en "' + t + '"'));
  });
});

test('Cada día de la cartelera tiene su nombre largo y corto, y todas las sesiones caen en un día listado', () => {
  const S = IC.data.schedule, keys = S.days.map((d) => d.key).sort().join();
  assert.strictEqual(keys, '0,1,2,3,4,5,6');
  S.classes.forEach((c) => c.sessions.forEach((s) => s.days.forEach((d) => assert.ok(S.days.some((x) => x.key === d), c.id + ' usa el día ' + d))));
});

console.log('\n' + passed + ' pruebas pasaron' + (process.exitCode ? ', con fallos.' : '.'));

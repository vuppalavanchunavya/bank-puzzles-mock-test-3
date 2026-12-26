// Brute-force checker for Mock Test 3. Every clue of every puzzle is coded below.
// Each puzzle must have exactly ONE arrangement; the key and the diagrams in index.html must match it.
// Run: node tools/verify.js
'use strict';
const fs = require('fs'), path = require('path');

let failures = 0;
const ANS = {}, DIAG = {};
const bad = m => { failures++; console.log('  BAD ' + m); };
const range = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const mod = (x, n) => ((x % n) + n) % n;
const C = (v, f) => ({ v: Array.isArray(v) ? v : v.split(' '), f });

function solve(vars, constraints, groups) {
  const order = vars.map(v => v[0]), dom = Object.fromEntries(vars), byLast = {}, groupOf = {};
  for (const c of constraints) {
    const last = Math.max(...c.v.map(n => { const i = order.indexOf(n); if (i < 0) throw new Error('unknown var ' + n); return i; }));
    (byLast[last] = byLast[last] || []).push(c);
  }
  for (const g of groups) for (const n of g) groupOf[n] = g;
  const sols = [], a = {};
  (function rec(i) {
    if (sols.length > 5) return;
    if (i === order.length) { sols.push({ ...a }); return; }
    const n = order[i], g = groupOf[n];
    for (const val of dom[n]) {
      if (g && g.some(m => m !== n && m in a && a[m] === val)) continue;
      a[n] = val;
      if ((byLast[i] || []).every(c => c.f(a))) rec(i + 1);
      delete a[n];
    }
  })(0);
  return sols;
}
// Solve, demand one solution, and report any clue that is not needed.
function unique(id, name, vars, cons, groups) {
  const s = solve(vars, cons, groups);
  const spare = cons.map((_, i) => i).filter(i => solve(vars, cons.filter((_, j) => j !== i), groups).length === 1).map(i => i + 1);
  console.log(`\nP${id} ${name}: ${s.length} solution(s)${spare.length ? '  [clues not strictly needed: ' + spare + ']' : ''}`);
  if (s.length !== 1) { bad('not unique'); console.log(s.slice(0, 3)); process.exit(1); }
  return s[0];
}
// value answer
const val = (p, k, text) => { ANS[`${p}.${k}`] = { text: String(text) }; };
// "which option is true" answer: every option is evaluated, exactly one must hold
const pick = (p, k, o) => {
  const t = Object.keys(o).filter(x => o[x]);
  if (t.length !== 1) bad(`P${p} Q${k}: ${t.length} options hold: ${t}`);
  ANS[`${p}.${k}`] = { text: t[0], all: Object.keys(o) };
};
// "odd one out": exactly one option lacks the property
const odd = (p, k, o) => pick(p, k, Object.fromEntries(Object.entries(o).map(([x, y]) => [x, !y])));
const W = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
const ORD = ['', 'Immediate', 'Second', 'Third', 'Fourth'];
const stm = (a, b, c) => ({ '110': 'Only I and II', '011': 'Only II and III', '101': 'Only I and III', '111': 'All I, II and III', '100': 'Only I', '010': 'Only II', '001': 'Only III' }[[a, b, c].map(Number).join('')]);
const doms = (P, d) => [...P].map(n => [n, d]);
const who = (s, P, v) => [...P].find(n => s[n] === v);

// ===== 1. Linear, 8 persons, north =====
{
  const P = 'ABCDEFGH';
  const s = unique(1, 'linear north', doms(P, range(1, 8)), [
    C('A B', a => Math.abs(a.A - a.B) === 4),
    C('C B', a => a.C === a.B - 2),
    C('A G', a => a.A - 1 === 8 - a.G),
    C('F D', a => a.F === a.D + 3),
    C('E', a => a.E === 1 || a.E === 8),
    C('E C', a => a.E > a.C),
  ], [[...P]]);
  const at = x => who(s, P, x);
  DIAG[1] = range(1, 8).map(x => [at(x), 'N']);
  val(1, 1, at(s.H + 3));
  val(1, 2, W[Math.abs(s.D - s.G) - 1]);
  odd(1, 3, Object.fromEntries(['A – C', 'H – F', 'D – A', 'C – B', 'F – B'].map(t => [t, s[t[4]] - s[t[0]] === 2])));
  pick(1, 4, { 'C sits fourth from the right end of the row': 9 - s.C === 4, 'Only two persons sit to the right of C': 8 - s.C === 2,
    'C sits to the immediate left of F': s.C === s.F - 1, 'C is an immediate neighbour of A': Math.abs(s.C - s.A) === 1, 'Only two persons sit between C and D': Math.abs(s.C - s.D) === 3 });
  const t = { ...s, G: s.H, H: s.G }; val(1, 5, who(t, P, t.H + 1));
}
// ===== 8. Linear PO, 8 persons, N/S + city =====
{
  const P = 'PQRSTUVW', D = range(1, 8).map(i => 'd' + i), CT = ['Delhi', 'Agra', 'Surat', 'Kochi', 'Patna', 'Indore', 'Goa', 'Pune'];
  const f = (a, p) => a['d' + p], R = (a, p, k) => p + (f(a, p) === 'N' ? k : -k), L = (a, p, k) => R(a, p, -k);
  const s = unique(8, 'linear N/S + city', [...D.map(d => [d, ['N', 'S']]), ...['V', 'W', 'P', 'Q', 'R', 'U', 'S', 'T'].map(n => [n, range(1, 8)]), ...CT.map(c => [c, range(1, 8)])], [
    C('V', a => a.V === 2 || a.V === 7),
    C([...D, 'V', 'W'], a => a.W === R(a, a.V, 3)),
    C([...D, 'W', 'P', 'Delhi'], a => a.Delhi === a.P && Math.abs(a.W - a.P) === 1),
    C([...D, 'W'], a => a.W > 1 && a.W < 8 && f(a, a.W - 1) === f(a, a.W + 1) && f(a, a.W + 1) !== f(a, a.W)),
    C([...D, 'P', 'Q'], a => f(a, a.P) === 'N' && a.Q === R(a, a.P, 3) && a.P === R(a, a.Q, 3)),
    C([...D, 'P', 'R'], a => a.P === L(a, a.R, 2)),
    C('U Q', a => Math.abs(a.U - a.Q) === 4),
    C([...D, 'S', 'T'], a => a.T === R(a, a.S, 3)),
    C('d1 d8', a => a.d1 !== a.d8),
    C([...D, 'Agra', 'Surat'], a => a.Agra === R(a, a.Surat, 2)),
    C([...D, 'Patna', 'Kochi'], a => (a.Patna === 1 || a.Patna === 8) && a.Patna === R(a, a.Kochi, 3)),
    C('Goa Pune', a => Math.abs(a.Goa - a.Pune) === 1),
    C([...D, 'Pune'], a => f(a, a.Pune) === 'N'),
    C('Indore', a => a.Indore !== 1 && a.Indore !== 8),
  ], [[...P], CT]);
  const at = x => who(s, P, x), city = x => CT.find(c => s[c] === x);
  DIAG[8] = range(1, 8).map(x => [at(x), f(s, x), city(x)]);
  val(8, 1, at(s.Kochi));
  val(8, 2, W[f(s, s.W) === 'N' ? 8 - s.W : s.W - 1]);
  val(8, 3, at(L(s, s.Surat, 2)));
  val(8, 4, stm(s.V === s.Indore, f(s, s.U) === f(s, s.T), s.Goa === R(s, s.S, 4)));
  odd(8, 5, Object.fromEntries([...'RWQVU'].map(n => [n, f(s, s[n]) === 'S'])));
}
// ===== 2. Circular, 8 facing centre: left = clockwise = + =====
{
  const P = 'ABCDEFGH', N = 8, m = x => mod(x, N);
  const s = unique(2, 'circular centre', [...P].map(n => [n, n === 'A' ? [0] : range(1, 7)]), [
    C('A E', a => m(a.E - a.A) === 4),
    C('C A', a => a.C === m(a.A + 2)),
    C('B C', a => a.B === m(a.C + 3)),
    C('D A', a => [1, 7].includes(m(a.D - a.A))),
    C('G H', a => [3, 5].includes(m(a.G - a.H))),
    C('F H', a => a.F === m(a.H - 2)),
  ], [[...P]]);
  const at = x => who(s, P, m(x));
  DIAG[2] = range(0, 7).map(x => [at(x), 'c']);
  val(2, 1, at(s.F + 4));
  val(2, 2, at(s.H - 3));
  val(2, 3, W[m(s.F - s.G) - 1]);
  val(2, 4, `${ORD[m(s.E - s.C)]} to the left`);
  odd(2, 5, Object.fromEntries(['A – F', 'C – H', 'E – B', 'G – D', 'H – B'].map(t => [t, m(s[t[4]] - s[t[0]]) === 1])));
}
// ===== 9. Circular PO, 4 inside / 4 outside =====
const face = (a, x) => a['d' + x];
const ring = N => ({ R: (a, p, k) => mod(p + (face(a, p) === 'c' ? -k : k), N), L: (a, p, k) => mod(p + (face(a, p) === 'c' ? k : -k), N) });
{
  const P = 'PQRSTUVW', D = range(0, 7).map(i => 'd' + i), { R, L } = ring(8), m = x => mod(x, 8);
  const same = (x, y) => a => face(a, a[x]) === face(a, a[y]);
  const s = unique(9, 'circular in/out', [...D.map(d => [d, ['c', 'o']]), ...[...'TQWRVPSU'].map(n => [n, n === 'T' ? [1] : range(0, 7)])], [
    C([...D, 'T', 'Q'], a => a.Q === R(a, a.T, 3)),
    C([...D, 'W', 'Q'], a => a.W === R(a, a.Q, 1)),
    C([...D, 'W', 'Q'], a => !same('W', 'Q')(a)),
    C([...D, 'W', 'T'], same('W', 'T')),
    C([...D, 'R', 'Q'], a => a.R === R(a, a.Q, 2)),
    C([...D, 'R'], a => face(a, a.R) === 'c'),
    C([...D, 'R', 'T'], a => !same('R', 'T')(a)),
    C([...D, 'P', 'V'], a => a.P === R(a, a.V, 3)),
    C('S P', a => ![1, 7].includes(m(a.S - a.P))),
    C([...D, 'V', 'S'], same('V', 'S')),
    C([...D, 'P', 'Q'], same('P', 'Q')),
    C(D, a => D.filter(d => a[d] === 'c').length === 4),
  ], [[...P]]);
  const at = x => who(s, P, m(x));
  DIAG[9] = range(0, 7).map(x => [at(x), face(s, x)]);
  val(9, 1, at(s.T + 4));
  val(9, 2, at(L(s, s.S, 2)));
  let k = 1; while (at(R(s, s.U, k)) !== 'R') k++; val(9, 3, W[k - 1]);
  pick(9, 4, Object.fromEntries(['T, W, V and S', 'P, R, Q and U', 'T, W, U and S', 'T, V, Q and S', 'R, W, V and S'].map(t => [t, t.match(/[P-W]/g).every(n => face(s, s[n]) === 'o')])));
  val(9, 5, stm(s.P === R(s, s.T, 1), s.S === R(s, s.V, 1), s.W === L(s, s.S, 3)));
}
// ===== 3 and 10. Square: even seats = corners (face centre), odd seats = middles (face outside) =====
const SQ = Object.fromEntries(range(0, 7).map(i => ['d' + i, i % 2 ? 'o' : 'c']));
{
  const P = 'ABCDEFGH', r = ring(8), R = (p, k) => r.R(SQ, p, k), L = (p, k) => r.L(SQ, p, k), m = x => mod(x, 8);
  const s = unique(3, 'square', [...P].map(n => [n, n === 'A' ? [1, 3].slice(1) : range(0, 7)]), [ // A at a middle seat (rotations are equal)
    C('A C', a => a.C === R(a.A, 1)),
    C('F C', a => a.F === L(a.C, 2)),
    C('B F', a => a.B === L(a.F, 3)),
    C('H G', a => a.H === L(a.G, 3)),
    C('D E', a => a.D === R(a.E, 1)),
    C('D F', a => [1, 7].includes(m(a.D - a.F))),
    C('H D', a => a.H % 2 === a.D % 2),
  ], [[...P]]);
  const at = x => who(s, P, m(x));
  DIAG[3] = range(0, 7).map(x => [at(x), SQ['d' + x]]);
  val(3, 1, at(s.E + 4));
  val(3, 2, at(R(s.B, 2)));
  let k = 1; while (at(R(s.D, k)) !== 'G') k++; val(3, 3, W[k - 1]);
  pick(3, 4, { 'H sits to the immediate right of F': s.H === R(s.F, 1), 'G faces outside': s.G % 2 === 1, 'C sits second to the right of G': s.C === R(s.G, 2),
    'B sits opposite D': m(s.B - s.D) === 4, 'A sits opposite H': m(s.A - s.H) === 4 });
  odd(3, 5, Object.fromEntries([...'EGCFH'].map(n => [n, s[n] % 2 === 0])));
}
{
  const P = 'PQRSTUVW', B = ['SBI', 'PNB', 'UCO', 'BOI', 'BOB', 'IOB', 'Canara', 'Union'];
  const r = ring(8), R = (p, k) => r.R(SQ, p, k), L = (p, k) => r.L(SQ, p, k), m = x => mod(x, 8);
  const s = unique(10, 'square + bank', [['SBI', [1]], ...[...'PQTWSURV'].map(n => [n, range(0, 7)]), ...B.slice(1).map(b => [b, range(0, 7)])], [
    C('SBI P', a => a.P === R(a.SBI, 1)),
    C('P Q', a => [3, 5].includes(m(a.P - a.Q))),
    C('Canara Q', a => a.Canara === R(a.Q, 1)),
    C('T Q', a => a.T === L(a.Q, 2)),
    C('T BOI', a => a.T === a.BOI),
    C('W T Q', a => [1, 7].includes(m(a.W - a.T)) && [1, 7].includes(m(a.W - a.Q))),
    C('W BOB', a => a.W === a.BOB),
    C('S W', a => m(a.S - a.W) === 4),
    C('U S', a => a.U === R(a.S, 2)),
    C('R SBI', a => a.R !== a.SBI),
    C('UCO Union', a => a.UCO === R(a.Union, 3)),
    C('PNB', a => a.PNB % 2 === 0),
    C('Union', a => a.Union % 2 === 1),
    C('Q Union', a => a.Q !== a.Union),
  ], [[...P], B]);
  const FULL = { SBI: 'SBI', PNB: 'PNB', UCO: 'UCO Bank', BOI: 'BOI', BOB: 'BOB', IOB: 'IOB', Canara: 'Canara Bank', Union: 'Union Bank' };
  const at = x => who(s, P, m(x)), bank = x => FULL[B.find(b => s[b] === m(x))];
  DIAG[10] = range(0, 7).map(x => [at(x), SQ['d' + x], bank(x).replace(' Bank', '')]);
  val(10, 1, at(s.PNB));
  val(10, 2, s.T === R(s.V, 2) ? 'Second to the right' : '?');
  val(10, 3, bank(L(s.U, 3)));
  pick(10, 4, Object.fromEntries(['R – Union Bank – Middle of a side', 'Q – Canara Bank – Middle of a side', 'P – PNB – Corner', 'T – BOI – Corner', 'V – UCO Bank – Middle of a side']
    .map(t => { const [n, b, w] = t.split(' – '); return [t, bank(s[n]) === b && (s[n] % 2 === 0) === (w === 'Corner')]; })));
  let k = 1; while (R(s.UCO, k) !== s.IOB) k++; val(10, 5, W[k - 1]);
}
// ===== 4. Rectangle 3+1+3+1, all face centre. Seats clockwise: 0-2 top, 3 right short, 4-6 bottom (right to left), 7 left short =====
{
  const P = 'ABCDEFGH', m = x => mod(x, 8), OPP = { 0: 6, 1: 5, 2: 4, 3: 7, 4: 2, 5: 1, 6: 0, 7: 3 };
  const s = unique(4, 'rectangle 8', [...'EBGAHDFC'].map(n => [n, n === 'E' ? [3] : range(0, 7)]), [ // E on a shorter side (180-degree turn is equal)
    C('B E', a => a.B === m(a.E + 2)),
    C('G B', a => OPP[a.G] === a.B),
    C('A B', a => a.A === m(a.B - 3)),
    C('H A', a => OPP[a.H] === a.A),
    C('D F', a => a.D === m(a.F - 1)),
    C('C G', a => [1, 7].includes(m(a.C - a.G))),
  ], [[...P]]);
  const at = x => who(s, P, m(x));
  DIAG[4] = range(0, 7).map(x => [at(x), 'c']);
  val(4, 1, at(OPP[s.D]));
  val(4, 2, at(s.A + 3));
  const side = x => x < 3 ? 't' : x > 3 && x < 7 ? 'b' : null;
  pick(4, 3, Object.fromEntries(['H, B and D', 'C, G and E', 'A, H and B', 'F, C and G', 'B, D and F'].map(t => { const z = t.match(/\b[A-H]\b/g).map(n => side(s[n])); return [t, !!z[0] && z.length === 3 && z.every(q => q === z[0])]; })));
  val(4, 4, W[m(s.C - s.H) - 1]);
  val(4, 5, `${ORD[m(s.F - s.B)]} to the left`);
}
// ===== 11. Rectangle 4+1+4+1, mixed. Seats clockwise: 0-3 top, 4 right short, 5-8 bottom (right to left), 9 left short =====
{
  const P = 'ABCDEFGHJK', D = range(0, 9).map(i => 'd' + i), { R, L } = ring(10), OPP = { 0: 8, 1: 7, 2: 6, 3: 5, 4: 9, 5: 3, 6: 2, 7: 1, 8: 0, 9: 4 };
  const fc = (a, n) => face(a, a[n]);
  const s = unique(11, 'rectangle 10', [...D.map(d => [d, ['c', 'o']]), ...[...'HEBAJCDFKG'].map(n => [n, n === 'H' ? [4] : n === 'E' ? [9] : range(0, 9)])], [ // H, E on the shorter sides
    C([...D, 'H'], a => fc(a, 'H') === 'c'),
    C([...D, 'H', 'E'], a => fc(a, 'H') === fc(a, 'E')),
    C([...D, 'B', 'H'], a => a.B === L(a, a.H, 1)),
    C([...D, 'A', 'B'], a => a.A === L(a, a.B, 3)),
    C('J A', a => OPP[a.J] === a.A),
    C([...D, 'J', 'A'], a => fc(a, 'J') === fc(a, 'A')),
    C([...D, 'C', 'J'], a => a.C === L(a, a.J, 1)),
    C([...D, 'D', 'C'], a => a.D === R(a, a.C, 3)),
    C([...D, 'E', 'D'], a => a.E === L(a, a.D, 1)),
    C([...D, 'K', 'F'], a => a.K === L(a, a.F, 2)),
    C([...D, 'F', 'D'], a => fc(a, 'F') === fc(a, 'D')),
    C([...D, 'K', 'D'], a => fc(a, 'K') !== fc(a, 'D')),
    C(D, a => D.filter(d => a[d] === 'c').length === 5),
  ], [[...P]]);
  const at = x => who(s, P, mod(x, 10));
  DIAG[11] = range(0, 9).map(x => [at(x), face(s, x)]);
  val(11, 1, at(OPP[s.F]));
  val(11, 2, W[(s.D < 4 ? [0, 1, 2, 3] : [5, 6, 7, 8]).filter(x => face(s, x) === 'o').length]);
  val(11, 3, at(R(s, s.G, 2)));
  val(11, 4, stm(OPP[s.K] === s.C, fc(s, 'G') === fc(s, 'J'), s.E === R(s, s.G, 1)));
  val(11, 5, s.H === L(s, s.C, 3) ? 'Third to the left' : '?');
}
// ===== 5. Floors, 8 persons =====
{
  const P = 'PQRSTUVW';
  const s = unique(5, 'floor', doms(P, range(1, 8)), [
    C('P', a => a.P % 2 === 1),
    C('P R', a => a.P > a.R),
    C('P Q', a => 8 - a.P === a.Q - 1),
    C('R Q', a => Math.abs(a.R - a.Q) === 3),
    C('Q W', a => a.Q === a.W + 1),
    C('U R', a => a.U === a.R - 1),
    C('U V', a => Math.abs(a.U - a.V) === 2),
    C('S T', a => a.S > a.T),
  ], [[...P]]);
  const at = x => who(s, P, x);
  DIAG[5] = range(1, 8).reverse().map(x => [String(x), at(x)]);
  val(5, 1, at(8));
  val(5, 2, W[Math.abs(s.T - s.P) - 1]);
  odd(5, 3, Object.fromEntries([...'QUVSR'].map(n => [n, s[n] % 2 === 0])));
  val(5, 4, `Floor ${s.V}`);
  val(5, 5, W[[...P].filter((n, i) => s[n] === 8 - i).length]);
}
// ===== 12. Floors + sport =====
{
  const P = 'ABCDEFGH', G = ['Kabaddi', 'Cricket', 'Tennis', 'Football', 'Golf', 'Hockey', 'Badminton', 'Chess'];
  const s = unique(12, 'floor + sport', [...[...'ADCBHFGE'].map(n => [n, range(1, 8)]), ...G.map(g => [g, range(1, 8)])], [
    C('A', a => a.A % 2 === 0 && a.A > 4),
    C('A Kabaddi', a => Math.abs(a.A - a.Kabaddi) === 4),
    C('A Tennis', a => a.A === a.Tennis),
    C('Cricket A', a => a.Cricket === a.A - 1),
    C('H Cricket', a => a.H === a.Cricket),
    C('D Cricket', a => a.D === a.Cricket - 1),
    C('C D', a => Math.abs(a.C - a.D) === 4),
    C('B Kabaddi', a => a.B === a.Kabaddi + 1),
    C('F G', a => 8 - a.F === a.G - 1),
    C('F H', a => a.F > a.H),
    C('Hockey Football', a => Math.abs(a.Hockey - a.Football) === 3),
    C('Golf Football', a => a.Golf === a.Football - 1),
    C('E Hockey Chess', a => a.E !== a.Hockey && a.E !== a.Chess),
  ], [[...P], G]);
  const at = x => who(s, P, x), sp = x => G.find(g => s[g] === x);
  DIAG[12] = range(1, 8).reverse().map(x => [String(x), at(x), sp(x)]);
  val(12, 1, at(s.Golf));
  val(12, 2, W[Math.abs(s.C - s.Football) - 1]);
  val(12, 3, at(s.Hockey - 1));
  pick(12, 4, { 'E likes Badminton and lives on the lowest floor': s.E === s.Badminton && s.E === 1, 'D likes Golf': s.D === s.Golf, 'F lives on an even-numbered floor': s.F % 2 === 0,
    'Only two persons live between H and F': Math.abs(s.H - s.F) === 3, 'G lives above B': s.G > s.B });
  odd(12, 5, Object.fromEntries(['A – Tennis', 'H – Cricket', 'D – Football', 'C – Chess', 'G – Golf'].map(t => [t, s[t[0]] === s[t.slice(4)]])));
}
// ===== 6. Days, Monday = 1 =====
const DAY = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
{
  const P = 'ABCDEFG';
  const s = unique(6, 'days', doms(P, range(1, 7)), [
    C('G C', a => Math.abs(a.G - a.C) === 3),
    C('A G', a => a.A === a.G + 1),
    C('C A', a => a.C > a.A),
    C('B C', a => a.B === a.C + 1),
    C('B', a => a.B !== 7),
    C('D G', a => a.D < a.G),
    C('E F', a => a.E > a.F),
  ], [[...P]]);
  const at = x => who(s, P, x);
  DIAG[6] = range(1, 7).map(x => [DAY[x], at(x)]);
  val(6, 1, at(4));
  val(6, 2, W[7 - s.A]);
  val(6, 3, DAY[s.B]);
  odd(6, 4, Object.fromEntries(['D – A', 'G – F', 'A – C', 'F – B', 'G – C'].map(t => [t, s[t[4]] - s[t[0]] === 2])));
  const t = { ...s, E: s.G, G: s.E }; val(6, 5, who(t, P, t.E - 1));
}
// ===== 13. 4 months x 2 dates: slots 0..7 in time order =====
{
  const P = 'PQRSTUVW', MO = ['April', 'July', 'September', 'December'], mo = x => x >> 1, d24 = x => x % 2 === 1;
  const s = unique(13, 'months + dates', doms('PUQVSWRT', range(0, 7)), [
    C('P', a => d24(a.P) && [1, 3].includes(mo(a.P))),
    C('P U', a => Math.abs(a.P - a.U) === 3),
    C('Q U', a => a.Q === 7 - a.U),
    C('V P', a => a.V === a.P - 1),
    C('S W', a => mo(a.S) === mo(a.W) && a.S < a.W),
    C('R', a => d24(a.R)),
    C('R V', a => a.R > a.V),
  ], [[...P]]);
  const at = x => who(s, P, x), nm = x => `${d24(x) ? 24 : 9} ${MO[mo(x)]}`;
  DIAG[13] = range(0, 3).map(x => [MO[x], at(2 * x), at(2 * x + 1)]);
  val(13, 1, at(6));
  val(13, 2, W[Math.abs(s.V - s.U) - 1]);
  val(13, 3, nm(s.P));
  val(13, 4, stm([0, 2].includes(mo(s.S)), Math.abs(s.T - s.V) === 2, !d24(s.W)));
  odd(13, 5, Object.fromEntries([...'TVSUW'].map(n => [n, !d24(s[n])])));
}
// ===== 7 and 14. Floors 1-4 x Flat A (west) / Flat B (east): slot = floor*10 + (A 0, B 1) =====
const FL = [10, 11, 20, 21, 30, 31, 40, 41], fl = x => Math.floor(x / 10), ft = x => 'AB'[x % 10];
{
  const P = 'PQRSTUVW';
  const s = unique(7, 'flat-floor', doms(P, FL), [
    C('W S', a => a.W === a.S + 10),
    C('Q S', a => Math.abs(fl(a.Q) - fl(a.S)) === 2),
    C('Q U', a => fl(a.Q) === fl(a.U) && ft(a.U) === 'A'),
    C('R W', a => fl(a.R) === fl(a.W) && ft(a.R) === 'A'),
    C('R', a => fl(a.R) % 2 === 1),
    C('P', a => fl(a.P) !== 1),
    C('T S', a => ft(a.T) === ft(a.S)),
  ], [[...P]]);
  const at = x => who(s, P, x);
  DIAG[7] = [4, 3, 2, 1].map(x => [String(x), at(x * 10), at(x * 10 + 1)]);
  val(7, 1, at(s.S - 1));
  val(7, 2, `Floor ${fl(s.T)}, Flat ${ft(s.T)}`);
  val(7, 3, at(s.R + 10));
  odd(7, 4, Object.fromEntries([...'QWSTV'].map(n => [n, ft(s[n]) === 'B'])));
  pick(7, 5, { 'P and R live in the same-named flat': ft(s.P) === ft(s.R), 'V lives immediately below S in the same-named flat': s.V === s.S - 10, 'Q lives on floor 3': fl(s.Q) === 3,
    'W lives to the west of R': fl(s.W) === fl(s.R) && s.W < s.R, 'U and T live in the same-named flat': ft(s.U) === ft(s.T) });
}
{
  const P = 'JKLMNRST', J = ['Teacher', 'Banker', 'Pilot', 'Engineer', 'Doctor', 'Chef', 'Lawyer', 'Artist'];
  const s = unique(14, 'flat-floor + profession', [...J.map(j => [j, FL]), ...[...'JTNLSRKM'].map(n => [n, FL])], [
    C('Teacher', a => fl(a.Teacher) % 2 === 0 && ft(a.Teacher) === 'B'),
    C('J Teacher', a => a.J === a.Teacher - 10),
    C('Banker Teacher', a => Math.abs(a.Banker - a.Teacher) === 20),
    C('T J', a => fl(a.T) === fl(a.J)),
    C('N Pilot', a => a.Pilot === a.N + 20),
    C('Engineer L', a => a.Engineer === a.L + 1 && fl(a.Engineer) === fl(a.L)),
    C('Pilot Banker', a => fl(a.Pilot) !== fl(a.Banker)),
    C('S R', a => a.S === a.R + 10),
    C('K Teacher', a => a.K === a.Teacher),
    C('Doctor Chef', a => a.Doctor === a.Chef + 10),
    C('Doctor', a => fl(a.Doctor) % 2 === 1),
    C('J Artist', a => a.J !== a.Artist),
  ], [[...P], J]);
  const at = x => who(s, P, x), job = x => J.find(j => s[j] === x);
  DIAG[14] = [4, 3, 2, 1].map(x => [String(x), `${at(x * 10)} (${job(x * 10)})`, `${at(x * 10 + 1)} (${job(x * 10 + 1)})`]);
  val(14, 1, at(s.Lawyer));
  val(14, 2, at(s.Doctor - 10));
  pick(14, 3, Object.fromEntries(['S – Banker – Floor 2', 'M – Teacher – Floor 4', 'L – Artist – Floor 2', 'R – Chef – Floor 1', 'T – Lawyer – Floor 3']
    .map(t => { const [n, j, f] = t.split(' – '); return [t, s[n] === s[j] && fl(s[n]) === +f.slice(6)]; })));
  val(14, 4, stm(s.R === s.Engineer, s.Pilot === s.K - 1, ft(s.N) === ft(s.L)));
  val(14, 5, job(s.R - 1));
}

// ===== index.html: key, options and diagrams =====
const file = path.join(__dirname, '..', 'index.html');
if (fs.existsSync(file)) {
  const sets = JSON.parse(fs.readFileSync(file, 'utf8').match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/)[1]);
  const dist = [0, 0, 0, 0, 0]; let n = 0;
  for (const set of sets) {
    if (set.qs.length !== 5) bad(`P${set.id} has ${set.qs.length} questions`);
    const d = set.diagram.rows || set.diagram.seats;
    if (JSON.stringify(d) !== JSON.stringify(DIAG[set.id])) bad(`P${set.id} diagram ${JSON.stringify(d)} differs from solver ${JSON.stringify(DIAG[set.id])}`);
    set.qs.forEach((q, i) => {
      n++; dist[q.a]++;
      const k = ANS[`${set.id}.${i + 1}`];
      if (q.o.length !== 5 || new Set(q.o).size !== 5) bad(`P${set.id} Q${i + 1}: needs 5 different options`);
      if (q.o[q.a] !== k.text) bad(`P${set.id} Q${i + 1}: key "${q.o[q.a]}", solver "${k.text}"`);
      if (k.all && [...k.all].sort().join('|') !== [...q.o].sort().join('|')) bad(`P${set.id} Q${i + 1}: options differ from the checked ones`);
    });
  }
  console.log(`\nindex.html: ${sets.length} puzzles, ${n} questions; answer letters A-E: ${dist.join(' / ')}`);
  if (sets.length !== 14 || n !== 70) bad('expected 14 puzzles and 70 questions');
} else { console.log(JSON.stringify(DIAG)); console.log(Object.entries(ANS).map(([k, v]) => k + '=' + v.text).join('; ')); }
console.log(failures ? `\n${failures} problem(s)` : '\nAll puzzles have one solution; all keys and diagrams match.');
process.exitCode = failures ? 1 : 0;

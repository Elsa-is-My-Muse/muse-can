'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../src/core.js');
const D = require('../src/demo.js');
const frame = (payload, id=0x5a1, extended=false) => ({id,extended,data:payload,time:0,bus:'can0'});
const dbc = (signals, id=1441, length=8) => C.parseDBC(`BO_ ${id} Message: ${length} ECU\n${signals}`);

test('Little-endian signed negative, scale, offset and humidity', () => {
  const result=C.decodeFrame(frame([0xf1,0xff,0x66,3]),C.parseDBC(D.dbc));
  assert.equal(result.status,'decoded');
  assert.deepEqual(result.signals.map(s=>s.value),[-1.5,51,3]);
});
test('Synthetic sample has 240 decoded and 6 unknown frames', () => {
  const log=C.parseLog(D.recording()); const result=C.analyze(log,C.parseDBC(D.dbc));
  assert.equal(log.frames.length,246); assert.equal(result.counts.decoded,240);assert.equal(result.counts.unknown,6);assert.equal(log.issues.length,0);
});
test('Motorola bit numbering across a byte boundary', () => {
  const dictionary=dbc(' SG_ Big : 7|12@0+ (0.5,-5) [0|2042] "V" ECU');
  const result=C.decodeFrame(frame([0xab,0xc0,0,0,0,0,0,0]),dictionary);
  assert.equal(result.signals[0].value,1369);
});
test('Motorola signed crossing fields', () => {
  const dictionary=dbc(' SG_ Big : 3|12@0- (1,0) [-2048|2047] "" ECU');
  assert.equal(C.decodeFrame(frame([0x0f,0xff,0,0,0,0,0,0]),dictionary).signals[0].value,-1);
});
test('Standard and extended IDs retain separate identities', () => {
  const dictionary=C.parseDBC('BO_ 1441 Standard: 1 E\n SG_ A : 0|8@1+ (1,0) [0|255] "" E\nBO_ 2147485089 Extended: 1 E\n SG_ B : 0|8@1+ (1,0) [0|255] "" E');
  assert.equal(C.decodeFrame(frame([7],1441,false),dictionary).message,'Standard');
  assert.equal(C.decodeFrame(frame([8],1441,true),dictionary).message,'Extended');
});
test('64-bit raw values survive without unsafe chart numbers', () => {
  const dictionary=dbc(' SG_ Serial : 0|64@1+ (1,0) [0|18446744073709551615] "" ECU');
  const decoded=C.decodeFrame(frame(Array(8).fill(255)),dictionary).signals[0];
  assert.equal(decoded.raw,'18446744073709551615');assert.equal(decoded.value,null);assert.equal(decoded.precise,false);
});
test('Simple multiplex picks the active branch using raw selector', () => {
  const dictionary=dbc(' SG_ Mode M : 0|8@1+ (10,0) [0|2550] "" E\n SG_ First m1 : 8|8@1+ (1,0) [0|255] "" E\n SG_ Second m2 : 8|8@1+ (1,0) [0|255] "" E');
  assert.deepEqual(C.decodeFrame(frame([2,42,0,0,0,0,0,0]),dictionary).signals.map(s=>s.name),['Mode','Second']);
});
test('Value descriptions are preserved', () => {
  const result=C.decodeFrame(frame([1,120],1442),C.parseDBC(D.dbc));assert.equal(result.signals[0].choice,'Active');
});
test('Length mismatch never decodes a truncated frame', () => {
  assert.equal(C.decodeFrame(frame([1]),C.parseDBC(D.dbc)).status,'length');
});
test('Little- and big-endian IEEE float32', () => {
  for(const little of [true,false]){
    const dict=C.parseDBC(`BO_ 1441 Floats: 4 E\n SG_ F : ${little?0:7}|32@${little?1:0}+ (2,1) [0|100] "" E\nSIG_VALTYPE_ 1441 F : 1;`);
    const data=new DataView(new ArrayBuffer(4));data.setFloat32(0,12.5,little);
    assert.equal(C.decodeFrame(frame([...new Uint8Array(data.buffer)]),dict).signals[0].value,26);
  }
});
test('Invalid DBC overlap, range, ID, mux and duplicate are rejected', () => {
  assert.throws(()=>dbc(' SG_ A : 0|8@1+ (1,0) [0|1] "" E\n SG_ B : 2|8@1+ (1,0) [0|1] "" E'),/Overlapping/);
  assert.throws(()=>dbc(' SG_ A : 63|16@1+ (1,0) [0|1] "" E'),/exceeds/);
  assert.throws(()=>dbc(' SG_ A : 0|8@1+ (1,0) [0|1] "" E',65535),/extended ID/);
  assert.throws(()=>dbc(' SG_ A m1 : 8|8@1+ (1,0) [0|1] "" E'),/multiplexer/);
  assert.throws(()=>C.parseDBC(D.dbc+D.dbc),/Duplicate/);
});
test('Unsupported extended multiplex syntax reports an explicit error', () => {
  assert.throws(()=>C.parseDBC(D.dbc+'\nSG_MUL_VAL_ 1441 X Y 1-3;'),/not supported/);
});
test('Candump compact: standard, extended, remote and CAN FD', () => {
  const data=C.parseLog('(1.123456) can0 123#0011\n(2.0) can1 00000123#FF\n(3.0) can0 123#R8\n(4.0) can0 123##1'+'00'.repeat(12));
  assert.equal(data.issues.length,0);assert.equal(data.frames[1].extended,true);assert.equal(data.frames[2].remote,true);assert.equal(data.frames[3].fd,true);assert.equal(data.frames[3].data.length,12);
});
test('Candump bracket length and error frame handling', () => {
  const parsed=C.parseLog(' (1.250000) can0 123 [2] AB CD\n(1.3) can0 20000004#0000000000000000');
  assert.equal(parsed.frames.length,2);assert.equal(parsed.frames[0].time,1.25);assert.equal(parsed.frames[1].error,true);assert.equal(C.decodeFrame(parsed.frames[1],C.parseDBC(D.dbc)).status,'skipped');
});
test('Malformed log lines are counted with line numbers', () => {
  const result=C.parseLog('(0.0) can0 123#0\n(0.1) can0 123#GG\n(0.2) can0 FFF#00\n(0.3) can0 123 [4] AA');
  assert.equal(result.frames.length,0);assert.deepEqual(result.issues.map(i=>i.line),[1,2,3,4]);
});
test('SavvyCAN CSV timestamp units are explicit', () => {
  const csv='Time Stamp,ID,Extended,Bus,LEN,D1,D2,D3,D4\n1000000,5a1,false,1,4,D7,00,64,01';
  const us=C.parseLog(csv),ms=C.parseLog(csv,{csvTimeUnit:'ms'});
  assert.equal(us.frames[0].time,1);assert.equal(ms.frames[0].time,1000);assert.equal(us.frames[0].bus,'can1');
});
test('Flipper CSV Dir column does not shift payload fields', () => {
  const csv='Time Stamp,ID,Extended,Dir,Bus,LEN,D1,D2\n123,5a2,false,Rx,0,2,01,78,';
  const result=C.parseLog(csv,{csvTimeUnit:'ms'});assert.equal(result.frames[0].time,.123);assert.deepEqual(result.frames[0].data,[1,120]);
});
test('Dictionary binding excludes different channels', () => {
  const log=C.parseLog('(0.0) can0 5A1#D7006401\n(1.0) can1 5A1#D7006401');
  const decoded=C.analyze(log,C.parseDBC(D.dbc),'can1');assert.equal(decoded.counts.decoded,1);assert.equal(decoded.counts.unbound,1);assert.equal(decoded.points.length,3);
});
test('Normalized telemetry and protobuf-JSON numeric fields', () => {
  const telemetry=C.parseTelemetry('{"time":1,"signals":{"Soc":72,"Parked":true},"units":{"Soc":"%"}}\n{"created_at":"2026-12-04T00:00:00Z","data":[{"key":"Soc","value":{"double_value":73}}]}');
  assert.equal(telemetry.issues.length,0);assert.equal(telemetry.points.length,2);assert.equal(telemetry.points[1].value,73);assert.equal(telemetry.points[0].unit,'%');
});
test('Malformed telemetry reports issues rather than inferred timestamps', () => {
  const result=C.parseTelemetry('{"signals":{"Soc":72}}\n{"time":"invalid","signals":{}}\nnot-json');assert.equal(result.points.length,0);assert.equal(result.issues.length,3);
});
test('CSV export protects spreadsheet formulas and retains raw integers', () => {
  const csv=C.exportCSV([{time:0,bus:'can0',id:1,message:'=HYPERLINK("x")',name:'@formula',value:-1.5,unit:'degC',raw:'-15',choice:'',precise:true}]);
  assert.ok(csv.includes("'@formula"));assert.ok(csv.includes("'=HYPERLINK"));assert.ok(csv.includes(',-1.5,'));assert.ok(csv.endsWith('\n'));
});
test('Frame limit is explicit and bounded', () => {
  const result=C.parseLog('(0.0) can0 123#00\n'.repeat(C.MAX_FRAMES+3));assert.equal(result.frames.length,C.MAX_FRAMES);assert.match(result.issues[0].reason,/limit/);
});

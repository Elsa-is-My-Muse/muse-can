/* MuseCAN's original, dependency-free CAN decoding core. MIT, Elsa-is-My-Muse. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MuseCAN = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function () {
  'use strict';
  const MAX_FRAMES = 40000;
  const key = (id, extended = false) => `${extended ? 'x' : 's'}:${id}`;
  const hex = id => id.toString(16).toUpperCase().padStart(3, '0');
  function finite(value, label) {
    if (value === null || value === undefined || (typeof value === 'string' && !value.trim())) throw new Error(`Missing ${label}`);
    const number = Number(value);
    if (!Number.isFinite(number)) throw new Error(`Invalid ${label}`);
    return number;
  }
  function dbcId(value) {
    const id = Number(value);
    if (!Number.isInteger(id) || id < 0 || id > 0xffffffff) throw new Error('Invalid DBC message ID');
    const extended = id >= 0x80000000;
    const address = extended ? id - 0x80000000 : id;
    if (address > (extended ? 0x1fffffff : 0x7ff)) throw new Error('DBC extended ID needs the bit-31 marker');
    return { id: address, extended };
  }
  function bitsFor(signal) {
    let bit = signal.start;
    const bits = [];
    for (let index = 0; index < signal.length; index++) {
      bits.push(bit);
      bit = signal.little ? bit + 1 : (bit % 8 === 0 ? bit + 15 : bit - 1);
    }
    return bits;
  }
  function parseDBC(text) {
    const messages = []; const warnings = []; const choices = []; const floats = [];
    let current;
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    lines.forEach((line, index) => {
      const fail = message => { throw new Error(`DBC line ${index + 1}: ${message}`); };
      if (/^\s*BO_\s/.test(line)) {
        const m = line.match(/^\s*BO_\s+(\d+)\s+(\w+)\s*:\s*(\d+)\s+/);
        if (!m) fail('Invalid message definition');
        let identity; try { identity = dbcId(m[1]); } catch (error) { fail(error.message); }
        const length = Number(m[3]); if (length < 1 || length > 64) fail('Payload length must be 1..64');
        current = { ...identity, rawId: Number(m[1]), name: m[2], length, signals: [] };
        messages.push(current);
      } else if (/^\s*SG_\s/.test(line)) {
        if (!current) fail('Signal has no message');
        const m = line.match(/^\s*SG_\s+(\w+)\s*(?:(M|m\d+)\s*)?:\s*(\d+)\|(\d+)@([01])([+-])\s*\(\s*([^,]+),\s*([^\)]+)\)\s*\[([^|]+)\|([^\]]+)\]\s*"([^"]*)"/);
        if (!m) fail('Unsupported signal definition (nested multiplexing is not supported)');
        const signal = { name: m[1], mux: m[2] || null, start: Number(m[3]), length: Number(m[4]), little: m[5] === '1', signed: m[6] === '-', factor: finite(m[7], 'factor'), offset: finite(m[8], 'offset'), unit: m[11], choices: {} };
        if (signal.length < 1 || signal.length > 64) fail('Signal length must be 1..64 bits');
        if (bitsFor(signal).some(bit => bit < 0 || bit >= current.length * 8)) fail('Signal exceeds message payload');
        current.signals.push(signal);
      } else if (/^\s*SG_MUL_VAL_\s/.test(line)) {
        fail('Extended multiplex ranges are not supported; use a simple M/mN dictionary');
      } else if (/^\s*VAL_\s/.test(line)) {
        const m = line.match(/^\s*VAL_\s+(\d+)\s+(\w+)\s+(.+);\s*$/);
        if (m) choices.push(m);
      } else if (/^\s*SIG_VALTYPE_\s/.test(line)) {
        const m = line.match(/^\s*SIG_VALTYPE_\s+(\d+)\s+(\w+)\s*:\s*([12])\s*;/);
        if (!m) fail('Unsupported signal value type');
        floats.push(m);
      }
    });
    if (!messages.length) throw new Error('DBC contains no messages');
    const byId = new Map();
    for (const message of messages) {
      if (byId.has(key(message.id, message.extended))) throw new Error(`Duplicate message ID: ${hex(message.id)}`);
      byId.set(key(message.id, message.extended), message);
      const names = new Set(); const selectors = message.signals.filter(signal => signal.mux === 'M');
      if (selectors.length > 1 || (message.signals.some(s => s.mux?.startsWith('m')) && selectors.length !== 1)) throw new Error(`Invalid multiplexer in ${message.name}`);
      for (const signal of message.signals) {
        if (names.has(signal.name)) throw new Error(`Duplicate signal name: ${signal.name}`);
        names.add(signal.name);
        for (const other of message.signals) {
          if (other === signal) break;
          const disjointMux = signal.mux?.startsWith('m') && other.mux?.startsWith('m') && signal.mux !== other.mux;
          if (!disjointMux && bitsFor(signal).some(bit => bitsFor(other).includes(bit))) throw new Error(`Overlapping signals in ${message.name}: ${signal.name}/${other.name}`);
        }
      }
    }
    for (const [, id, name, pairs] of choices) {
      const signal = messages.find(m => m.rawId === Number(id))?.signals.find(s => s.name === name);
      if (signal) for (const match of pairs.matchAll(/(-?\d+)\s+"((?:[^"\\]|\\.)*)"/g)) signal.choices[match[1]] = match[2].replace(/\\"/g, '"');
    }
    for (const [, id, name, type] of floats) {
      const signal = messages.find(m => m.rawId === Number(id))?.signals.find(s => s.name === name);
      if (!signal) throw new Error(`Float refers to unknown signal ${name}`);
      if (signal.start % 8 !== (signal.little ? 0 : 7) || signal.length !== (type === '1' ? 32 : 64)) throw new Error(`Unaligned float: ${name}`);
      signal.float = Number(type);
    }
    return { messages, byId, warnings };
  }
  function rawInteger(signal, bytes) {
    let raw = 0n;
    bitsFor(signal).forEach((bit, index) => {
      const value = BigInt((bytes[Math.floor(bit / 8)] >> (bit % 8)) & 1);
      if (signal.little) raw |= value << BigInt(index);
      else raw = (raw << 1n) | value;
    });
    if (signal.signed && (raw & (1n << BigInt(signal.length - 1)))) raw -= 1n << BigInt(signal.length);
    return raw;
  }
  function decodeFrame(frame, dbc) {
    if (frame.remote || frame.error) return { status: 'skipped', signals: [] };
    const message = dbc.byId.get(key(frame.id, frame.extended));
    if (!message) return { status: 'unknown', signals: [] };
    if (frame.data.length !== message.length) return { status: 'length', message: message.name, signals: [] };
    const selector = message.signals.find(signal => signal.mux === 'M');
    const mux = selector ? rawInteger(selector, frame.data) : null;
    const signals = [];
    for (const signal of message.signals) {
      if (signal.mux?.startsWith('m') && mux !== BigInt(signal.mux.slice(1))) continue;
      let raw, numeric;
      if (signal.float) {
        const view = new DataView(Uint8Array.from(frame.data).buffer);
        const offset = Math.floor(signal.start / 8);
        numeric = signal.float === 1 ? view.getFloat32(offset, signal.little) : view.getFloat64(offset, signal.little);
        raw = String(numeric);
      } else { const integer = rawInteger(signal, frame.data); raw = integer.toString(); numeric = Number(integer); }
      const value = numeric * signal.factor + signal.offset;
      const precise = signal.float ? Number.isFinite(value) : (BigInt(raw) <= BigInt(Number.MAX_SAFE_INTEGER) && BigInt(raw) >= BigInt(Number.MIN_SAFE_INTEGER) && Number.isFinite(value));
      signals.push({ name: signal.name, value: precise ? value : null, raw, unit: signal.unit, choice: signal.choices[raw] ?? '', precise });
    }
    return { status: 'decoded', message: message.name, signals };
  }
  function csvFields(line) {
    const fields = []; let field = '', quote = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') { if (quote && line[i + 1] === '"') { field += '"'; i++; } else quote = !quote; }
      else if (c === ',' && !quote) { fields.push(field.trim()); field = ''; } else field += c;
    }
    if (quote) throw new Error('Unclosed CSV quote');
    fields.push(field.trim()); return fields;
  }
  function parseLog(text, options = {}) {
    const frames = [], issues = []; let format = null, header = null, clock = options.clock || 'unspecified';
    const timeUnit = options.csvTimeUnit || 'us';
    if (!['s', 'ms', 'us'].includes(timeUnit)) throw new Error('Invalid CSV time unit');
    const divisor = { s: 1, ms: 1000, us: 1000000 }[timeUnit];
    const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex].trim(); if (!line || line.startsWith('//') || line.startsWith('#')) continue;
      if (frames.length === MAX_FRAMES) { issues.push({ line: lineIndex + 1, reason: `Frame limit ${MAX_FRAMES} reached; remaining lines excluded` }); break; }
      try {
        if (format === null) {
          if (/^time\s*stamp\s*,/i.test(line)) { header = csvFields(line).map(h => h.toLowerCase().replace(/\s/g, '')); format = 'csv'; continue; }
          format = 'candump';
        }
        let time, bus, idText, payload, extended, remote = false, error = false, fd = false;
        if (format === 'csv') {
          const row = csvFields(line), get = name => row[header.indexOf(name)];
          const dlc = finite(get('len'), 'CSV length'); if (!Number.isInteger(dlc) || dlc < 0 || dlc > 64) throw new Error('Invalid CSV length');
          time = finite(get('timestamp'), 'CSV timestamp') / divisor;
          bus = 'can' + get('bus'); if (!/^can[\w.-]+$/.test(bus)) throw new Error('Invalid bus label');
          idText = get('id'); extended = /^(true|1)$/i.test(get('extended'));
          payload = Array.from({ length: dlc }, (_, i) => get('d' + (i + 1)) || '').join('');
          if (payload.length !== dlc * 2) throw new Error('Missing CSV data bytes');
          fd = dlc > 8;
        } else {
          const m = line.match(/^\(([0-9]+(?:\.[0-9]+)?)\)\s+(\S+)\s+([0-9a-fA-F]{3,8})#(.*)$/);
          const spaced = !m && line.match(/^\s*(?:\(([0-9]+(?:\.[0-9]+)?)\)\s+)?(\S+)\s+([0-9a-fA-F]{3,8})\s+\[(\d+)\]\s*(.*)$/);
          if (m) {
            [, time, bus, idText, payload] = m;
            if (payload.startsWith('#')) { fd = true; if (!/^#[0-9a-f]/i.test(payload)) throw new Error('Missing FD flags'); payload = payload.slice(2); }
            if (/^R[0-8]?$/.test(payload)) { remote = true; payload = ''; }
          } else if (spaced) {
            [, time, bus, idText] = spaced; time = time || '0'; payload = spaced[5].replace(/\s/g, '');
            if (payload.length !== Number(spaced[4]) * 2) throw new Error('Length differs from payload');
            fd = Number(spaced[4]) > 8;
          } else throw new Error('Expected candump compact text or bracket-length text');
          time = finite(time, 'timestamp'); extended = idText.length > 3;
        }
        if (!/^(?:0x)?[0-9a-f]+$/i.test(idText)) throw new Error('Invalid message ID');
        const id = parseInt(idText.replace(/^0x/i, ''), 16);
        error = !!(id & 0x20000000);
        if (id > 0x1fffffff && !error) throw new Error('ID exceeds 29 bits');
        if (!extended && id > 0x7ff && !error) throw new Error('Standard ID exceeds 11 bits');
        if (!/^(?:[0-9a-f]{2})*$/i.test(payload) || payload.length > (fd ? 128 : 16)) throw new Error('Invalid payload or length');
        frames.push({ time, bus, id, extended, remote, error, fd, data: Array.from(payload.matchAll(/../g), pair => parseInt(pair[0], 16)), line: lineIndex + 1 });
      } catch (error) { if (issues.length < 100) issues.push({ line: lineIndex + 1, reason: error.message }); }
    }
    return { frames, issues, format: format || 'empty', clock, csvTimeUnit: format === 'csv' ? timeUnit : null };
  }
  function parseTelemetry(text) {
    const points = [], issues = [];
    text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((line, index) => {
      if (!line.trim()) return;
      try {
        const record = JSON.parse(line);
        const sourceTime = record.time ?? record.created_at ?? record.createdAt;
        const time = typeof sourceTime === 'string' && !/^\d+(\.\d+)?$/.test(sourceTime) ? Date.parse(sourceTime) / 1000 : finite(sourceTime, 'time');
        if (sourceTime === undefined || sourceTime === null || !Number.isFinite(time)) throw new Error('Provide time in seconds or ISO 8601');
        const datum = record.data;
        const signals = record.signals || (Array.isArray(datum) ? Object.fromEntries(datum.map(d => [d.key, typeof d.value === 'object' && d.value !== null ? Object.values(d.value)[0] : d.value])) : null);
        if (!signals || typeof signals !== 'object' || Array.isArray(signals)) throw new Error('Provide a signals object or JSON Payload.data array');
        for (const [name, value] of Object.entries(signals)) {
          if (typeof value === 'number' && Number.isFinite(value)) points.push({ time, bus: 'telemetry', id: null, message: 'Telemetry', name, value, raw: String(value), unit: record.units?.[name] || '', choice: '', precise: true });
        }
      } catch (error) { if (issues.length < 100) issues.push({ line: index + 1, reason: error.message }); }
    });
    return { points, issues };
  }
  function analyze(log, dbc, busFilter = '*') {
    const points = [], rows = []; const counts = { decoded: 0, unknown: 0, length: 0, skipped: 0, unbound: 0 };
    for (const frame of log.frames) {
      const decoded = !dbc || (busFilter !== '*' && frame.bus !== busFilter) ? { status: dbc ? 'unbound' : 'unknown', signals: [] } : decodeFrame(frame, dbc);
      counts[decoded.status]++;
      rows.push({ ...frame, status: decoded.status, message: decoded.message || '' });
      for (const signal of decoded.signals) points.push({ ...signal, time: frame.time, bus: frame.bus, id: frame.id, message: decoded.message });
    }
    return { points, rows, counts };
  }
  const csvSafe = value => {
    let text = String(value ?? '');
    if (/^[=+@\t\r]/.test(text) || (/^-/.test(text) && !/^-\d+(\.\d+)?(?:e[+-]?\d+)?$/i.test(text))) text = "'" + text;
    return /[",\n\r]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
  };
  function exportCSV(points) {
    const columns = ['time', 'bus', 'id', 'message', 'name', 'value', 'unit', 'raw', 'choice', 'precise'];
    return columns.join(',') + '\n' + points.map(point => columns.map(c => csvSafe(c === 'id' && point.id !== null ? hex(point.id) : point[c])).join(',')).join('\n') + '\n';
  }
  return { parseDBC, parseLog, parseTelemetry, analyze, decodeFrame, exportCSV, bitsFor, key, hex, MAX_FRAMES };
});

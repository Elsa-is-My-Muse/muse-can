/* Original synthetic fixtures; no real vehicle recordings or DBCs are bundled. */
(function (root) {
  'use strict';
  const dbc = `VERSION "MuseCAN synthetic sensor"
NS_ :
BS_:
BU_: DeskSensor Viewer
BO_ 1441 RoomSample: 4 DeskSensor
 SG_ Temperature : 0|16@1- (0.1,0) [-40|85] "degC" Viewer
 SG_ Humidity : 16|8@1+ (0.5,0) [0|100] "%" Viewer
 SG_ SampleNumber : 24|8@1+ (1,0) [0|255] "" Viewer
BO_ 1442 DeviceStatus: 2 DeskSensor
 SG_ Active : 0|1@1+ (1,0) [0|1] "" Viewer
 SG_ SupplyVoltage : 8|8@1+ (0.1,0) [0|25.5] "V" Viewer
VAL_ 1442 Active 0 "Idle" 1 "Active" ;
`;
  function recording() {
    const lines = [];
    for (let n = 0; n < 180; n++) {
      const temp = Math.round((21.5 + Math.sin(n / 23) * 2.4 + Math.cos(n / 8) * .3) * 10);
      const bytes = [temp & 255, (temp >> 8) & 255, 100 + Math.round(Math.sin(n / 15) * 10), n % 256];
      const payload = bytes.map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
      lines.push(`(${(n * .5).toFixed(6)}) can0 5A1#${payload}`);
      if (n % 3 === 0) lines.push(`(${(n * .5 + .01).toFixed(6)}) can0 5A2#0178`);
      if (n % 30 === 0) lines.push(`(${(n * .5 + .02).toFixed(6)}) can0 6FF#00112233`);
    }
    return lines.join('\n') + '\n';
  }
  function vehicle() {
    return { vin: 'MUSECAN-DEMO-001', display_name: 'Muse · Model Y', state: 'online', battery_level: 72, charge_limit_soc: 80, charging_state: 'Stopped', charger_power: 0, inside_temp: 23.5, outside_temp: 18, driver_temp_setting: 21, is_climate_on: false, locked: true };
  }
  const api = { dbc, recording, vehicle };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.MuseDemo = api;
})(typeof globalThis === 'undefined' ? this : globalThis);

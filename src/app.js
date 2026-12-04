/* MuseCAN Studio UI. Original code, MIT, Elsa-is-My-Muse. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const C = window.MuseCAN;
  const words = {
    en: {
      workspace:'WORKSPACE',tesla:'Tesla console',explorer:'CAN explorer',learn:'Field notes',local:'Local-first. Yours.',sidebarNote:'Built for curious owners and careful developers.',onDevice:'Runs on your device',owners:'FOR TESLA OWNERS',headline:'Your Tesla, understood.',intro:'Everyday controls. Clear feedback. A workspace you own.',connect:'Connect local bridge ↗',demoNotice:"Explore a simulated vehicle. Your clicks won't contact a car.",setup:'Set up your Tesla →',yourVehicle:'YOUR VEHICLE',vehicle:'Vehicle',limit:'Charge limit',cabin:'Cabin',charging:'Charging',refresh:'Refresh ↻',controls:'A little more control.',manual:'Actions run when you ask.',access:'Access & find',accessHint:'Close by, even from here.',lock:'Lock',unlock:'Unlock',flash:'Flash lights',horn:'Honk horn',wake:'Wake vehicle ↗',climate:'Climate',climateHint:'Make the next drive comfortable.',target:'Target temperature',set:'Set',climateOn:'Start climate',stop:'Stop',chargeTitle:'Charging',chargeHint:'Ready for the distance ahead.',startCharge:'Start charging',openPort:'Open port',closePort:'Close port',activity:'Activity',clear:'Clear',forDevelopers:'FOR CURIOUS DEVELOPERS',explorerTitle:'Find the signal.',explorerIntro:'Raw frames in. A clearer picture out. Your files stay here.',sample:'Load sample',logImport:'Drop a recording',dbcImport:'Add a dictionary',bindBus:'DBC applies to',csvTime:'CSV timestamp unit',clock:'Clock origin',report:'Export session report',export:'Export decoded CSV ↗',mappingNote:'Channel labels belong to the recorder. Confirm the bus mapping and clock before comparing captures.',frames:'Frames',decoded:'Decoded',unmatched:'Unmatched / length',signals:'Signals',signalTrace:'Signal trace',chartEmpty:'Load a recording and a matching DBC to explore a signal.',frameStream:'Frame stream',time:'Time (s)',channel:'Channel',bytes:'Bytes',message:'Message',result:'Result',issues:'Import observations',search:'Filter by ID or message',learnTitle:'Built to be understood.',learnIntro:'Know what runs, where it runs, and what the result means.',realTitle:'Connect your own Tesla',realText:"Start the local Python bridge, register a Tesla application, authorize your vehicle and pair the application's virtual key. The official Tesla command proxy signs commands. Your access token stays in the bridge process.",readSetup:'Read the setup guide ↗',liveNote:'The public demo runs a simulation. Live mode requires your own Tesla API access, scopes, paired key and HTTPS command proxy. Tesla may charge for API usage.',decodeTitle:'From four bytes to a value',decodeText:'In our fictional desk sensor, D7 00 is the signed little-endian integer 215. The DBC scales it by 0.1: 21.5 °C. An ID gets its meaning from the bus and the matching dictionary.',architecture:'Explore the architecture ↗',heritageTitle:'Learn from the ecosystem',heritageText:'Flipper shows useful diagnostics on a small screen. S3XY-candump makes recordings portable. DBC projects describe signals. Fleet Telemetry publishes authorized fields. MuseCAN brings these ideas into an original owner workspace.',sources:'Sources & acknowledgments ↗',contributeTitle:'Make the next step better',contributeText:'Help with documented log formats, synthetic regression samples, language improvements, or verified command compatibility. Every reported result should include its tool and firmware context.',issueLink:'Suggest an improvement ↗',scopeNote:'MuseCAN v0.1 is an independent desktop tool. Live vehicle compatibility is awaiting owner validation. FSD bypass and driver-monitoring changes are outside this release.',sourceCode:'Open source, open to ideas ↗',liveAction:'LIVE VEHICLE ACTION',cancel:'Cancel',send:'Send to vehicle',all:'All channels',emptyActivity:'Your actions and their results will appear here.',demo:'DEMO',live:'LIVE',connectedDemo:'Connected to the local simulator. No vehicle is contacted.',connectedLive:'Connected to your local bridge. Actions below will be sent to your Tesla.',setupHint:'Start python bridge/server.py, then open http://127.0.0.1:8765 to connect.',locked:'Locked',unlocked:'Unlocked',unavailable:'Unavailable',success:'Completed',rejected:'Rejected',failed:'Failed',simulated:'Simulated',simulatedHint:'Local simulation; no vehicle was contacted.',noVehicle:'No authorized vehicles returned.',confirm:'Send this action to the selected vehicle?',sampleLoaded:'Synthetic recording and dictionary loaded.',fileLimit:'Choose a file smaller than 8 MiB.',exportEmpty:'No decoded signals to export.',unknown:'unmatched',length:'length mismatch',skipped:'skipped',unbound:'other channel',rows:'Showing',of:'of',observations:'Observations',csvHint:'CSV timestamps use the selected unit; verify it with the recording tool.',truncated:'Frame limits and import errors are listed below.',finite:'Enter a number within the displayed range.',timeAxis:'Elapsed from first point (s)',min:'Min',max:'Max',last:'Last',points:'points',chartNote:'Line connects recorded samples; no inferred measurements.',notReady:'Connect and choose an authorized vehicle first.',connectionLost:'Bridge request failed. Check the local server before retrying.',tooManyChannels:'Multiple channels found. The dictionary is bound to the first channel; choose the correct bus.',loading:'Reading local file…',refreshTitle:'Refresh vehicle state',waiting:'Waiting for vehicle response…',stateError:'Status unavailable; refresh to retry.'
    },
    zh: {
      workspace:'工作空间',tesla:'Tesla 操作台',explorer:'CAN 分析',learn:'使用与开发',local:'本机运行，属于你。',sidebarNote:'为车主和开发者打造，逐步理解你的车。',onDevice:'数据在本机处理',owners:'为 TESLA 车主打造',headline:'你的 Tesla，由你掌握。',intro:'常用操作，清楚反馈。一个属于你的工作空间。',connect:'连接本机桥接服务 ↗',demoNotice:'当前是一辆模拟车辆，点击操作不会联系真实车辆。',setup:'接入自己的 Tesla →',yourVehicle:'你的车辆',vehicle:'车辆',limit:'充电上限',cabin:'车内',charging:'充电',refresh:'刷新状态 ↻',controls:'日常操作，触手可及。',manual:'由你点击，才会执行。',access:'门锁与寻车',accessHint:'锁车、寻车，在这里完成。',lock:'锁车',unlock:'解锁',flash:'闪灯',horn:'鸣笛',wake:'唤醒车辆 ↗',climate:'空调',climateHint:'提前准备舒适的车内温度。',target:'目标温度',set:'设置',climateOn:'开启空调',stop:'停止',chargeTitle:'充电管理',chargeHint:'为下一段路程做好准备。',startCharge:'开始充电',openPort:'打开充电口',closePort:'关闭充电口',activity:'操作记录',clear:'清空',forDevelopers:'为好奇的开发者打造',explorerTitle:'从字节里，找到信号。',explorerIntro:'导入原始记录，读出数据含义。文件在本机处理。',sample:'加载示例',logImport:'拖入一份记录',dbcImport:'添加 DBC 字典',bindBus:'字典用于哪条通道',csvTime:'CSV 时间单位',clock:'时钟起点',report:'导出分析报告',export:'导出解码 CSV ↗',mappingNote:'通道标签由采集器决定。对比记录前，请确认总线映射和时钟起点。',frames:'原始帧',decoded:'已解码帧',unmatched:'未匹配／长度异常',signals:'信号种类',signalTrace:'信号曲线',chartEmpty:'导入记录和对应的 DBC 后，在这里查看信号。',frameStream:'原始帧列表',time:'时间（秒）',channel:'通道',bytes:'数据字节',message:'消息',result:'解码结果',issues:'导入观察记录',search:'按 ID 或消息名筛选',learnTitle:'每一步，都有据可循。',learnIntro:'了解功能在哪里运行，结果意味着什么。',realTitle:'连接自己的 Tesla',realText:'运行本地 Python 桥接服务，注册 Tesla 开发者应用，完成车辆授权并配对应用虚拟钥匙。实车命令交由 Tesla 官方命令代理签名，访问 Token 留在本机桥接进程里。',readSetup:'阅读实车接入指南 ↗',liveNote:'公开演示使用模拟车辆。实车需要你自己的 Tesla API 权限、对应作用域、配对钥匙和 HTTPS 命令代理。Tesla API 可能产生费用。',decodeTitle:'四个字节，怎样变成读数',decodeText:'在虚构的桌面传感器里，D7 00 是小端有符号整数 215。DBC 将它乘以 0.1，得到 21.5°C。ID 的含义来自它所在的总线和对应字典。',architecture:'阅读架构与扩展方法 ↗',heritageTitle:'借鉴生态里的好思路',heritageText:'Flipper 把诊断信息展示在小屏幕上；S3XY-candump 让记录便于携带；DBC 项目描述信号；Fleet Telemetry 推送授权字段。MuseCAN 用原创代码把这些思路融入车主工作空间。',sources:'来源与致谢 ↗',contributeTitle:'一起完善下一步',contributeText:'欢迎补充有文档依据的日志格式、合成回归样本、中英文内容和经过验证的命令适配结果。报告应保留工具与固件背景。',issueLink:'提出改进建议 ↗',scopeNote:'MuseCAN v0.1 是独立桌面工具，实车适配仍待车主验证。首版不提供 FSD 绕过和驾驶员监测修改。',sourceCode:'代码公开，欢迎好想法 ↗',liveAction:'真实车辆操作',cancel:'取消',send:'发送到车辆',all:'全部通道',emptyActivity:'你的操作和执行结果会出现在这里。',demo:'演示',live:'实车',connectedDemo:'已连接本机模拟器，操作不会联系真实车辆。',connectedLive:'已连接本机桥接服务，下面的操作将发往你的 Tesla。',setupHint:'请运行 python bridge/server.py，再打开 http://127.0.0.1:8765 连接。',locked:'已锁车',unlocked:'已解锁',unavailable:'不可用',success:'已完成',rejected:'被拒绝',failed:'失败',simulated:'模拟成功',simulatedHint:'仅在本机模拟，未联系真实车辆。',noVehicle:'没有返回已授权的车辆。',confirm:'将此操作发送到当前选择的真实车辆？',sampleLoaded:'已载入合成记录和字典。',fileLimit:'请选择小于 8 MiB 的文件。',exportEmpty:'还没有可导出的解码信号。',unknown:'未匹配',length:'长度异常',skipped:'已跳过',unbound:'其他通道',rows:'显示',of:'／',observations:'观察',csvHint:'CSV 按所选时间单位解释，请与采集工具核对。',truncated:'导入异常和帧数限制在下方列出。',finite:'请输入界面范围内的数值。',timeAxis:'距首个数据点的秒数',min:'最小',max:'最大',last:'最新',points:'个数据点',chartNote:'折线连接已记录的样本，不推算额外测量值。',notReady:'请先连接并选择已授权车辆。',connectionLost:'桥接请求失败，请检查本机服务后重试。',tooManyChannels:'发现多条通道，字典先绑定首条。请核对并选择正确总线。',loading:'正在读取本机文件…',refreshTitle:'刷新车辆状态',waiting:'正在等待车辆响应…',stateError:'状态不可用，请刷新重试。'
    }
  };
  let saved; try { saved = localStorage.getItem('muse-language'); } catch (_) { /* file or private mode */ }
  let lang = saved || (navigator.language.startsWith('zh') ? 'zh' : 'en');
  if (!words[lang]) lang = 'en';
  const t = name => words[lang][name] || name;
  const model = { mode:'demo', bridge:false, session:'', vehicle:window.MuseDemo.vehicle(), entries:[], busy:false, dbc:null, log:{frames:[],issues:[],format:'empty'}, analysis:{points:[],rows:[],counts:{}}, telemetry:null, logText:'', logName:'', dbcName:'', logSource:null, dbcSource:null, issues:[], signalKey:'' };
  const commandNames = {door_lock:'lock',door_unlock:'unlock',flash_lights:'flash',honk_horn:'horn',wake_up:'wake',auto_conditioning_start:'climateOn',auto_conditioning_stop:'stop',set_temps:'target',charge_start:'startCharge',charge_stop:'stop',set_charge_limit:'limit',charge_port_door_open:'openPort',charge_port_door_close:'closePort'};
  function language() {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
    $('language').textContent = lang === 'en' ? '简体中文' : 'English';
    $('frame-search').placeholder = t('search');
    const csvUnits = lang === 'zh' ? ['微秒（µs）','毫秒（ms）','秒（s）'] : ['Microseconds (µs)','Milliseconds (ms)','Seconds (s)'];
    [...$('csv-unit').options].forEach((option, index) => { option.textContent = csvUnits[index]; });
    const clocks = lang === 'zh' ? ['未指定','经过时间','Unix 时间'] : ['Unspecified','Elapsed','Unix time'];
    [...$('clock').options].forEach((option,index) => { option.textContent = clocks[index]; });
    $('bus-filter').options[0].textContent = t('all');
    $('tesla-doc').href = `docs/tesla.${lang === 'zh' ? 'zh-CN' : 'en'}.html`;
    $('architecture-doc').href = `docs/architecture.${lang === 'zh' ? 'zh-CN' : 'en'}.html`;
    setView(); renderVehicle(); renderActivity(); renderAnalysis();
  }
  function setView() {
    const name = ['tesla','explorer','learn'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'tesla';
    document.querySelectorAll('.view').forEach(el => { el.hidden = el.id !== 'view-' + name; });
    document.querySelectorAll('[data-view]').forEach(el => { el.classList.toggle('active', el.dataset.view === name); if (el.dataset.view === name) el.setAttribute('aria-current','page'); else el.removeAttribute('aria-current'); });
    $('page-name').textContent = t(name); document.title = `MuseCAN Studio · ${t(name)}`;
  }
  let toastTimer;
  function toast(message) { $('toast').textContent=message; $('toast').hidden=false; clearTimeout(toastTimer); toastTimer=setTimeout(() => {$('toast').hidden=true;},6500); }
  function entry(action, result, detail='') { model.entries.unshift({action,result,detail,time:new Date()}); model.entries=model.entries.slice(0,30); renderActivity(); }
  function renderActivity() {
    $('activity-log').replaceChildren();
    if (!model.entries.length) { const p=document.createElement('p'); p.className='activity-empty';p.textContent=t('emptyActivity');$('activity-log').append(p);return; }
    for (const item of model.entries) {
      const row=document.createElement('div');row.className='activity-row';
      const time=document.createElement('time');time.textContent=item.time.toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'});
      const body=document.createElement('div');body.textContent=t(commandNames[item.action] || item.action);
      if(item.detail){const hint=document.createElement('p');hint.textContent=item.detail;body.append(hint);}
      const tag=document.createElement('span');tag.className='tag'+(['failed','rejected'].includes(item.result)?' error':'');tag.textContent=t(item.result);
      row.append(time,body,tag);$('activity-log').append(row);
    }
  }
  function renderVehicle() {
    const v=model.vehicle, live=model.mode==='live';
    $('mode-pill').textContent=t(live?'live':'demo');$('mode-pill').classList.toggle('live',live);
    $('mode-text').textContent=t(live?'connectedLive':model.bridge?'connectedDemo':'demoNotice');
    $('battery').textContent=Number.isFinite(v?.battery_level)?v.battery_level:'—';
    $('battery-fill').setAttribute('width',Math.max(0,Math.min(44,(v?.battery_level||0)*.44)));
    $('hero-limit').textContent=Number.isFinite(v?.charge_limit_soc)?v.charge_limit_soc+'%':'—';
    $('inside-temp').textContent=Number.isFinite(v?.inside_temp)?v.inside_temp+'°':'—';
    $('lock-state').textContent=v?.locked===true?t('locked'):v?.locked===false?t('unlocked'):t('unavailable');
    const chargeTranslations={Charging:'正在充电',Stopped:'已停止',Disconnected:'未连接',Complete:'充电完成',NoPower:'无电源'};
    $('charge-state').textContent=v?.charging_state?(lang==='zh'?(chargeTranslations[v.charging_state]||v.charging_state):v.charging_state):'—';
    $('online-state').textContent=(live?'Tesla':t('demo'))+' · '+(v?.state||t('unavailable'));
    document.querySelectorAll('[data-command]').forEach(button=>{button.disabled=model.busy || (live && (!model.bridge || !v?.vin));});
  }
  async function api(path,body) {
    const controller=new AbortController(); const timeout=setTimeout(()=>controller.abort(),40000);
    try {
      const response=await fetch('/api/'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json','X-MuseCAN-Session':model.session}:{},body:body?JSON.stringify(body):undefined,signal:controller.signal,credentials:'same-origin',cache:'no-store'});
      const data=await response.json(); if(!response.ok)throw new Error(data.error||`HTTP ${response.status}`); return data;
    } catch(error){if(error.name==='AbortError')throw new Error('Request timed out; refresh state before retrying an action.');throw error;}
    finally{clearTimeout(timeout);}
  }
  function busy(value){model.busy=value;document.body.classList.toggle('busy',value);$('connect').disabled=value;$('refresh').disabled=value;renderVehicle();}
  async function connect() {
    if (!['127.0.0.1','localhost'].includes(location.hostname)||location.protocol!=='http:'){location.hash='learn';toast(t('setupHint'));return;}
    busy(true);
    try{
      const health=await api('health');model.mode=health.mode;model.session=health.session;model.bridge=false;
      model.vehicle=null; renderVehicle();
      const {vehicles}=await api('vehicles');$('vehicle-select').replaceChildren();
      if(!Array.isArray(vehicles)||!vehicles.length)throw new Error(t('noVehicle'));
      for(const v of vehicles){const option=document.createElement('option');option.value=v.vin;option.textContent=v.display_name+' · '+v.vin.slice(-6);$('vehicle-select').append(option);}
      model.bridge=true;model.vehicle=(await api('state/'+encodeURIComponent(vehicles[0].vin))).state;
      $('charge-limit').value=model.vehicle.charge_limit_soc??80;$('temperature').value=model.vehicle.driver_temp_setting??21;
      toast(t(model.mode==='live'?'connectedLive':'connectedDemo'));
    }catch(error){model.bridge=false;toast(error.message||t('connectionLost'));}
    finally{busy(false);}
  }
  function simulate(command,params){const v=model.vehicle;if(command==='door_lock')v.locked=true;if(command==='door_unlock')v.locked=false;if(command==='set_temps')v.driver_temp_setting=params.driver_temp;if(command==='set_charge_limit')v.charge_limit_soc=params.percent;if(command==='auto_conditioning_start')v.is_climate_on=true;if(command==='auto_conditioning_stop')v.is_climate_on=false;if(command==='charge_start'){v.charging_state='Charging';v.charger_power=7;}if(command==='charge_stop'){v.charging_state='Stopped';v.charger_power=0;}}
  async function confirm(command,params){
    $('confirm-title').textContent=t(commandNames[command]);
    $('confirm-details').textContent=t('confirm')+' '+$('vehicle-select').selectedOptions[0]?.textContent+' '+(Object.keys(params).length?JSON.stringify(params):'');
    $('command-dialog').returnValue='cancel';
    return new Promise(resolve=>{$('command-dialog').addEventListener('close',()=>resolve($('command-dialog').returnValue==='confirm'),{once:true});$('command-dialog').showModal();});
  }
  async function command(command){
    if(model.busy)return;const params={};
    if(command==='set_temps'){const value=Number($('temperature').value);if(!$('temperature').value||!Number.isFinite(value)||value<15||value>28){toast(t('finite'));return;}params.driver_temp=value;params.passenger_temp=value;}
    if(command==='set_charge_limit'){const value=Number($('charge-limit').value);if(!$('charge-limit').value||!Number.isInteger(value)||value<50||value>100){toast(t('finite'));return;}params.percent=value;}
    if(model.mode==='live'&&(!model.bridge||!model.vehicle?.vin)){toast(t('notReady'));return;}
    if(model.mode==='live'&&!(await confirm(command,params)))return;
    busy(true);
    try{
      if(model.bridge){
        const data=await api('command',{vin:model.vehicle.vin,command,parameters:params});
        const result=data.execution;
        if(!result||typeof result.result!=='boolean')throw new Error('Missing execution result');
        entry(command,result.result?(model.mode==='live'?'success':'simulated'):'rejected',model.mode==='demo'?t('simulatedHint'):result.reason);
        if(result.result){try{model.vehicle=(await api('state/'+encodeURIComponent(model.vehicle.vin))).state;}catch(error){model.vehicle={vin:model.vehicle.vin,state:'unavailable'};toast(t('stateError'));}}
      }else{simulate(command,params);entry(command,'simulated',t('simulatedHint'));}
    }catch(error){entry(command,'failed',error.message);toast(error.message);}
    finally{busy(false);}
  }
  async function refresh(){if(model.busy)return;if(!model.bridge){renderVehicle();entry('refreshTitle','simulated',t('simulatedHint'));return;}busy(true);try{model.vehicle=(await api('state/'+encodeURIComponent($('vehicle-select').value))).state;entry('refreshTitle',model.mode==='live'?'success':'simulated');}catch(error){model.vehicle={vin:$('vehicle-select').value,state:'unavailable'};entry('refreshTitle','failed',error.message);}finally{busy(false);}}
  const pointKey=p=>`${p.bus}/${p.id===null?'telemetry':C.hex(p.id)}/${p.message}/${p.name}`;
  function parseRecording(){
    if(!model.logText)return;
    if(/\.(jsonl|json)$/i.test(model.logName)){model.telemetry=C.parseTelemetry(model.logText);model.log={frames:[],issues:[],format:'jsonl'};}
    else{model.telemetry=null;model.log=C.parseLog(model.logText,{csvTimeUnit:$('csv-unit').value,clock:$('clock').value});}
    const selected=$('bus-filter').value,buses=[...new Set(model.log.frames.map(frame=>frame.bus))];$('bus-filter').replaceChildren();
    const all=new Option(t('all'),'*');$('bus-filter').add(all);buses.forEach(bus=>$('bus-filter').add(new Option(bus,bus)));
    $('bus-filter').value=buses.includes(selected)?selected:buses.length>1?buses[0]:'*';
    if(buses.length>1&&selected==='*')toast(t('tooManyChannels'));
    recalculate();
  }
  function recalculate(){model.analysis=model.telemetry?{points:model.telemetry.points,rows:[],counts:{}}:C.analyze(model.log,model.dbc,$('bus-filter').value);renderAnalysis();}
  function renderAnalysis(){
    $('stat-frames').textContent=model.log.frames.length.toLocaleString();$('stat-decoded').textContent=(model.analysis.counts.decoded||0).toLocaleString();$('stat-unknown').textContent=((model.analysis.counts.unknown||0)+(model.analysis.counts.length||0)).toLocaleString();
    const groups=new Map();for(const p of model.analysis.points){const k=pointKey(p);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p);}
    $('stat-signals').textContent=groups.size.toLocaleString();
    const selection=$('signal-select').value||model.signalKey;$('signal-select').replaceChildren();for(const[k,points]of groups){const p=points[0];$('signal-select').add(new Option(`${p.name} ${p.unit?'('+p.unit+')':''} · ${p.bus}`,k));}if(groups.has(selection))$('signal-select').value=selection;
    model.signalKey=$('signal-select').value;
    renderChart(groups.get(model.signalKey)||[]);renderFrames();
    const observations=[...model.log.issues,...(model.telemetry?.issues||[])];
    if(model.log.format==='csv')observations.unshift({reason:t('csvHint')});
    if(model.analysis.points.some(p=>!p.precise))observations.push({reason:'Integers beyond JavaScript safe precision are exported as raw strings, with an empty physical value.'});
    $('issue-count').textContent=observations.length;$('issue-list').replaceChildren();
    for(const issue of observations){const p=document.createElement('p');p.textContent=(issue.line?`Line ${issue.line}: `:'')+issue.reason;$('issue-list').append(p);}
    if(!observations.length){const p=document.createElement('p');p.textContent='—';$('issue-list').append(p);}
  }
  const svgNS='http://www.w3.org/2000/svg';
  function svgElement(name,attrs,text){const el=document.createElementNS(svgNS,name);for(const[k,v]of Object.entries(attrs))el.setAttribute(k,v);if(text!==undefined)el.textContent=text;return el;}
  function renderChart(all){
    $('chart').replaceChildren();const points=all.filter(p=>p.value!==null&&Number.isFinite(p.value)).sort((a,b)=>a.time-b.time);
    if(!points.length){const p=document.createElement('p');p.textContent=t('chartEmpty');$('chart').append(p);return;}
    const values=points.map(p=>p.value);let min=Infinity,max=-Infinity;values.forEach(v=>{min=Math.min(min,v);max=Math.max(max,v);});
    const span=max-min||1,low=min-span*.12,high=max+span*.12;
    const first=points[0].time,last=points.at(-1).time,duration=last-first||1;
    const x=t=>58+(t-first)/duration*695,y=v=>195-(v-low)/(high-low)*164;
    const svg=svgElement('svg',{viewBox:'0 0 790 240',role:'img','aria-label':points[0].name+' '+t('signalTrace')});
    for(let i=0;i<5;i++){const v=low+(high-low)*i/4,yp=y(v);svg.append(svgElement('line',{x1:58,x2:753,y1:yp,y2:yp,class:'gridline'}));svg.append(svgElement('text',{x:48,y:yp+3,'text-anchor':'end'},Number(v.toPrecision(4)).toString()));const tm=first+(last-first)*i/4;svg.append(svgElement('text',{x:x(tm),y:216,'text-anchor':'middle'},(tm-first).toFixed(1)));}
    // Min/max envelopes preserve short spikes while limiting SVG complexity.
    const sampled=[];const bucket=Math.max(1,Math.ceil(points.length/700));
    for(let i=0;i<points.length;i+=bucket){const group=points.slice(i,i+bucket);const lo=group.reduce((a,b)=>a.value<b.value?a:b),hi=group.reduce((a,b)=>a.value>b.value?a:b);sampled.push(...[...new Set([group[0],lo,hi,group.at(-1)])].sort((a,b)=>a.time-b.time));}
    const coordinates=sampled.map(p=>[x(p.time).toFixed(2),y(p.value).toFixed(2)].join(','));
    svg.append(svgElement('polyline',{points:coordinates.join(' '),class:'trace'}));
    if(points.length===1)svg.append(svgElement('circle',{cx:x(first),cy:y(points[0].value),r:4,fill:'#50805b'}));
    svg.append(svgElement('text',{x:405,y:237,'text-anchor':'middle'},t('timeAxis')));
    $('chart').append(svg);
    const meta=document.createElement('div');meta.className='chart-meta';for(const[label,value]of [[t('min'),min],[t('max'),max],[t('last'),points.at(-1).value]]){const span=document.createElement('span');span.textContent=label+' ';const strong=document.createElement('strong');strong.textContent=Number(value.toPrecision(7))+' '+points[0].unit;span.append(strong);meta.append(span);}const count=document.createElement('span');count.textContent=points.length+' '+t('points');meta.append(count);$('chart').append(meta);
  }
  function renderFrames(){
    const search=$('frame-search').value.toLowerCase();const rows=model.analysis.rows.filter(row=>(C.hex(row.id)+' '+row.message).toLowerCase().includes(search));$('frame-body').replaceChildren();
    for(const row of rows.slice(0,120)){const tr=document.createElement('tr');const cells=[row.time.toFixed(6),row.bus,C.hex(row.id),row.data.map(b=>b.toString(16).padStart(2,'0')).join(' ').toUpperCase(),row.message||'—',t(row.status)];cells.forEach((value,index)=>{const td=document.createElement('td');td.textContent=value;if([0,2,3].includes(index))td.className='mono';tr.append(td);});$('frame-body').append(tr);}
    $('table-foot').textContent=`${t('rows')} ${Math.min(rows.length,120)} ${t('of')} ${rows.length}`;
  }
  async function importFile(file,type){
    if(!file)return;if(file.size>8*1024*1024){toast(t('fileLimit'));return;}toast(t('loading'));
    try{
      const bytes=await file.arrayBuffer();
      const text=new TextDecoder('utf-8').decode(bytes);
      const source=await fingerprint(file.name,bytes);
      if(type==='dbc'){const parsed=C.parseDBC(text);model.dbc=parsed;model.dbcName=file.name;model.dbcSource=source;$('dbc-label').textContent=file.name+` · ${parsed.messages.length} messages`;recalculate();}
      else{model.logText=text;model.logName=file.name;model.logSource=source;$('log-label').textContent=file.name;parseRecording();}
      $('toast').hidden=true;
    }catch(error){toast(error.message);}
  }
  async function loadSample(){
    const encoder=new TextEncoder();
    const sources=await Promise.all([fingerprint('synthetic.dbc',encoder.encode(window.MuseDemo.dbc)),fingerprint('synthetic.log',encoder.encode(window.MuseDemo.recording()))]);
    [model.dbcSource,model.logSource]=sources;
model.dbc=C.parseDBC(window.MuseDemo.dbc);model.dbcName='synthetic.dbc';model.logText=window.MuseDemo.recording();model.logName='synthetic.log';$('dbc-label').textContent='synthetic.dbc · 2 messages';$('log-label').textContent='synthetic.log · synthetic desk sensor';$('clock').value='elapsed';parseRecording();toast(t('sampleLoaded'));}
  async function fingerprint(name,bytes){
    let sha256=null;
    if(window.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',bytes);sha256=[...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('');}
    return {name,bytes:bytes.byteLength,sha256};
  }
  function saveFile(content,type,name){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  function sessionReport(){
    const report={schema:'musecan-session/v1',version:'0.1.0',createdAt:new Date().toISOString(),sources:{recording:model.logSource,dictionary:model.dbcSource},format:model.log.format,csvTimeUnit:$('csv-unit').value,clockOrigin:$('clock').value,dictionaryBus:$('bus-filter').value,counts:{frames:model.log.frames.length,signalPoints:model.analysis.points.length,...model.analysis.counts},issues:[...model.log.issues,...(model.telemetry?.issues||[])]};
    saveFile(JSON.stringify(report,null,2)+'\n','application/json;charset=utf-8','musecan-session.json');
  }
  function download(){if(!model.analysis.points.length){toast(t('exportEmpty'));return;}const blob=new Blob([C.exportCSV(model.analysis.points)],{type:'text/csv;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='musecan-signals.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  $('language').addEventListener('click',()=>{lang=lang==='en'?'zh':'en';try{localStorage.setItem('muse-language',lang);}catch(_){}language();});
  window.addEventListener('hashchange',()=>{setView();window.scrollTo(0,0);});
  $('connect').addEventListener('click',connect);$('refresh').addEventListener('click',refresh);$('vehicle-select').addEventListener('change',refresh);
  document.querySelectorAll('[data-command]').forEach(button=>button.addEventListener('click',()=>command(button.dataset.command)));
  $('clear-activity').addEventListener('click',()=>{model.entries=[];renderActivity();});
  for(const type of ['log','dbc']){const zone=$(type+'-zone');$(type+'-file').addEventListener('change',event=>importFile(event.target.files[0],type));zone.addEventListener('dragover',event=>{event.preventDefault();zone.classList.add('dragging');});zone.addEventListener('dragleave',()=>zone.classList.remove('dragging'));zone.addEventListener('drop',event=>{event.preventDefault();zone.classList.remove('dragging');importFile(event.dataTransfer.files[0],type);});}
  $('report').addEventListener('click',sessionReport);$('sample').addEventListener('click',loadSample);$('export').addEventListener('click',download);$('bus-filter').addEventListener('change',recalculate);$('csv-unit').addEventListener('change',parseRecording);$('clock').addEventListener('change',parseRecording);$('signal-select').addEventListener('change',renderAnalysis);$('frame-search').addEventListener('input',renderFrames);
  language();
})();

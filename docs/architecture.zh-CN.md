# 架构与扩展指南

[中文首页](../README.zh-CN.md) · [English](architecture.en.md) · [实车接入](tesla.zh-CN.md)

MuseCAN 把车主界面、离线信号解码与已授权车辆传输分开。静态应用不依赖 Python；Python 提供本机模拟器或 Fleet API 实车传输层，不接受浏览器传入任意接口地址。

```mermaid
flowchart LR
  Files[本地日志 + DBC / JSONL] --> Decoder[原创 JavaScript 解码器]
  Decoder --> UI[双语浏览器工作台]
  UI -->|同源、明确请求| Bridge[本地 Python 桥]
  Bridge -->|读取状态| Fleet[Tesla Fleet API]
  Bridge -->|允许的控制命令| Proxy[官方 HTTPS 签名代理]
  Proxy --> Fleet
```

## 代码地图

| 文件 | 职责 |
| --- | --- |
| `index.html`、`assets/style.css` | 响应式界面、实车确认框、原创插图 |
| `src/app.js` | 中英文、文件导入、来源记录、曲线、模拟和控制桥交互 |
| `src/core.js` | 独立 UMD 模块：日志/DBC/遥测解析、字节解码和 CSV 导出；浏览器和 Node 共用 |
| `src/demo.js` | 原创虚构桌面传感器字典、录制样本及模拟车辆 |
| `bridge/server.py` | Python 标准库 HTTP 服务、本地会话、模拟器及有限范围的 Tesla 传输 |
| `tests/` | 解码回归用例、本地真实 HTTP 及模拟实车传输测试 |
| `tools/smoke_ui.py` | 可选 Playwright 检查，不访问真实车辆 |
| `tools/verify_dbc.py` | 使用外部 DBC 和生成字节，与 cantools 做数学交叉校验 |
| `tools/check_project.py` | 本地文档和资源链接检查 |
| `examples/` | 可分享的合成输入，不是真车流量 |

运行应用无需 JavaScript 包或额外 Python 依赖。Node 用于开发测试。Playwright、cantools 是可选开发工具，不属于交付应用或车辆命令协议。

## 车辆控制链路

初始状态由浏览器模拟全部操作。点击连接后，同源请求 `/api/health`、`/api/vehicles` 及所选车辆状态，返回的模式决定 DEMO/LIVE 显示。实车操作必须在原生确认框中确认才发送 POST。

令牌保留在本地桥。状态通过校验证书的 Fleet API GET 读取，允许的命令 POST 转发给官方本地 HTTPS 签名代理。不跟随跳转、不继承环境 HTTP 代理。车辆必须来自本会话的授权列表；命令互斥锁和至少两秒间隔阻止重叠下发。命令响应必须提供布尔执行结果：false 表示拒绝，缺少结果表示错误。

仅在连接、选车、手动刷新和命令成功后读取状态。尚无轮询、自动唤醒、令牌续期或后台任务。状态读取失败后清空当前读数，避免把旧值当成最新值。官方限流和费用依然适用。

本地桥只提供白名单内的公开资源，校验 Host/Origin，POST 需要会话头，不开放 CORS。它用于可信本机用户，不是面向公网的认证服务。Pages 发布内容仅包含静态模拟器和离线分析器。

## 格式与限制

**浏览器输入限制：** 每文件 8 MiB，最多 40,000 条有效 CAN 帧，最多保留 100 条普通行错误，另可有帧数上限提示。表格只显示筛选后前 120 行；SVG 曲线按最小值/最大值包络抽取绘图点。解析在主线程运行，较长日志或密集字典仍可能短暂阻塞。遥测受文件大小限制，不套用 CAN 帧数上限。

| 输入 | 支持范围与解释 |
| --- | --- |
| candump 紧凑格式 | `(秒) 通道 ID#HEX`、CAN FD 的 `ID##flagsHEX`、RTR/错误帧识别；扩展 ID 使用八位十六进制 |
| candump 方括号格式 | 可选 `(秒)`、通道、ID、`[长度]`、空格分隔字节；缺少时间戳记为零，不推测采样时刻 |
| SavvyCAN / Flipper CSV | 表头以 `Time Stamp,` 开始，按 ID/Extended/Bus/LEN/D1…列名读取；可含 Dir；ID 和字节为十六进制 |
| DBC | `BO_`、`SG_`、`VAL_`、对齐的 `SIG_VALTYPE_`；1–64 位有/无符号整数、Intel/Motorola 位序、比例偏移、简单 `M`/`mN` 复用、32/64 位 IEEE 浮点数 |
| JSONL | 每行一个对象，数值 `signals`、可选 `units`；或支持的 protobuf-JSON Payload 中数值 `data[].value` |

字典消息身份区分标准帧和扩展帧；DBC 扩展 ID 需包含 bit31 标志。帧数据长度必须与字典完全一致，远程帧/错误帧跳过。重叠、重复和错误布局阻止字典导入。明确不支持 `SG_MUL_VAL_` 及嵌套/扩展复用；其他未识别元数据忽略。DBC 最小/最大值声明是元数据，不是输出钳位或实车有效性验证。

整数超出 JavaScript 安全范围时，`raw` 保留十进制字符串、`value` 为 null、`precise` 为 false，CSV 不会填入已舍入的曲线数值。枚举文本与数值分开保存。导出会处理 CSV 转义和类似公式的文字字段。

CSV 时间默认按**微秒**解释，可切换毫秒或秒；不影响以秒表示的 candump 时间。**时钟来源**选择只记录解释，不转换时区、不对齐设备时钟；跨设备比较仍需要独立同步依据。

字典绑定使用录制工具通道标签。多通道初次导入默认选择第一个通道并提示，可手动换通道或明确选择全部。这不等于判定连接的是特斯拉哪条物理总线。

遥测支持秒数 `time` 或 ISO 8601 的 `created_at`/`createdAt`。protobuf 值中的数字字符串与其他非数值字段会跳过。不解析二进制 protobuf，不重建丢样，不订阅实时遥测服务，也不核验车辆身份。

```json
{"time":0.0,"signals":{"BatteryPercent":72,"CabinTemperature":23.5},"units":{"BatteryPercent":"%","CabinTemperature":"degC"}}
```

## 可复现的导出

CSV 列为 `time,bus,id,message,name,value,unit,raw,choice,precise`。信号选择器和表格筛选不会裁剪导出；导出包含当前字典绑定下全部解码点，或全部数值遥测点。

JSON 分析报告记录应用/格式版本、导出时间、导入文件名/字节数/SHA-256、输入格式、CSV 单位、声明的时钟来源、通道绑定、计数和导入问题。哈希针对读取的原始文件字节；null 表示浏览器未提供 Web Crypto。报告不包含原始帧、解码值或车辆凭据，但文件名和问题文字仍可能泄露背景，公开前请检查。把来源文件与报告一起保留，方便他人复现。

## 扩展方式

新录制格式放到 `src/core.js`，附格式说明和小型合成回归用例；字节解码保持独立于界面。新增车控命令需提供官方接口依据、白名单/参数检查、中英文界面、模拟传输测试及车主兼容性记录。签名交由 Tesla 维护的代理。

按 [README](../README.zh-CN.md#开发与验证) 运行检查。使用已有 Chrome 时可传 `--browser /path/to/chrome`，保存截图可加 `--screenshots /output/directory`。数学交叉校验针对生成字节，不能作为实车功能验证；预览版需持续明确这一区别。

# Sources & acknowledgments / 来源与致谢

[English home](../README.md) · [中文首页](../README.zh-CN.md)

Reviewed on **2026-12-04**. Revision links below identify the source snapshots used for the review. Official API documentation changes independently; follow Tesla's current instructions when registering an application.

核读日期为 **2026-12-04**。下方固定提交用于说明参考范围；Tesla 官方接口文档会单独更新，注册应用时请遵照当前说明。

## Original work / 原创部分

MuseCAN's interface, browser decoder, plotting, local bridge, synthetic fixtures, bilingual documentation and tests were written for this project. This repository does not bundle upstream firmware, vehicle dictionaries, cantools source, proprietary vehicle recordings or the official signing proxy. MIT covers the original work here; each external project keeps its own license. This is an independent repository, not an official Tesla product.

本项目独立编写界面、浏览器解码器、曲线、本地桥、合成样本、双语文档和测试。不打包上游固件、车辆字典、cantools 源码、私人车辆录制或官方签名代理。MIT 覆盖本仓库原创内容，外部项目遵循各自许可证；本项目不代表 Tesla 官方。

## What informed this project / 借鉴与实际实现

| Reference / 参考 | Idea and actual use / 思路与实际用途 | License / 许可 |
| --- | --- | --- |
| [hypery11/flipper-tesla-fsd](https://github.com/hypery11/flipper-tesla-fsd/tree/a0aa1ec347a9057d04d8f740923ea4d0b49b2556) | Compact diagnostics and explicit device state informed the workspace design. Its firmware/control modifications are not incorporated. / 参考紧凑诊断界面和设备状态表达，未引入其固件或控制修改。 | GPL-3.0 |
| [ElectronicCats/flipper-MCP2515-CANBUS](https://github.com/ElectronicCats/flipper-MCP2515-CANBUS/tree/feda8ae46faadaa37f517562e68bdd608b49f9fc) | Exporter field layout informed the Flipper CSV adapter, including the optional Dir column. / 依据其导出字段适配 CSV，包含可选 Dir 列。 | MIT |
| [tumik/S3XY-candump](https://github.com/tumik/S3XY-candump/tree/a7bff3ccd3b172854edda1ad3923604a0ceb7f93) | Portable recording formats informed import/clock documentation. No live S3XY hardware connector is bundled. / 借鉴可携带录制格式，说明时钟来源；未提供 S3XY 硬件实时连接。 | GPL-3.0 |
| [commaai/opendbc](https://github.com/commaai/opendbc/tree/8bbfd0aadb05de414e01632c0378d71f822ae69f) | External party/vehicle DBCs used for generated-byte decoder comparison only. / 仅用其外部字典做生成字节解码校验。 | MIT |
| [joshwardell/model3dbc](https://github.com/joshwardell/model3dbc/tree/c56c113c353d09b1a5dd57677461f02fe8b7c6ca) | External Model3CAN dictionary used for arithmetic validation; users must supply an appropriate dictionary. / 外部 Model3CAN 字典用于数学验证，用户自行提供匹配字典。 | MIT |
| [cantools/cantools](https://github.com/cantools/cantools/tree/e261a83fa25a5bb6de0e77be6f02c0816873f229) | Optional independent differential oracle; desktop comparison used installed release 45.3.0. / 可选独立交叉校验工具，桌面实验使用 45.3.0。 | MIT |
| [teslamotors/fleet-telemetry](https://github.com/teslamotors/fleet-telemetry/tree/012d543829d47f28ed1c3bedeef25bd2c1a3cd8d) | Public Payload schema informed the numeric JSONL adapter. MuseCAN does not run a Fleet Telemetry server. / 参考公开载荷结构适配数值 JSONL，不部署遥测服务器。 | Apache-2.0 |
| [teslamotors/vehicle-command](https://github.com/teslamotors/vehicle-command/tree/0a582da430c4aca6d397fb6cbed5b4d6bb380125) | External official HTTPS proxy handles live command signing; install and configure separately. / 实车签名交由外部官方 HTTPS 代理，需独立安装配置。 | Apache-2.0 |

These are distinct kinds of reuse: format compatibility, design inspiration, external verification and a runtime protocol integration. They do not mean all upstream features are implemented. No GPL source was copied into the MIT implementation.

格式兼容、设计参考、外部验证与运行时协议接入是不同的关系，不代表上游所有功能已经整合。本仓库 MIT 实现没有复制 GPL 源码。

## Primary documentation / 一手文档

- [Tesla Fleet API authentication and scopes](https://developer.tesla.com/docs/fleet-api/authentication/overview)
- [Third-party OAuth tokens](https://developer.tesla.com/docs/fleet-api/authentication/third-party-tokens)
- [Regions and countries](https://developer.tesla.com/docs/fleet-api/getting-started/regions-countries)
- [Vehicle commands](https://developer.tesla.com/docs/fleet-api/endpoints/vehicle-commands)
- [Virtual-key developer guide](https://developer.tesla.com/docs/fleet-api/virtual-keys/developer-guide)
- [Official command proxy setup](https://github.com/teslamotors/vehicle-command/blob/0a582da430c4aca6d397fb6cbed5b4d6bb380125/README.md)
- [SocketCAN can-utils](https://github.com/linux-can/can-utils)

## Validation record / 验证记录

Local decoder comparison used cantools 45.3.0, a deterministic random seed of 20261204 and three generated payloads per message. Results: 4,461 matching numeric values for Model3CAN, 699 for the party dictionary, 511 for the vehicle dictionary. Invalid randomly chosen multiplexor values were skipped by the independent oracle. No on-car capture or command execution was involved.

本地比较采用 cantools 45.3.0、固定随机种子 20261204，每条消息生成三组载荷；Model3CAN 匹配 4,461 个数值，party 匹配 699，vehicle 匹配 511。随机生成但不合法的复用选择由独立工具跳过。没有进行实车采集或下发操作。

No Tesla trademarks, upstream firmware UI assets or vehicle-specific dictionaries are distributed as MuseCAN assets. The car illustration and project mark are original SVGs. Attribution is not an endorsement by any referenced maintainer.

本项目资源不包含 Tesla 商标图案、上游固件界面素材或车辆专用字典；车身插图和项目标识为原创 SVG。致谢不表示上游维护者背书。

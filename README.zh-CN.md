<div align="center">
  <img src="assets/mark.svg" width="72" alt="MuseCAN 标识">
  <h1>MuseCAN Studio</h1>
  <p><strong>你的 Tesla，由你掌握。</strong><br>在自己电脑上运行的特斯拉车主控制台与 CAN 分析工作台。</p>
  <p><a href="https://elsa-is-my-muse.github.io/muse-can/">在线体验</a> · <a href="README.md">English</a> · <a href="docs/tesla.zh-CN.md">接入自己的特斯拉</a> · <a href="https://github.com/Elsa-is-My-Muse/muse-can/releases">下载</a></p>
</div>

![MuseCAN 特斯拉控制台，画面中的车辆为模拟数据](assets/screenshots/tesla-console.png)

MuseCAN 把车主日常控制与开发者数据分析放进同一个原创工作台：先用模拟车辆体验，通过官方 Fleet API 接入已获车主授权的特斯拉，或者直接在浏览器中分析日志。

项目由 **[Elsa-is-My-Muse](https://github.com/Elsa-is-My-Muse)** 创建和维护，拥有独立的界面、解码器、本地桥和测试。参考项目的思路、实际实现范围与许可证分别记录在[来源与致谢](docs/sources.md)。

**v0.1.0 是预览版。** 离线与模拟流程已测试；实车命令通过 Tesla 官方签名代理转发，**尚未完成实车兼容性验证**。在线演示始终使用模拟数据。实车模式需要车主授权及单独配置 Tesla 开发者应用。

## 已实现的功能

| 工作区 | 本版本能力 |
| --- | --- |
| 特斯拉控制台 | 锁车、解锁、闪灯、鸣笛、唤醒、空调启停、设置温度、充电启停、设置充电上限、充电口开合 |
| 状态读取 | 手动读取电量、充电上限、车内温度、充电及门锁状态，选择已授权车辆 |
| CAN 分析 | 导入 candump、支持格式的 SavvyCAN/Flipper CSV；导入匹配的 DBC、绑定通道、筛选帧、绘制信号曲线 |
| 遥测 | 绘制规范化 JSONL 及受支持 Fleet Telemetry JSON 载荷中的数值字段 |
| 导出 | 解码 CSV，以及包含文件 SHA-256、通道绑定、时间选择和导入问题的分析报告 |
| 双语 | 应用、接入指南与架构说明提供英文和简体中文 |

浏览器资源全部随项目提供，无需前端构建，没有统计脚本和外部字体。可选的 Python 本地桥只使用标准库；Tesla 官方接口和独立签名代理需要各自完成配置。

## 一分钟开始

**直接体验：** 打开[在线演示](https://elsa-is-my-muse.github.io/muse-can/)，或下载发布 ZIP 后双击 `index.html`。先操作模拟车辆，再进入 **CAN 分析 → 加载示例**。示例是虚构的桌面温湿度传感器，方便理解和分享。

**运行本地桥：** 安装 Python 3.10 或更新版本，在项目文件夹打开终端：

```sh
python bridge/server.py
```

打开 `http://127.0.0.1:8765`，点击**连接本地桥**。默认仍为模拟模式，无需 Tesla 凭据。

**连接自己的车辆：** 按[中文接入指南](docs/tesla.zh-CN.md)完成应用注册、车主同意、权限申请、虚拟钥匙配对及 Tesla HTTPS 命令代理配置，再用 `--live` 启动。访问令牌保留在本地桥进程中。本版本尚未提供 OAuth 登录、自动续期功能。Tesla 可能对 Fleet API 使用收费。

## 分析一份日志

1. 在 **CAN 分析**导入 `.log`、受支持 `.csv` 或 `.jsonl`。
2. 原始 CAN 帧需要添加与车辆、总线和固件背景匹配的 DBC。
3. 确认通道、CSV 时间单位与时钟来源。录制工具中的通道编号只是标签，不代表固定的车辆总线。
4. 选择信号，检查曲线和导入问题，导出 CSV 及分析报告。

![使用合成样本的 CAN 分析界面](assets/screenshots/can-explorer.png)

DBC 解码支持有符号整数、Intel/Motorola 位序、比例偏移、枚举、简单复用及对齐的 IEEE 浮点数。超出 JavaScript 安全整数范围的原始数值保留为字符串；扩展复用等未支持语法及异常输入会明确报错。导入新工具格式前请查看[格式范围与限制](docs/architecture.zh-CN.md#格式与限制)。

## 开发与验证

核心检查无需运行 `npm install`。使用 Node.js 20+、Python 3.10+：

```sh
npm run check
npm test
python -m unittest discover -s tests -p "test_*.py" -v
python tools/check_project.py
```

现有 22 项解码/解析测试、15 项本地桥测试。浏览器检查覆盖离线、双语、导入、曲线、导出、手机宽度、本地 HTTP、实车操作确认和命令被拒绝的模拟响应；测试不会向真实车辆下发命令。

```sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python tools/smoke_ui.py
```

还使用 cantools 45.3.0 和三份外部 Tesla DBC 对生成字节进行交叉校验，共匹配 5,671 个数值。这验证解码数学，**不能证明实车信号含义或适配性**。可选的[交叉校验工具](tools/verify_dbc.py)读取自行提供的 DBC；项目不附带车辆字典。

开发者可继续阅读[架构说明](docs/architecture.zh-CN.md)、[贡献指南](CONTRIBUTING.md)、[版本记录](CHANGELOG.md)与[上游来源](docs/sources.md)。

## 后续值得建设的方向

- 积累包含车型、固件、地区、代理版本的车主验证记录。
- 增加本地 OAuth 引导、令牌续期和清楚的凭据存储机制。
- 增加有文档的录制工具适配，改善长日志性能。
- 改善键盘无障碍操作，扩展遥测字段支持。

欢迎用可复现的使用需求提交 Issue。Star 能帮助更多人发现项目，持续可验证的功能才是项目长期价值。

MuseCAN 独立于 Tesla, Inc.；车辆操作受官方接口、权限、固件与车辆在线情况影响。本版本支持上述车主控制与离线分析，不提供付费驾驶功能解锁或驾驶员监控修改。[MIT 许可证](LICENSE)。

# 接入自己的特斯拉

[中文首页](../README.zh-CN.md) · [English](tesla.en.md)

本指南对应 v0.1.0 已实现的实车适配层。**实车兼容性尚待车主验证**；离线模拟、HTTP 模拟响应测试不能证明某款车辆已适配。

## 先确认模拟模式

运行 `python bridge/server.py`，打开 `http://127.0.0.1:8765`，点击**连接本地桥**。标识仍为 **DEMO**，无需账号、令牌或车辆。GitHub Pages 在线演示、双击 `index.html` 也会运行浏览器模拟器。

实车控制要求从本地桥打开页面，且本地桥明确以 `--live` 启动。实车请求失败会显示失败或拒绝，不会切换成模拟成功。

## 准备车主授权

以下是需要单独完成的外部配置，请以 Tesla 当前文档为准。MuseCAN 本版本没有代办开发者账号、OAuth 登录或钥匙配对流程。

1. 在 Tesla 开发者平台[注册 Fleet API 应用](https://developer.tesla.com/docs/fleet-api/getting-started/what-is-fleet-api)，配置自己的域名、回调地址，并完成所需地区的合作方注册。
2. 查阅[认证与权限](https://developer.tesla.com/docs/fleet-api/authentication/overview)：读取状态使用 `vehicle_device_data`，一般控制使用 `vehicle_cmds`，充电控制使用 `vehicle_charging_cmds`。按实际需要申请，缺少权限会导致对应操作失败。
3. 按[第三方令牌流程](https://developer.tesla.com/docs/fleet-api/authentication/third-party-tokens)取得车主同意的访问令牌，使用正确的 [API 地区](https://developer.tesla.com/docs/fleet-api/getting-started/regions-countries)。本版本通过环境变量读取令牌，暂不自动续期。
4. 生成应用签名密钥，遵照[虚拟钥匙开发指南](https://developer.tesla.com/docs/fleet-api/virtual-keys/developer-guide)，把应用**公钥**放到注册域名要求的 well-known 地址，再由车主通过官方流程配对。应用私钥放在项目文件夹以外。
5. 安装并运行官方 [teslamotors/vehicle-command HTTPS 代理](https://github.com/teslamotors/vehicle-command)。签名和协议细节交由官方实现。应用签名私钥和本地 HTTPS 证书私钥是两组不同的密钥。

账号、应用和车辆需满足官方控制要求；使用受官方条款、费用、固件和车辆权限限制。具体参数见[车辆命令文档](https://developer.tesla.com/docs/fleet-api/endpoints/vehicle-commands)。

## 启动官方命令代理

按上游文档安装 `tesla-http-proxy`，在仓库以外的私有配置目录准备：

- 已与车辆配对的应用签名私钥，示例名 `fleet-key.pem`。
- localhost HTTPS 证书和服务器私钥，示例名 `tls-cert.pem`、`tls-key.pem`。
- 证书签发 CA；若为自签名证书，则把该证书自身交给 MuseCAN 的 `TESLA_PROXY_CA`。

本地开发可用支持 `-addext` 的 OpenSSL 生成包含 localhost/IP 的证书：

```sh
openssl req -x509 -nodes -newkey ec -pkeyopt ec_paramgen_curve:secp384r1 -subj "/CN=localhost" -keyout tls-key.pem -out tls-cert.pem -days 365 -sha256 -addext "subjectAltName=DNS:localhost,IP:127.0.0.1" -addext "extendedKeyUsage=serverAuth" -addext "keyUsage=digitalSignature,keyCertSign"
tesla-http-proxy -host localhost -port 4443 -tls-key tls-key.pem -cert tls-cert.pem -key-file fleet-key.pem
```

此证书用于本地 TLS 信任，不能替代应用注册和已配对的应用签名密钥。代理保持监听本机回环地址。MuseCAN 只接受 HTTPS 回环代理，并验证证书。

## 启动实车模式

在 MuseCAN 根目录另开终端，配置令牌及代理。示例通过提示输入令牌，避免把令牌字面值写入命令历史。

PowerShell：

```powershell
$teslaSecret = Read-Host 'Tesla access token' -AsSecureString
$teslaCredential = [System.Net.NetworkCredential]::new('', $teslaSecret)
$env:TESLA_ACCESS_TOKEN = $teslaCredential.Password
$env:TESLA_REGION = 'cn'
$env:TESLA_COMMAND_PROXY = 'https://localhost:4443'
$env:TESLA_PROXY_CA = 'C:\private-tesla-config\tls-cert.pem'
python bridge/server.py --live
```

macOS / Linux（Bash）：

```bash
read -r -s -p 'Tesla access token: ' TESLA_ACCESS_TOKEN; printf '\n'
export TESLA_ACCESS_TOKEN
export TESLA_REGION=cn
export TESLA_COMMAND_PROXY=https://localhost:4443
export TESLA_PROXY_CA="$HOME/private-tesla-config/tls-cert.pem"
python3 bridge/server.py --live
```

`TESLA_REGION` 可选 `na`、`eu`、`cn`，应与应用和令牌的实际地区一致，并非按网页语言选择。MuseCAN 按此地区读取 Fleet API；官方命令代理自行处理地区路由，也需按其文档正确配置。

打开终端打印的本地地址，点击**连接本地桥**，确认 **LIVE** 标识及所选车辆，再手动刷新。每次实车控制都会出现确认框。**没有定时执行命令**。选车和刷新会读取状态，读取可能产生官方接口费用；没有周期轮询和自动唤醒。

按 Ctrl+C 停止本地桥，结束后从当前 shell 环境移除 `TESLA_ACCESS_TOKEN`。令牌过期后需取得新令牌并重启；本版本不持久存储或自动续期。

## 控制范围

| 分组 | 已允许的命令 |
| --- | --- |
| 车门与寻车 | `door_lock`、`door_unlock`、`flash_lights`、`honk_horn`、`wake_up` |
| 空调 | `auto_conditioning_start`、`auto_conditioning_stop`、`set_temps` |
| 充电 | `charge_start`、`charge_stop`、`set_charge_limit`、`charge_port_door_open`、`charge_port_door_close` |

充电上限限制为 50–100% 的整数，空调设定为 15–28 °C。这是应用输入范围，不代表所有车型的能力边界。`result: false` 显示**被拒绝**并保留原因；缺少或不合法的结果显示错误。唤醒是请求动作，车辆上线可能需要等待后再手动刷新。

令牌仅在本地 Python 进程中使用。浏览器接收规范化车辆状态、执行结果及本地会话随机值。本地桥仅监听 `127.0.0.1`，校验 Host/Origin、命令会话头，限制车辆来自本次授权列表，串行下发命令并保留至少两秒间隔。面向单个可信本机用户使用；请勿通过隧道公开成多人服务器。

## 常见失败

| 现象 | 排查方向 |
| --- | --- |
| 没有授权车辆 | 车主授权、应用注册、令牌所属账号和地区 |
| 认证或权限被拒绝 | 令牌有效期、申请/获授权限、配对钥匙和车辆授权 |
| 代理 TLS/连接失败 | 代理进程、HTTPS 地址、证书 SAN、CA 路径和有效期 |
| 车辆不可用 | 根据实际需要手动唤醒，等待车辆上线后刷新 |
| 操作被拒绝 | Tesla 返回原因及实际状态，例如是否插入充电线 |
| 限流 | 停止频繁请求，稍后重试并核对官方费用和调用限额 |

提交兼容性记录时请说明命令、结果、车型年份、固件、地区与代理版本；分享前移除 VIN、令牌、私钥、精确位置和私人录制数据。见[贡献指南](../CONTRIBUTING.md)。

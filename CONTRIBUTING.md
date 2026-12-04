# Contributing / 参与贡献

Thank you for helping make MuseCAN useful to owners and developers. English and Chinese issues and pull requests are welcome. Start with a small reproducible problem and state whether your result is from the browser demo, the local simulator, a mocked transport or an actual vehicle.

欢迎中英文 Issue 和 Pull Request。请从可复现的小问题开始，明确结果来自浏览器演示、本地模拟、模拟传输还是真实车辆。

## Develop / 开发

Use Node.js 20+ and Python 3.10+. Open `index.html` directly or run `python bridge/server.py`. No runtime packages need installing. Run `npm run check`, `npm test`, `python -m unittest discover -s tests -p "test_*.py" -v` and `python tools/check_project.py`. UI changes should pass the optional browser smoke check described in the README.

使用 Node.js 20+ 和 Python 3.10+；直接打开 `index.html`，或运行本地桥。无需安装运行依赖。提交前运行 README 中的检查；界面变更请运行浏览器检查。

Keep code changes focused. For a new parser, supply a tiny synthetic fixture, documented timestamp units/channel labels and a regression case that can fail independently of the implementation. Add both UI languages and keep both setup/architecture guides consistent. Avoid putting real vehicle data in tests.

解析器变更需包含小型合成样本、时间单位/通道说明及能独立发现错误的回归用例。补齐界面双语，保持两种语言文档一致。测试不要混入真实车辆数据。

## Vehicle compatibility reports / 实车兼容性记录

Record the exact command, result/reason, model/year, vehicle firmware, API region, proxy version and MuseCAN revision. Separate successful command acknowledgment from a subsequent observed state. A simulation or mocked success is not owner verification. Only test operations you are authorized to perform, in an appropriate vehicle state.

请记录命令、结果/原因、车型年份、车辆固件、API 地区、签名代理版本和 MuseCAN 提交版本；区分命令确认与随后读取的状态。模拟成功不能当成车主验证。只在已获授权和适当车辆状态下操作。

Remove VINs, tokens, keys, locations and private recordings before attaching files. Session reports include filenames and import issues; review them too. Do not put credentials in issue bodies or logs.

附件发布前移除 VIN、令牌、密钥、位置和私人录制数据；分析报告含文件名与导入问题，也要检查。不要在 Issue 和日志中提交凭据。

## Scope and licenses / 范围与许可

Useful contributions include owner controls documented by the official API, recorder adapters, decoder correctness, accessible UI, translations and synthetic examples. This project does not implement paid-driving-feature bypasses or driver-monitoring modifications. Keep command signing in the official Tesla proxy.

欢迎官方接口支持的车控、录制格式适配、解码正确性、无障碍、翻译和合成示例。项目不实现付费驾驶功能绕过或驾驶员监控修改；签名继续使用官方代理。

Contributions must be compatible with the repository's MIT license. Do not copy GPL firmware or third-party dictionaries into original MIT modules. Attribute references and explain whether a dependency is external or distributed. Describe what changed, why, how you checked it and any remaining limitations in the pull request.

贡献需与 MIT 许可兼容，不要把 GPL 固件或第三方字典复制进原创 MIT 模块。注明参考来源及外部/随包依赖关系；PR 说明行为变化、原因、验证和剩余限制。

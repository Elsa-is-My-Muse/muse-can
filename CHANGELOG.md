# Changelog / 版本记录

## v0.1.0 — 2026-12-04 — Preview / 预览版

- Original English/Chinese Tesla console with a browser simulator and explicit live confirmations. / 原创中英文车主控制台、浏览器模拟器与实车确认框。
- Python standard-library loopback bridge with a local simulator and owner-authorized Fleet API/official HTTPS proxy transport for 13 commands. / 标准库本地桥、模拟器与 13 个官方命令的授权传输适配。
- Original CAN/DBC decoder, numeric JSONL import, SVG signal traces, filtering and CSV export. / 原创解码器、数值遥测导入、曲线、筛选和 CSV 导出。
- SHA-256 source fingerprints and JSON session reports for reproducible analysis. / 来源 SHA-256 和 JSON 分析报告。
- Synthetic examples, bilingual setup/architecture guides and pinned source acknowledgments. / 合成样本、双语接入/架构指南与固定版本来源说明。
- Decoder/parser tests, HTTP/mocked-live bridge tests and browser smoke checks. / 解码、HTTP、模拟实车及浏览器检查。

**Compatibility:** real-vehicle control is awaiting owner validation. OAuth onboarding, token renewal, direct hardware capture and a live telemetry service are not included. / **兼容性：** 实车控制尚待车主验证；本版本不含 OAuth 引导、令牌续期、硬件直采或实时遥测服务。

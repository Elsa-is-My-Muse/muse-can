# Synthetic examples / 合成示例

Every file here is synthetic. It describes a fictional desk sensor or made-up telemetry, never captured vehicle data. / 此处文件均为合成数据，描述虚构桌面传感器或遥测，并非实车采集。

- Import `synthetic.log` and `synthetic.dbc`: 246 frames, 240 decoded, 6 unmatched, 5 signal series. / 导入后为 246 帧、240 帧解码、6 帧未匹配、5 组信号。
- `savvycan.csv` and `flipper.csv` use timestamps in microseconds, `can0`, and the same dictionary; first temperature is 21.5 °C. / 两种 CSV 使用微秒、can0 和同一字典，首条温度 21.5 °C。
- `telemetry.jsonl` contains normalized numeric fields with an elapsed clock. No DBC is required. / 包含经过时间的规范化数值字段，无需 DBC。

Clock origin is metadata you select in the UI, not automatic clock synchronization. Export a session report to preserve that selection and the file hashes. / 时钟来源是手动选择的元数据，不会自动同步时钟；导出分析报告可保留选择和文件哈希。

# 查询数据和更新方式

| 页面 | 本地数据 | 版本 | 对应的十位编码 |
| --- | --- | --- | ---: |
| [HTS](../hts.html) | [USITC 数据镜像](https://meridian.online/datasets/usitc/hts) | 2026HTSRev24 | 19,949 |
| [Schedule B](../schedule-b.html) | [Census 数据镜像](https://meridian.online/datasets/census/schedule_b) | 2026/2026-07-27 | 9,779 |

两个数据包的元数据均标为 Public domain。原始发布机构分别为 [USITC](https://www.usitc.gov/harmonized_tariff_information/hts/archive/list) 和 [U.S. Census Bureau](https://www.census.gov/foreign-trade/schedules/b/2026/index.html)。前端使用本地快照，版本不会自动更新。

[生成脚本](../scripts/import_codes.py) 校验上游清单给出的 SHA-256 后生成 [三份表](../assets/data/)，分别存放公共层级、进口税号和出口统计号。六位层级汇总自两套美国数据，包含美国特殊条款，不能视作所有国家的完整税则。查找时优先保留同一前缀下的多个十位选项。没有公布普通税率的 3 行标记为缺失，页面不计算优惠税率、附加税或最终税额。

| 文件 | 本次导入 SHA-256 |
| --- | --- |
| hts.parquet | `a9003744b26a37171848b2b5a5794b7d2f8a5a8fe8acc204598dcff88e301006` |
| schedule_b.parquet | `bf005add940c6f47763ff8bae8f8857b83ae5d73aaaa65c6e44508370581eba8` |

## 更新

在项目根目录使用 Python 3.10 或更新版本、DuckDB 和 curl。脚本读取镜像当前数据包，版本变化时请同步检查统计、页面版本提醒和官网链接。

```sh
python3 -m pip install duckdb
python3 scripts/import_codes.py
npm run build
npm test
```

本次逐条比对了 29,728 个十位编码的输入和返回值。比对仅检查导入及查询一致性。英文商品描述依赖[维护的别名和解释](../assets/hs-data.js)、词语检索和有限的拼写纠正。名称匹配仅提供候选，不能证明商品申报归类正确。

宽泛的商品词先列出多个候选。计算机、羊毛和羊毛针织衫示例分别对照 Census 的 [84 章](https://www.census.gov/foreign-trade/schedules/b/2026/c84.pdf#page=50)、[51 章](https://www.census.gov/foreign-trade/schedules/b/2026/c51.pdf#page=2)和 [61 章](https://www.census.gov/foreign-trade/schedules/b/2026/c61.pdf#page=7)。精确词组可单独匹配，例如 `wool`、`wood wool` 和 `wool sweater` 分开处理。单个词只出现在某条十位码说明中时，不据此自动选定六位码。

## 商品描述与候选

完整词组优先。目录兜底检索要求查询词能在同一商品描述中找到依据。只在十位明细中出现的复合词必须连在一起。找不到可靠候选时返回 Unmatched，请补充材料、结构或用途。增加商品别名时，只有可以直接选定的词组才填 `code`。有待确认的词组使用 `codes` 和 `prompt`，即使只剩一个候选也要确认。

- 衬衫按主要纤维、针织或梭织以及穿着对象筛选。参见美国 Census 的 [第 61 章](https://www.census.gov/foreign-trade/schedules/b/2026/c61.pdf#page=6)和[第 62 章](https://www.census.gov/foreign-trade/schedules/b/2026/c62.pdf#page=7)。鞋类还需核对鞋面、鞋底与用途。见[第 64 章](https://www.census.gov/foreign-trade/schedules/b/2026/c64.pdf#page=4)。
- 电脑包和电池分别按容器材质和电池类型提供候选。见[第 42 章](https://www.census.gov/foreign-trade/schedules/b/2026/c42.pdf#page=2)和[第 85 章](https://www.census.gov/foreign-trade/schedules/b/2026/c85.pdf)。
- 茶几按家具材料筛选，咖啡机先核对用途。见[第 94 章](https://www.census.gov/foreign-trade/schedules/b/2026/c94.pdf#page=4)、[第 84 章](https://www.census.gov/foreign-trade/schedules/b/2026/c84.pdf)和[第 85 章](https://www.census.gov/foreign-trade/schedules/b/2026/c85.pdf)。

## 页面推荐

- [文章清单](../src/articles.json) 收录 6 篇 [17TRACK 博客](https://www.17track.net/en/blog) 文章和相应封面。按标题过滤并按 URL 去重，每次加载抽取 3 篇。
- [工具清单](../src/tools.js) 包含三个本地查询页和六项 [17TRACK 工具](https://www.17track.net/en/tools)。查询页抽取 3 个其他工具。
- [品牌](https://www.17track.net/en/brands)和[承运商](https://www.17track.net/en/carriers)入口、图片与详情页对应。推荐内容由项目清单维护，未连接实时 CMS。标识、文章和图片权利归各自权利人所有。

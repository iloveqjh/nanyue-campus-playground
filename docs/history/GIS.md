# 南粤学院与恩平站遥感底图

选用 [Sentinel-2 L2A](https://dataspace.copernicus.eu/data-collections/copernicus-sentinel-missions/sentinel-2)。通过 [Earth Search](https://earth-search.aws.element84.com/v1/collections/sentinel-2-l2a) 检索 49QFE，保留了 2026 年 10 月 7 日至 12 月 14 日的 18 景分类掩膜和 8 景可见光图。每个 GeoTIFF 含原始产品编号、链接和获取时刻。PNG 是可见光的浏览版，坐标以 GeoTIFF 为准。

- visual 是真彩色 TCI。每像素 10 米，范围 4 km × 4 km。EPSG:32649，左上角 (641190, 2457050)。上方为格网北。图像用于判断山林、水体、校区、施工地和路网之间的关系。楼门、窗户、设备、车道线和树种不凭单个像素判定。
- scl 每像素 20 米。分辨率和原点与 TCI 不同，使用各自仿射变换。按 [分类表](https://custom-scripts.sentinel-hub.com/sentinel-2/scene-classification/) 把 8、9、10 计作云或卷云，3 计作云影。sentinel-index.csv 中 coverage 为云与云影合计占校区有效像元的百分比。采用 [OSM way 1420396579](https://www.openstreetmap.org/way/1420396579) 多边形内像元中心计数，各期 1,529 个，无法代表某一栋楼的能见度。分类器会漏掉轻霾，不能把 0% 当作无雾证明。整幅瓦片的云量也不能代替校园上空的云量。
- 主参照为 10 月 7 日。10 月 25、27、30 日可交叉观察。11 月 29 日用于核对近期变化。12 月 14 日虽然新，校区云与云影占 89.1%。不通过补画或锐化猜测被遮住的建筑。
- 10 月 7 日的 red 与 nir 用于估算远处植被疏密，基于已应用 BOA 偏移的红光和近红外波段计算归一化差值。额外保留的光谱切片供查验。地形另用 [Copernicus GLO-30](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) 后做局部整平，模型源文件的 land.npz 包含处理结果。

## 对位

在近似校准中，把模型平面坐标 x、y 按 1.065 放大，加偏移 −18、249，再绕原点逆时针旋转 36.3 度，最后加 UTM 原点 (643190, 2454850)。这是校区示意图与底图之间的经验变换。对照页叠加相机 31 的正射俯视图。位置差异保留，不能当作精测地籍、道路或建筑竣工图。

src/district.json 为 OSM 数据的局地转换和筛选，含原要素编号与编辑日期。sat.json 提供以真彩色左上角为原点的轮廓与叠加参数。两者中的 OSM 派生数据按 [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) 提供。用 Python 安装 numpy、pyproj、rasterio 后在解压目录运行 python sat.py 即可复算表格。chips.py 使用 STAC 清单和范围读取提取原始切片，已附切片，离线复算无需下载。

Contains modified Copernicus Sentinel data 2026. [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).

Terrain in the model produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.

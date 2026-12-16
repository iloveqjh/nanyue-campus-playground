"""Copy only the two new campus projects, lighting comparison and their notices."""
from pathlib import Path
from tempfile import NamedTemporaryFile
from hashlib import sha256
import argparse
import json

base=Path(__file__).resolve().parents[1]
text="""南粤校园 0.7   /   日夜工程

先看效果
用浏览器打开「南粤校园-0.7-日夜图册.html」。顶部切换日景、夜景和左右对照。
按编号或名称搜索，地图可以按地点找图。「新增机位」单独列出第 76 至 89 帧。
方向键切换机位，斜杠键搜索，保存图片可取出当前角度。所有画面均来自这两个 Blender 工程。
这是场景图册。实时探索和物理交互在上一级目录的「南粤校园漫游」中。

编辑模型
用 Blender 打开日景或夜景 .blend，默认是可以旋转缩放的校园全景。
中键旋转，Shift 加中键平移，滚轮缩放。数字小键盘 0 进出相机。
没有数字小键盘时，选 3D 视图上方「视图 → 摄像机 → 活动摄像机」。
在底部时间轴输入图册里的编号，按 F12 渲染。实体预览看不到夜灯和玻璃反射。
机位按编号排布，时间线每帧对应一个角度。连续播放会跳切。
在「文本编辑器」打开「从这里开始 · 南粤校园 0.7」可查看全部机位名与版权说明。

这次同步了什么
原 0.5 的主体建筑、原机位、植被、日夜材质与照明继续保留。
12 集合为 A1、A5 生活街橱窗、桌椅、饮品店和理发店。
13 至 14 集合为四人间、图书馆、阅览室、阶梯教室和计算机室的新增陈设。
移动桌子，书和电脑小件会随桌子一起走。同类桌子共用主体网格，编辑单张桌子的形状前可先复制网格数据。
15 至 18 集合为球架、单车、周边远山、相机与照明。19 集合保留旧实例，默认关闭。
门店陈设、宿舍、教学空间和周边地物包含按比例估算的样板，施工区为示意。
游戏中会动的角色、路人、破坏反馈、碰撞和实时天气由网页单独运行。日夜工程使用 Cycles，细节与游戏着色有差异。
项目为非官方学习作品，场景分区和机位只用于浏览。地理资料来源详见同目录「地表资料.txt」。

新增机位
"""
def stage(dest,content):
    if dest.exists() and dest.read_bytes()==content:return
    with NamedTemporaryFile(dir=dest.parent,delete=False) as f:f.write(content)
    Path(f.name).replace(dest)
    assert sha256(dest.read_bytes()).digest()==sha256(content).digest()
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--delivery',type=Path,default=base/'dist'/'studio-release')
    args=parser.parse_args()
    d=args.delivery
    d.mkdir(parents=True,exist_ok=True)
    src=base/'dist/studio'
    views=json.loads((src/'views/day.json').read_text('utf8'))
    assert len(views)==89
    note=text+''.join(f"{v['frame']}　{v['label']}\n" for v in views if v['frame']>=76)
    for name in ('南粤校园-0.7-日景.blend','南粤校园-0.7-夜景.blend','南粤校园-0.7-日夜图册.html'):
        content=(src/name).read_bytes()
        if name.endswith('html'):
            assert b'/*CAMPUSTABLE*/' not in content
            assert content.count(b'data:image/webp;base64,')==3*89
        stage(d/name,content)
        print(name, len(content),sha256(content).hexdigest())
    stage(d/'使用说明.txt',note.replace('\n','\r\n').encode('utf-8-sig'))
    stage(d/'地表资料.txt',(base/'licenses/REGION.txt').read_bytes())
    print('PASS 2 Blender scenes, 89 matched day/night views, 2 guides')
if __name__=='__main__':main()

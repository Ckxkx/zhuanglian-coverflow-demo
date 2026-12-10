# 庄联 · 面膜 Cover Flow

v5 真实照片 + 真实动画：封面不再是 CSS 画的渐变，全部换成真实的 FAN BEAUTY DIARY 产品照片（`assets/` 目录，见下表），打开页面就有入场动画，平时不碰也会自己翻，中间那张还会轻轻浮起来。

双模式不变：顶部开关可切换 —— 横向 Flow（参考图2：黑底、中间正方形专辑封面正对放大、两边斜着向后递进、底下有倒影）与纵向堆叠（参考图1：同一批专辑竖着摞成一摞、每张在 3D 里向前倾斜、顶部有写着面膜名 + FAN BEAUTY 的细边条、越往下越小越远、最远一张模糊，底部大字“以黑胶呈现你的面膜，轻点一张开始体验”）。

独立演示页面：把面膜像专辑一样翻出来，挑中一片就像挑一张唱片。

> 效果好再合入庄联主 App；现在只是一个独立 testbed，不动庄联仓库。

## 怎么看 / How to view

- 直接双击打开 `index.html` 即可（需与 `assets/` 文件夹放在一起，照片是本地文件，无需联网、无外部 CDN / 字体）。
- 或用 GitHub Pages 发布后访问（把本目录推到仓库后开启 Pages，入口即 `index.html`）。

## 动画 / Motion

- 入场：打开页面，8 张封面依次淡入 + 从 1.18 倍缩放到位，带错峰延迟
- 自动播放：每 3.5 秒自动翻一张，到头自动回到第一张；点一下、拖一下、滚轮、方向键或切模式都会暂停 8 秒，之后自动恢复；底部有“● 自动播放中 / ○ 已暂停”小徽标
- 中间封面：轻轻上下浮动（Sleeve 式），环境光缓慢呼吸脉动
- 拖动带惯性：快速一甩会多翻 1–2 张，像真的甩过去一样
- 过渡 0.55s，`prefers-reduced-motion` 下自动关闭全部动画与自动播放

## 玩法 / Interactions

- 顶部开关：横向 Flow / 纵向堆叠，随时切换，当前选中的面膜保持不变
- 横向 Flow：点击两侧的专辑封面 → 居中；左右拖动 / 滑动 → 翻页；`←` `→` 方向键、鼠标滚轮 → 切换；底下有镜面倒影
- 纵向堆叠：点击某张专辑 → 它滑到中间；上下拖动 / 滑动 → 翻摞；`↑` `↓` 方向键、鼠标滚轮 → 切换；每张顶部细边条写着面膜名 + FAN BEAUTY，越远越小越模糊
- 底部一行信息随居中专辑实时更新：面膜名、剩余片数、保质期天数
- 整页环境光随当前封面配色变化

## 包含 / Contents

- `index.html` — 页面（HTML + CSS + JS），封面照片引用 `assets/` 下的本地图片
- `assets/` — 8 张真实产品照片（均为 JPG，本地存放）
- `README.md` — 本说明

## 8 款面膜 / Masks — FAN BEAUTY DIARY（真实产品照片）

| # | 面膜 | 封面照片 | 照片来源 |
|---|------|----------|----------|
| 1 | 海葡萄凝水保湿面膜 Sea Grape | `assets/sea-grape.jpg` (800×800, 121 KB) | Shopee 官方店产品图：海葡萄凝水保湿面膜 5 片装 — https://down-sg.img.susercontent.com/file/sg-11134201-81zur-mitm04c7xa148f@resize_w1920_nl.webp |
| 2 | 龙血保湿菌菇面膜 Dragon's Blood | `assets/dragons-blood.jpg` (757×757, 102 KB) | Yamibuy 产品图：龙血菌菇发酵修护面膜礼盒 — https://cdn.yamibuy.net/item/6afd71ff46195e7665320a2ec59cebb2_757x757.webp |
| 3 | VC大桔美白面膜 VC Orange | `assets/vc-orange.jpg` (500×500, 48 KB) | 官方旗舰店 VC 大桔双舱面膜宣传图，裁剪至单片面膜（去掉周围促销文案）— https://55b-shop.top/uploads/2026/06/051103247234.jpg |
| 4 | 芍药粉光晶透面膜 Peony | `assets/peony.jpg` (684×684, 79 KB) | Yamibuy 产品图：芍药粉光晶透面膜单片 + 礼盒 — https://cdn.yamibuy.net/item/0a887dac713855a7df2420144646c47b_684x684.webp |
| 5 | 冰钻逆光活颜面膜 Ice Diamond | `assets/ice-diamond.jpg` (800×800, 53 KB) | 官方旗舰店产品图：FAN BEAUTY SECRET 冰钻逆光活颜面膜银色礼盒 + 单片 — http://img.alicdn.com/bao/uploaded/O1CN01GYSObs2HdHfhBXlKi_!!2-item_pic.png |
| 6 | 油敷面膜 Oil Mask | `assets/oil-mask.jpg` (800×800, 47 KB) | 产品图：油橄榄臻萃润泽水油面膜礼盒 + 单片 — http://www.fancylife.com.au/cdn/shop/files/6921183723705-2.jpg |
| 7 | 泥好酸小杯泥膜 Mud Mask | `assets/mud-cup.jpg` (757×757, 42 KB) | Yamibuy 产品图：ACIDITY 泥好酸小杯泥膜礼盒 + 小杯 — https://cdn.yamibuy.net/item/2b41d1834b53295fbe990ccc9490a0c3_757x757.webp |
| 8 | 水煮蛋小杯冻膜 Egg Jelly | `assets/egg-jelly.jpg` (600×600, 54 KB) | 官方旗舰店酶酸凝小杯冻膜产品图，裁剪至产品盒 + 小杯区域（去掉周围促销文案）— https://img.alicdn.com/bao/uploaded/i3/3788669173/O1CN010xcz78nWFeJ1chua_!!4611686018427379957-2-item_pic.png |

注意：水煮蛋是 2026 年 5 月的新品，网上没有干净的单张产品图，这张是官方旗舰店详情图里裁出来的产品部分。VC 大桔、芍药、冰钻的原始候选图分别是带促销文案的横幅 / 信息图 / 模特试戴图，已改用上面这几张更干净的产品图或裁剪版；原始候选地址见构建记录。

剩余片数 / 保质期天数为演示占位值。
